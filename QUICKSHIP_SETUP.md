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
For VPS live bookings, set `QUICKSHIP_MODE=live`; the current PM2 config forwards `QUICKSHIP_LIVE_SECRET` and does not pass the test secret.

The PDF leaves its “Test URL” blank and directs clients to use the test secret. The configured endpoint therefore defaults to the only URL listed in the PDF; confirm with QuickShip if they later provide a distinct test URL.

## Send an existing approved order

1. Set `QUICKSHIP_MODE=test` and add the newly rotated test secret and account values.
2. Build and restart the app process so PM2 loads the new environment.
3. In Admin → Orders, open a paid/approved order. For COD, the COD advance must be verified first.
4. In the QuickShip section, select the actual package type and shipping mode, then enter measured weight in grams and parcel dimensions in centimeters.
5. Click **Create test shipment** once.
6. Confirm the record appears in QuickShip’s **Test** section. The API response is stored on the order; this API guide does not describe AWB, label, or tracking endpoints.

For QuickShip, `order_amount` and `commodity_amount` use the product subtotal. For COD, `shipping_amount` is zero because the COD shipping/confirmation charge is paid online and must not be sent to QuickShip; only the remaining product amount is collected as COD. Prepaid orders keep their seller shipping amount separate and send a COD amount of zero. Customer checkout charges are unchanged.

## Important

The generated QuickShip screenshot showed API secrets. Rotate the test and live secrets before adding them to the app. Also rotate any other credentials that were ever placed in the tracked `.env.example`; replacing the example file does not remove values from Git history.

The API guide does not define a response schema, label/tracking API, package defaults, test-specific URL, or delete/cancel endpoint. Remove a test booking from QuickShip’s portal manually, then use **Reset QuickShip test shipment** in the Admin order details to clear the local test status; this preserves the customer order and payment.

QuickShip validates recipient phones as exactly 10 digits. The server automatically removes the Indian `+91` country code or trunk `0` and sends the remaining 10 digits; no separate phone entry is required.
