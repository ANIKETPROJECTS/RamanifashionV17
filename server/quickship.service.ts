import axios from "axios";

const DEFAULT_QUICKSHIP_URL = "https://head.quikshipx.com/api/create-order-v1";

export type QuickShipMode = "test" | "live";

export class QuickShipRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuickShipRejectedError";
  }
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
    if (
      responseData &&
      typeof responseData === "object" &&
      (responseData.success === false || responseData.status === false || responseData.error)
    ) {
      const message = typeof responseData.message === "string"
        ? responseData.message.slice(0, 300)
        : "QuickShip rejected the shipment request.";
      throw new QuickShipRejectedError(message);
    }

    return { mode: config.mode, response: responseData };
  },
};
