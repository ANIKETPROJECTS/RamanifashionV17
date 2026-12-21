# QuickShip custom API setup

This project uses the create-order API documented in the supplied QuickShip PDF. It adds a separate QuickShip action to the admin order details and does not replace or change Shiprocket.

## Configuration

Set these values on the server in `.env`:

- `QUICKSHIP_MODE=test` to submit to the QuickShip Test section. Change to `live` only after testing and approval.
- `QUICKSHIP_API_URL=https://head.quikshipx.com/api/create-order-v1`
- `QUICKSHIP_CLIENT_CODE`
- `QUICKSHIP_USER_ID`
- `QUICKSHIP_WAREHOUSE_ID`
- `QUICKSHIP_TEST_SECRET` for test submissions
- `QUICKSHIP_LIVE_SECRET` for live submissions

Never commit `.env` or share either secret in chat. On Replit, store the selected API secret in Replit Secrets. On the VPS, put it only in the server's `.env`; `ecosystem.config.cjs` loads `.env` and passes the QuickShip values into PM2.

The PDF leaves its “Test URL” blank and directs clients to use the test secret. The configured endpoint therefore defaults to the only URL listed in the PDF; confirm with QuickShip if they later provide a distinct test URL.

## Create and send an isolated test order

The Admin → Orders page now has a **QuickShip test order** section. Click **Create test order** to create a separate ₹100 sample item in the QuickShip test-order collection. It does not create a customer sale, affect inventory or revenue, or send a customer notification.

Enter a test recipient/address approved by QuickShip, a 10-digit phone number, actual package type and measurements, and choose prepaid or COD. Click **Send test order to QuickShip**. The server only permits this test-order action while `QUICKSHIP_MODE=test`.

## Send an existing approved order

1. Set `QUICKSHIP_MODE=test` and add the newly rotated test secret and account values.
2. Build and restart the app process so PM2 loads the new environment.
3. In Admin → Orders, open a paid/approved order. For COD, the COD advance must be verified first.
4. In the QuickShip section, select the actual package type and shipping mode, then enter measured weight in grams and parcel dimensions in centimeters.
5. Click **Create test shipment** once.
6. Confirm the record appears in QuickShip’s **Test** section. The API response is stored on the order; this API guide does not describe AWB, label, or tracking endpoints.

For COD, the request sends the remaining `codAmountDue` to the courier, not the amount already paid online. Prepaid orders send a COD amount of zero. The customer-facing shipping charges and checkout calculations are unchanged.

## Important

The generated QuickShip screenshot showed API secrets. Rotate the test and live secrets before adding them to the app. Also rotate any other credentials that were ever placed in the tracked `.env.example`; replacing the example file does not remove values from Git history.

The API guide does not define a response schema, label/tracking API, package defaults, or test-specific URL. This integration stores and displays the create-order response as received and requires an admin to enter real parcel measurements for each shipment.

QuickShip validates recipient phones as exactly 10 digits. The server strips a leading Indian `+91` country code or trunk `0` before sending; any other invalid length is rejected before calling QuickShip.
