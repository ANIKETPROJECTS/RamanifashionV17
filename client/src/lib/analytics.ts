export interface Ga4Item {
  item_id?: string;
  item_name?: string;
  item_category?: string;
  item_variant?: string;
  price?: number;
  quantity: number;
}

export interface Ga4Purchase {
  transaction_id: string;
  currency: "INR";
  value: number;
  shipping: number;
  items: Ga4Item[];
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

type Ga4ItemOverrides = Partial<Ga4Item>;

export function toGa4Item(source: any, overrides: Ga4ItemOverrides = {}): Ga4Item {
  const product =
    source?.productId && typeof source.productId === "object"
      ? source.productId
      : source;
  const rawId =
    overrides.item_id ??
    product?._id ??
    product?.id ??
    (typeof source?.productId === "string" ? source.productId : undefined);
  const rawPrice = overrides.price ?? product?.price ?? source?.price;
  const rawQuantity = overrides.quantity ?? source?.quantity ?? 1;
  const variantParts = [
    source?.selectedColor ?? product?.selectedColor,
    source?.selectedSize ?? product?.selectedSize,
  ].filter((part) => typeof part === "string" && part.trim());
  const item: Ga4Item = {
    quantity: Number.isFinite(Number(rawQuantity)) && Number(rawQuantity) > 0
      ? Number(rawQuantity)
      : 1,
  };

  if (rawId != null && String(rawId)) item.item_id = String(rawId);
  const name = overrides.item_name ?? product?.name ?? source?.name;
  if (typeof name === "string" && name.trim()) item.item_name = name.trim();
  const category = overrides.item_category ?? product?.category ?? source?.category;
  if (typeof category === "string" && category.trim()) item.item_category = category.trim();
  const variant = overrides.item_variant ?? variantParts.join(" / ");
  if (typeof variant === "string" && variant.trim()) item.item_variant = variant.trim();
  if (Number.isFinite(Number(rawPrice)) && Number(rawPrice) >= 0) {
    item.price = Number(rawPrice);
  }

  return item;
}

export function toGa4Items(items: any[]): Ga4Item[] {
  return (Array.isArray(items) ? items : [])
    .map((item) => toGa4Item(item))
    .filter((item) => item.item_id || item.item_name);
}

export function trackEcommerceEvent(
  eventName: string,
  ecommerce: Record<string, unknown>,
): boolean {
  if (typeof window === "undefined") return false;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({ event: eventName, ecommerce });
  return true;
}

export function trackViewItem(product: any, selectedColor?: string | null): void {
  const item = toGa4Item(product, {
    quantity: 1,
    ...(selectedColor ? { item_variant: selectedColor } : {}),
  });
  trackEcommerceEvent("view_item", {
    currency: "INR",
    value: item.price ?? 0,
    items: [item],
  });
}

export function trackAddToCart(
  product: any,
  quantity = 1,
  selectedColor?: string | null,
  selectedSize?: string | null,
): void {
  const item = toGa4Item(
    { ...product, selectedColor, selectedSize },
    { quantity },
  );
  trackEcommerceEvent("add_to_cart", {
    currency: "INR",
    value: (item.price ?? 0) * item.quantity,
    items: [item],
  });
}

export function trackBeginCheckout(
  cartItems: any[],
  value: number,
  shipping: number,
): void {
  trackEcommerceEvent("begin_checkout", {
    currency: "INR",
    value,
    shipping,
    items: toGa4Items(cartItems),
  });
}

export function trackPurchaseOnce(purchase: Ga4Purchase | undefined): void {
  if (!purchase?.transaction_id || !Array.isArray(purchase.items) || !purchase.items.length) {
    return;
  }

  const transactionId = String(purchase.transaction_id);
  const storageKey = `ga4_purchase_sent_${transactionId}`;
  try {
    if (window.localStorage.getItem(storageKey)) return;
  } catch {
    // Continue with in-memory deduplication when browser storage is unavailable.
  }

  if (trackedPurchaseIds.has(transactionId)) return;
  const sent = trackEcommerceEvent("purchase", {
    ...purchase,
    transaction_id: transactionId,
  });
  if (!sent) return;

  trackedPurchaseIds.add(transactionId);
  try {
    window.localStorage.setItem(storageKey, "1");
  } catch {
    // The in-memory set still prevents duplicate events during this page session.
  }
}

const trackedPurchaseIds = new Set<string>();
