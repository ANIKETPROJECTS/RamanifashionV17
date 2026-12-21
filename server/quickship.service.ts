import axios from "axios";

const DEFAULT_QUICKSHIP_URL = "https://head.quikshipx.com/api/create-order-v1";

export type QuickShipMode = "test" | "live";

export class QuickShipRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuickShipRejectedError";
  }
}

export function normalizeQuickShipPhone(phone: unknown): string | null {
  let digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("0091") && digits.length >= 14) digits = digits.slice(-10);
  else if (digits.startsWith("91") && digits.length >= 12) digits = digits.slice(-10);
  else if (digits.startsWith("0") && digits.length >= 11) digits = digits.slice(-10);
  return /^\d{10}$/.test(digits) ? digits : null;
}

function getResponseErrorText(value: unknown): string {
  if (Array.isArray(value)) return value.map(getResponseErrorText).filter(Boolean).join("; ");
  if (value && typeof value === "object") {
    const item = value as Record<string, unknown>;
    return String(item.message || item.error || item.description || "");
  }
  return String(value ?? "");
}

export function getQuickShipFailureMessage(value: unknown, depth = 0): string | null {
  if (depth > 5 || value == null) return null;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const failure = getQuickShipFailureMessage(entry, depth + 1);
      if (failure) return failure;
    }
    return null;
  }
  if (typeof value !== "object") return null;

  const item = value as Record<string, unknown>;
  const status = String(item.status || "").trim().toLowerCase();
  const errors = item.errors;
  const hasErrors = Array.isArray(errors) ? errors.length > 0 : Boolean(errors);
  const rejected = item.success === false || item.status === false ||
    ["failure", "failed", "error", "rejected"].includes(status) || hasErrors;
  if (rejected) {
    const detail = getResponseErrorText(errors) || getResponseErrorText(item.message) ||
      getResponseErrorText(item.error) || "QuickShip rejected the shipment request.";
    return detail.slice(0, 500);
  }

  for (const child of Object.values(item)) {
    if (child && typeof child === "object") {
      const failure = getQuickShipFailureMessage(child, depth + 1);
      if (failure) return failure;
    }
  }
  return null;
}

export interface QuickShipOrderPayload {
  customer_details: {
    customer_full_name: string;
    customer_phone_number: string;
    customer_full_address: string;
    customer_pincode: string;
    customer_order_id: string;
    customer_order_date: string;
    customer_address_type: string;
    customer_email_id: string;
    customer_alternate_phone_number: string;
    customer_landmark: string;
  };
  shipment_details: {
    shipment_package_type: string;
    shipment_dead_weight_in_grams: string;
    shipment_length: string;
    shipment_width: string;
    shipment_height: string;
    shipment_shipping_mode: string;
    shipment_pay_mode: string;
    order_amount: string;
    cod_amount: string;
    commodity_amount: string;
    shipping_amount: string;
    discount_amount: string;
    discount_coupon_name: string;
    shipment_pickup_warehouse_id: string;
  };
  product_details: Array<{
    product_name: string;
    product_category: string;
    product_sku_code: string;
    product_tax_rate: string;
    product_amount: string;
    product_discount: string;
    product_quantity: string;
    product_hsn_code: string;
  }>;
  shipper_details: {
    client_code: string;
    user_id: string;
    user_secret: string;
  };
}

function getMode(): QuickShipMode {
  const configuredMode = (process.env.QUICKSHIP_MODE || "test").trim().toLowerCase();
  if (configuredMode !== "test" && configuredMode !== "live") {
    throw new Error("QUICKSHIP_MODE must be either test or live.");
  }
  return configuredMode;
}

function getConfig() {
  const mode = getMode();
  const secretKey = mode === "test" ? "QUICKSHIP_TEST_SECRET" : "QUICKSHIP_LIVE_SECRET";
  const required: Record<string, string | undefined> = {
    QUICKSHIP_API_URL: process.env.QUICKSHIP_API_URL || DEFAULT_QUICKSHIP_URL,
    QUICKSHIP_CLIENT_CODE: process.env.QUICKSHIP_CLIENT_CODE,
    QUICKSHIP_USER_ID: process.env.QUICKSHIP_USER_ID,
    QUICKSHIP_WAREHOUSE_ID: process.env.QUICKSHIP_WAREHOUSE_ID,
    [secretKey]: process.env[secretKey],
  };
  const missing = Object.entries(required)
    .filter(([, value]) => !value?.trim())
    .map(([key]) => key);

  return { mode, secretKey, missing, values: required };
}

export const quickshipService = {
  getStatus() {
    const config = getConfig();
    return {
      mode: config.mode,
      configured: config.missing.length === 0,
      missing: config.missing,
    };
  },

  async createOrder(payload: QuickShipOrderPayload) {
    const config = getConfig();
    if (config.missing.length > 0) {
      throw new Error(`QuickShip is missing configuration: ${config.missing.join(", ")}`);
    }

    const response = await axios.post(
      config.values.QUICKSHIP_API_URL!,
      {
        ...payload,
        shipper_details: {
          ...payload.shipper_details,
          client_code: process.env.QUICKSHIP_CLIENT_CODE!.trim(),
          user_id: process.env.QUICKSHIP_USER_ID!.trim(),
          user_secret: process.env[config.secretKey]!.trim(),
        },
      },
      {
        timeout: 30000,
        headers: { "Content-Type": "application/json" },
        maxContentLength: 1024 * 1024,
        maxBodyLength: 1024 * 1024,
      },
    );

    const responseData = response.data;
    const failureMessage = getQuickShipFailureMessage(responseData);
    if (failureMessage) throw new QuickShipRejectedError(failureMessage);

    return { mode: config.mode, response: responseData };
  },
};
