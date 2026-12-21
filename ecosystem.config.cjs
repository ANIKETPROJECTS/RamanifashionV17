const path = require("node:path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
  override: true,
});

const runtimeKeys = [
  "MONGODB_URI",
  "SESSION_SECRET",
  "ADMIN_SESSION_SECRET",
  "PORT",
  "HOST_URL",
  "PHONEPE_MERCHANT_ID",
  "PHONEPE_SALT_INDEX",
  "PHONEPE_SALT_KEY",
  "PHONEPE_MODE",
  "PHONEPE_WEBHOOK_USERNAME",
  "PHONEPE_WEBHOOK_PASSWORD",
  "SMS_SENDER_ID",
  "SMS_TEMPLATE_ID",
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "SHIPROCKET_API_EMAIL",
  "SHIPROCKET_API_PASSWORD",
  "QUICKSHIP_MODE",
  "QUICKSHIP_API_URL",
  "QUICKSHIP_CLIENT_CODE",
  "QUICKSHIP_USER_ID",
  "QUICKSHIP_WAREHOUSE_ID",
  "QUICKSHIP_TEST_SECRET",
  "QUICKSHIP_LIVE_SECRET",
  "WHATSAPP_PHONE_NUMBER_ID",
];

const appEnvironment = Object.fromEntries(
  runtimeKeys
    .filter((key) => process.env[key] !== undefined)
    .map((key) => [key, process.env[key]]),
);
appEnvironment.NODE_ENV = process.env.NODE_ENV || "production";

module.exports = {
  apps: [{
    name: "ramaniV2",
    cwd: __dirname,
    script: path.join(__dirname, "dist/index.js"),
    env: appEnvironment,
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: "1G",
  }],
};
