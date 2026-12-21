# Running this project on Replit

## Start the app

The project uses Node.js, React, Vite, and Express. Install the locked dependencies with:

```sh
npm ci
```

The **Start application** workflow runs `npm run dev` and serves the app on port `5000`.

## Required secret

The server connects to MongoDB during startup. Add a fresh `MONGODB_URI` value in Replit Secrets before starting the workflow. Do not put database credentials in `.replit` or commit them to source control.

The app also reads `SESSION_SECRET`; this project already has that secret configured in the Replit environment.

## Optional integrations

Add fresh credentials as Replit Secrets only if you want to use these integrations:

- PhonePe: `PHONEPE_MERCHANT_ID`, `PHONEPE_SALT_KEY`, `PHONEPE_SALT_INDEX`
- Shiprocket: `SHIPROCKET_API_EMAIL`, `SHIPROCKET_API_PASSWORD`
- QuickShip: `QUICKSHIP_CLIENT_CODE`, `QUICKSHIP_USER_ID`, `QUICKSHIP_WAREHOUSE_ID`, and the selected test/live secret
- Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- SMS: `SMS_API_KEY`, `SMS_SENDER_ID`, optionally `SMS_TEMPLATE_ID`
- Email: `GMAIL_USER`, `GMAIL_APP_PASSWORD`
- WhatsApp: `WHATSAPP_API_KEY`, `WHATSAPP_PHONE_NUMBER_ID`

Use `HOST_URL` for the app's externally reachable base URL when configuring callbacks or email links. Never store secret values in this file.
