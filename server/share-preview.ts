import type { Request } from "express";
import { Product } from "./models";

type SharePreview = {
  title: string;
  description: string;
  imageUrl?: string;
  canonicalUrl: string;
  price?: number;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function plainText(value: unknown, maxLength = 300): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function getOrigin(req: Request): string {
  const configuredUrl = process.env.HOST_URL?.trim();
  if (configuredUrl) {
    const withProtocol = /^https?:\/\//i.test(configuredUrl)
      ? configuredUrl
      : `https://${configuredUrl}`;
    return withProtocol.replace(/\/+$/, "");
  }

  const protocol = req.get("x-forwarded-proto")?.split(",")[0].trim() || req.protocol || "https";
  const host = req.get("host") || "ramanifashion.in";
  return `${protocol}://${host}`.replace(/\/+$/, "");
}

function absoluteUrl(req: Request, value: unknown): string | undefined {
  const image = plainText(value, 2048);
  if (!image || image.startsWith("data:")) return undefined;

  try {
    return new URL(image, `${getOrigin(req)}/`).toString();
  } catch {
    return undefined;
  }
}

function getProductImage(product: any, variantIndex?: number): string | undefined {
  const variants = Array.isArray(product.colorVariants) ? product.colorVariants : [];
  const requestedVariant = Number.isInteger(variantIndex) && variantIndex! >= 0
    ? variants[variantIndex!]
    : undefined;
  const activeVariants = variants.filter((variant: any) => variant?.isActive !== false);
  const candidateImages = [
    ...(Array.isArray(requestedVariant?.images) ? requestedVariant.images : []),
    ...(Array.isArray(product.images) ? product.images : []),
    ...activeVariants.flatMap((variant: any) => Array.isArray(variant?.images) ? variant.images : []),
  ];

  return candidateImages.find((image: unknown) => typeof image === "string" && image.trim())?.trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function requestPath(req: Request): string {
  try {
    return new URL(req.originalUrl, "http://localhost").pathname.replace(/\/+$/, "") || "/";
  } catch {
    return req.path.replace(/\/+$/, "") || "/";
  }
}

async function getProductPreview(req: Request): Promise<SharePreview | null> {
  const match = requestPath(req).match(/^\/product\/([^/]+)$/);
  if (!match) return null;

  let routeId: string;
  try {
    routeId = decodeURIComponent(match[1]);
  } catch {
    return null;
  }

  const variantParts = routeId.split("_variant_");
  const productId = variantParts[0];
  const variantIndex = variantParts.length > 1 ? Number.parseInt(variantParts[1], 10) : undefined;
  if (!/^[a-f\d]{24}$/i.test(productId)) return null;

  const product = await Product.findById(productId).lean();
  if (!product) return null;

  const selectedVariant = Number.isInteger(variantIndex)
    ? product.colorVariants?.[variantIndex!]
    : undefined;
  const variantName = plainText(selectedVariant?.color, 80);
  const title = `${plainText(product.name, 160)}${variantName ? ` - ${variantName}` : ""}`;
  const description = plainText(product.description, 300) || `Shop ${title} at Ramani Fashion India.`;

  return {
    title: `${title} | Ramani Fashion India`,
    description,
    imageUrl: absoluteUrl(req, getProductImage(product, variantIndex)),
    canonicalUrl: `${getOrigin(req)}${req.originalUrl}`,
    price: Number.isFinite(product.price) ? product.price : undefined,
  };
}

async function getCollectionPreview(req: Request): Promise<SharePreview | null> {
  if (requestPath(req) !== "/products" || typeof req.query.category !== "string") return null;

  const collectionName = plainText(req.query.category, 120);
  const searchTerms = collectionName
    .split(/[^a-z0-9]+/i)
    .filter((term) => term.length > 1 && !["saree", "sarees", "collection", "collections"].includes(term.toLowerCase()));
  if (!collectionName || searchTerms.length === 0) return null;

  const searchTerm = searchTerms[0];
  const searchRegex = new RegExp(escapeRegExp(searchTerm), "i");
  const product = await Product.findOne({
    $or: [
      { name: searchRegex },
      { category: searchRegex },
      { subcategory: searchRegex },
      { "colorVariants.color": searchRegex },
    ],
  }).sort({ displayOrder: 1, updatedAt: -1 }).lean();
  if (!product) return null;

  const matchedVariantIndex = product.colorVariants?.findIndex((variant: any) =>
    variant?.isActive !== false && searchRegex.test(variant?.color || ""),
  );

  return {
    title: `${collectionName} | Ramani Fashion India`,
    description: `Explore ${collectionName} at Ramani Fashion India.`,
    imageUrl: absoluteUrl(req, getProductImage(product, matchedVariantIndex >= 0 ? matchedVariantIndex : undefined)),
    canonicalUrl: `${getOrigin(req)}${req.originalUrl}`,
  };
}

function addMetadataToHtml(template: string, preview: SharePreview): string {
  const description = escapeHtml(preview.description);
  const title = escapeHtml(preview.title);
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
    .replace(/<meta\b[^>]*\bname=["']description["'][^>]*>/i, "");

  const tags = [
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${escapeHtml(preview.canonicalUrl)}">`,
    `<meta property="og:type" content="product">`,
    `<meta property="og:site_name" content="Ramani Fashion India">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${escapeHtml(preview.canonicalUrl)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
  ];

  if (preview.imageUrl) {
    const imageUrl = escapeHtml(preview.imageUrl);
    tags.push(
      `<meta property="og:image" content="${imageUrl}">`,
      `<meta property="og:image:alt" content="${title}">`,
      `<meta name="twitter:image" content="${imageUrl}">`,
    );
  }

  if (preview.price !== undefined) {
    tags.push(
      `<meta property="product:price:amount" content="${preview.price}">`,
      `<meta property="product:price:currency" content="INR">`,
    );
  }

  return html.replace(/<\/head>/i, `${tags.join("\n    ")}\n  </head>`);
}

export async function renderSharePreviewHtml(template: string, req: Request): Promise<string> {
  try {
    const preview = await getProductPreview(req) || await getCollectionPreview(req);
    return preview ? addMetadataToHtml(template, preview) : template;
  } catch {
    // Keep the storefront available if a product lookup fails.
    return template;
  }
}
