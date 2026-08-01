# Ramani Fashion — Technical Documentation

> Full-stack e-commerce platform for Ramani Fashion, a saree retailer.
> Document covers architecture, credentials, API reference, and deployment.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Project Structure](#3-project-structure)
4. [Frontend](#4-frontend)
5. [Backend](#5-backend)
6. [Database](#6-database)
7. [Third-Party Integrations](#7-third-party-integrations)
8. [Credentials & Environment Variables](#8-credentials--environment-variables)
9. [API Documentation](#9-api-documentation)
10. [Hosting & Infrastructure](#10-hosting--infrastructure)
11. [Deployment Steps](#11-deployment-steps)
12. [Admin Panel Guide](#12-admin-panel-guide)
13. [Utility Scripts](#13-utility-scripts)

---

## 1. Project Overview

Ramani Fashion is a full-stack Indian e-commerce website specialising in sarees. It supports:

- Customer-facing storefront with product browsing, filtering, cart, wishlist, and checkout
- OTP-based WhatsApp authentication (no password required)
- PhonePe payment gateway (prepaid) and Cash on Delivery
- Shiprocket integration for shipping label generation and order tracking
- Cloudinary and local file storage for product images
- Admin panel for product, order, category, and media management
- SMS-based OTP fallback via MSG91

**Live domain:** `https://ramanifashion.in`

---

## 2. Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, Tailwind CSS 3, shadcn/ui, Radix UI, Framer Motion |
| Backend | Node.js 20, Express.js 4, TypeScript |
| Database | MongoDB (MongoDB Atlas cloud) + Mongoose ODM |
| Auth | Session-based (express-session + connect-pg-simple) + OTP via SMS |
| Payments | PhonePe Payment Gateway (Production) |
| Shipping | Shiprocket API |
| OTP / SMS | MSG91 WhatsApp API + SMS fallback |
| Email | Nodemailer via Gmail SMTP |
| Image Storage | Cloudinary CDN + local `/public/images/` |
| Process Manager | PM2 |
| Reverse Proxy | Nginx |
| SSL | Let's Encrypt (Certbot) |
| Package Manager | npm |

---

## 3. Project Structure

```
RamanifashionV3/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   ├── ui/            # shadcn/ui base components
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── HeroCarousel.tsx
│   │   │   ├── ProductCard.tsx
│   │   │   ├── FilterSidebar.tsx
│   │   │   ├── ReviewSection.tsx
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── admin/         # Admin panel pages
│   │   │   │   ├── AdminDashboard.tsx
│   │   │   │   ├── AdminLogin.tsx
│   │   │   │   ├── ProductManagement.tsx
│   │   │   │   ├── OrderManagement.tsx
│   │   │   │   ├── CategoryManagement.tsx
│   │   │   │   ├── CustomerManagement.tsx
│   │   │   │   ├── InventoryManagement.tsx
│   │   │   │   ├── Analytics.tsx
│   │   │   │   ├── MediaManagement.tsx
│   │   │   │   ├── ReviewManagement.tsx
│   │   │   │   ├── AnnouncementManagement.tsx
│   │   │   │   └── Settings.tsx
│   │   │   ├── Home.tsx
│   │   │   ├── Products.tsx
│   │   │   ├── ProductDetail.tsx
│   │   │   ├── Cart.tsx
│   │   │   ├── Checkout.tsx
│   │   │   ├── Orders.tsx
│   │   │   ├── Profile.tsx
│   │   │   ├── Wishlist.tsx
│   │   │   ├── Login.tsx
│   │   │   ├── Collections.tsx
│   │   │   ├── NewArrivals.tsx
│   │   │   ├── BestSeller.tsx
│   │   │   ├── Sale.tsx
│   │   │   ├── TrendingCollection.tsx
│   │   │   ├── Occasions.tsx
│   │   │   ├── AboutUs.tsx
│   │   │   ├── FAQ.tsx
│   │   │   ├── Shipping.tsx
│   │   │   ├── Returns.tsx
│   │   │   ├── Privacy.tsx
│   │   │   ├── Terms.tsx
│   │   │   ├── SizeGuide.tsx
│   │   │   └── PaymentCallback.tsx
│   │   └── lib/               # Utilities (API client, query hooks, etc.)
├── server/                    # Express backend
│   ├── index.ts               # App entry point
│   ├── routes.ts              # All API route handlers
│   ├── models.ts              # Mongoose models (MongoDB schemas)
│   ├── db.ts                  # MongoDB connection
│   ├── storage.ts             # In-memory storage interface (legacy)
│   ├── seed.ts                # Database seeding logic
│   ├── vite.ts                # Vite dev middleware integration
│   ├── phonepe-service.ts     # PhonePe payment service
│   ├── shiprocket.service.ts  # Shiprocket shipping service
│   ├── cloudinary-service.ts  # Cloudinary image service
│   ├── sms-service.ts         # MSG91 SMS service
│   ├── whatsapp-service.ts    # WhatsApp OTP service
│   ├── email-service.ts       # Nodemailer email service
│   └── upload-config.ts       # Multer file upload config
├── shared/
│   └── schema.ts              # Shared Zod validation schemas
├── public/
│   ├── images/                # Locally stored product images
│   ├── media/                 # Hero banners, promotional video
│   └── favicon.png
├── uploads/                   # Temporary upload staging directory
├── dist/                      # Production build output (generated)
├── package.json
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── drizzle.config.ts
├── ecosystem.config.cjs       # PM2 production config
├── nginx.conf                 # Nginx reverse proxy config
├── clear_customer_data.js     # Utility: wipe non-product DB data
└── TECHNICAL_DOCUMENTATION.md
```

---

## 4. Frontend

### Framework & Build

- **Vite 5** as the build tool and dev server
- **React 18** with hooks throughout; no class components
- **TypeScript** with strict mode
- **Tailwind CSS 3** for styling; extended with `tw-animate-css` and `tailwindcss-animate`
- **shadcn/ui** component library built on Radix UI primitives

### Key Libraries

| Library | Purpose |
|---------|---------|
| `wouter` | Client-side routing (lightweight React Router alternative) |
| `@tanstack/react-query` | Server state management, API caching |
| `react-hook-form` + `zod` | Form management and validation |
| `framer-motion` | Animations |
| `recharts` | Analytics charts in admin |
| `embla-carousel-react` | Image carousels |
| `react-day-picker` | Date pickers in order filters |
| `lucide-react` + `react-icons` | Icon sets |

### Path Aliases

```
@/        → client/src/
@shared/  → shared/
@assets/  → attached_assets/
```

### Frontend Entry

- Root: `client/index.html`
- App entry: `client/src/main.tsx` → `client/src/App.tsx`
- Routes defined in `App.tsx` using `wouter`

### Build Output

Production build writes to `dist/public/` (served by Express in production or Nginx directly).

---

## 5. Backend

### Framework

Express.js 4 running on Node.js 20, written in TypeScript, transpiled at runtime with `tsx` (development) or compiled to ESM with `esbuild` (production).

### Server Entry Point

`server/index.ts` — sets up middleware, mounts routes, seeds DB, starts the HTTP server on port `5000`.

### Middleware Stack (in order)

1. `express.json` — JSON body parsing (100 MB limit)
2. Content-Security-Policy headers (allows PhonePe scripts, fonts, etc.)
3. Static file serving for `/attached_assets`, `/uploads`, `/images`, `/media`
4. Request logging middleware (logs all `/api` requests with duration)
5. Registered API routes
6. Error handler
7. Vite dev middleware (development only) or static serving (production)

### Session Management

- `express-session` with `memorystore` for session storage
- Session secret from `SESSION_SECRET` environment variable
- Sessions are used for admin authentication; customers use JWT-based OTP login

### Authentication

**Admin Auth:**
- `POST /api/admin/login` sets an admin session
- Protected routes use `authenticateAdmin` middleware (checks `req.session.adminId`)

**Customer Auth:**
- OTP sent to mobile number via WhatsApp (MSG91) or SMS (MSG91 SMS)
- On verify, a JWT token is issued and stored client-side
- Protected routes use `authenticateCustomer` middleware (validates Bearer JWT)

### File Uploads

Multer is configured in `server/upload-config.ts`:
- Product images → `public/images/`
- Media (banners, video) → `public/media/`
- Review photos → `uploads/`
- 50 MB size limit

---

## 6. Database

### Primary Database: MongoDB Atlas

| Property | Value |
|----------|-------|
| Provider | MongoDB Atlas (cloud) |
| Cluster | `ramanifashion.tknlkyl.mongodb.net` |
| App name | `ramanifashion` |
| Database user | `ramanifashion2026_db_user` |
| Connection URI | See [Credentials](#8-credentials--environment-variables) |

### MongoDB Models (`server/models.ts`)

#### Product
```
name, slug, description, shortDescription, price, originalPrice,
images[], category, subcategory, tags[], colorVariants[{
  color, colorCode, images[], stock
}], specifications{}, isActive, isFeatured, isBestseller, isNewArrival,
rating, reviewCount, displayOrder
```

#### Customer
```
phone (unique), name, email, profileImage, isActive, createdAt
```

#### Order
```
orderNumber, customerId, customerPhone, items[{
  productId, name, image, color, price, quantity
}], shippingAddress, subtotal, shippingCharge, total,
paymentMethod (COD | PhonePe), paymentStatus, orderStatus,
phonePeTransactionId, phonePeMerchantOrderId,
shiprocketOrderId, shiprocketShipmentId, awbCode,
courierName, trackingUrl, notes, createdAt
```

#### Review
```
productId, customerId, customerName, rating (1-5),
title, comment, verifiedPurchase, photos[], helpful,
isApproved, createdAt
```

#### Category
```
name, slug, image, subCategories[{ name, slug, image }],
isActive, order
```

#### AdminUser
```
email (unique), password (bcrypt hashed), name, role
```

#### Address
```
customerId, name, phone, addressLine1, addressLine2,
city, state, pincode, isDefault
```

#### Cart
```
customerId, items[{ productId, color, quantity }]
```

#### Wishlist
```
customerId, products[]
```

#### OTP
```
phone, otp (6-digit), expiresAt, attempts, isUsed
```

#### HeroBanner
```
imageUrl, mobileImageUrl, altText, linkUrl, isActive, order
```

#### AnnouncementBar
```
text, isActive, backgroundColor, textColor
```

#### Settings
```
siteName, logo, currency, freeShippingThreshold,
shippingCharge, contactEmail, contactPhone, socialLinks{}
```

#### ContactSubmission
```
name, email, phone, subject, message, createdAt
```

### Connection Caching

The DB connection is cached on the `global` object (`global.mongoose`) so it survives hot-reloads in development without opening multiple connections.

### Default Admin Account

On first boot, `server/seed.ts` creates an admin if none exists:

| Field | Value |
|-------|-------|
| Email | `deepahande@ramanifashion.in` |
| Password | Set during seed (check `server/seed.ts` for the default) |

---

## 7. Third-Party Integrations

### 7.1 PhonePe Payment Gateway

- **Mode:** Production
- **Merchant ID:** `M22QN7SRPWWQ4`
- **Base URL:** `https://api.phonepe.com/apis/hermes`
- **Flow:** Customer initiates payment → PhonePe hosted checkout → callback to `/payment-callback` → status confirmed via webhook at `/api/payment/phonepe/webhook`
- **Checksum:** SHA256(`payload_base64` + `/pg/v1/pay` + `saltKey`) + `###` + `saltIndex`

### 7.2 Shiprocket

- **Purpose:** Create shipment orders, assign AWB, schedule pickups, generate labels, track shipments
- **Auth:** JWT token obtained by logging in with email/password; token is cached and refreshed on expiry
- **Flow:** Admin approves order → backend calls Shiprocket → AWB assigned → label generated → tracking URL stored on order

### 7.3 MSG91 (SMS OTP)

- **Purpose:** OTP delivery via SMS as fallback
- **Sender ID:** `RAMFA`
- **Template ID:** `1707177503961928847`
- OTP is 6 digits, stored in MongoDB `otps` collection with 5-minute expiry

### 7.4 WhatsApp OTP

- **Provider:** WhatsApp Business API via `whatsapp-service.ts`
- Sends OTP via WhatsApp message to customer's registered mobile number
- Falls back to SMS if WhatsApp delivery fails

### 7.5 Cloudinary

- **Cloud name:** `dttagqkxr`
- **Purpose:** Cloud CDN for product images (optional; local storage is the primary fallback)
- Images can be served from both Cloudinary URLs and local `/images/` path

### 7.6 Gmail SMTP (Nodemailer)

- **Gmail account:** `ramanifashion2026@gmail.com`
- **Purpose:** Order confirmation emails, contact form notifications
- Uses Gmail App Password (not the account login password)

---

## 8. Credentials & Environment Variables

> ⚠️ Keep these values secure. Do not commit them to a public repository.

### All Required Environment Variables

| Variable | Value | Purpose |
|----------|-------|---------|
| `MONGODB_URI` | `mongodb+srv://ramanifashion2026_db_user:Fvgh6aJF8YK6R9rQ@ramanifashion.tknlkyl.mongodb.net/?appName=ramanifashion` | MongoDB Atlas connection string |
| `SESSION_SECRET` | *(set separately)* | Express session signing key |
| `PORT` | `5000` | HTTP server port |
| `NODE_ENV` | `production` | Runtime environment |
| `HOST_URL` | `https://ramanifashion.in` | Public base URL (used in payment callbacks) |
| `PHONEPE_MODE` | `PRODUCTION` | PhonePe environment |
| `PHONEPE_MERCHANT_ID` | `M22QN7SRPWWQ4` | PhonePe merchant identifier |
| `PHONEPE_CLIENT_ID` | `M22QN7SRPWWQ4_2511161203` | PhonePe client ID |
| `PHONEPE_CLIENT_SECRET` | `NGFiNzVkZGYtNjhjYi00OTFjLWI1MWMtMGNkM2U5ZGI4NWJj` | PhonePe client secret |
| `PHONEPE_SALT_KEY` | `1` | PhonePe checksum salt key |
| `PHONEPE_SALT_INDEX` | `5b5b1002-099f-4ae7-abda-a2507503a219` | PhonePe salt index |
| `SHIPROCKET_API_EMAIL` | `raneaniket23@gmail.com` | Shiprocket login email |
| `SHIPROCKET_API_PASSWORD` | `!ExeJ2E&MyR4sUbK` | Shiprocket login password |
| `CLOUDINARY_CLOUD_NAME` | `dttagqkxr` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | `999667918396535` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | `nYRix_SAntFAS_LImwSxdc-O7Lk` | Cloudinary API secret |
| `SMS_API_KEY` | `EmjkjMNYrouCuA1i` | MSG91 SMS API key |
| `SMS_SENDER_ID` | `RAMFA` | MSG91 SMS sender ID |
| `SMS_TEMPLATE_ID` | `1707177503961928847` | MSG91 approved OTP template ID |
| `GMAIL_USER` | `ramanifashion2026@gmail.com` | Gmail sender address |
| `GMAIL_APP_PASSWORD` | `jiklrptppoitanrp` | Gmail App Password (16 chars) |

### Sample `.env` file

```env
MONGODB_URI=mongodb+srv://ramanifashion2026_db_user:Fvgh6aJF8YK6R9rQ@ramanifashion.tknlkyl.mongodb.net/?appName=ramanifashion
SESSION_SECRET=your_random_secret_string_here
PORT=5000
NODE_ENV=production
HOST_URL=https://ramanifashion.in

PHONEPE_MODE=PRODUCTION
PHONEPE_MERCHANT_ID=M22QN7SRPWWQ4
PHONEPE_CLIENT_ID=M22QN7SRPWWQ4_2511161203
PHONEPE_CLIENT_SECRET=NGFiNzVkZGYtNjhjYi00OTFjLWI1MWMtMGNkM2U5ZGI4NWJj
PHONEPE_SALT_KEY=1
PHONEPE_SALT_INDEX=5b5b1002-099f-4ae7-abda-a2507503a219

SHIPROCKET_API_EMAIL=raneaniket23@gmail.com
SHIPROCKET_API_PASSWORD=!ExeJ2E&MyR4sUbK

CLOUDINARY_CLOUD_NAME=dttagqkxr
CLOUDINARY_API_KEY=999667918396535
CLOUDINARY_API_SECRET=nYRix_SAntFAS_LImwSxdc-O7Lk

SMS_API_KEY=EmjkjMNYrouCuA1i
SMS_SENDER_ID=RAMFA
SMS_TEMPLATE_ID=1707177503961928847

GMAIL_USER=ramanifashion2026@gmail.com
GMAIL_APP_PASSWORD=jiklrptppoitanrp
```

---

## 9. API Documentation

Base URL (production): `https://ramanifashion.in`  
Base URL (development): `http://localhost:5000`

All JSON responses follow the pattern:
```json
{ "success": true, "data": {...} }
// or on error:
{ "message": "Error description" }
```

Authentication for customer routes: `Authorization: Bearer <jwt_token>`  
Authentication for admin routes: Session cookie (set on admin login)

---

### 9.1 Public Routes (No Auth Required)

#### Categories

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/categories` | List all active categories with subcategories |
| `GET` | `/api/categories/:slug` | Get a single category by slug |

#### Products

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/products` | List products with filters |
| `GET` | `/api/products/:id` | Get product details by ID |
| `GET` | `/api/search` | Search products by keyword |
| `GET` | `/api/filters` | Get available filter options (colors, price ranges, etc.) |
| `GET` | `/api/price-range` | Get min/max price range across all products |

**`GET /api/products` Query Parameters:**
```
category     — category slug
subcategory  — subcategory name
color        — color filter
minPrice     — minimum price
maxPrice     — maximum price
sort         — price_asc | price_desc | newest | rating
page         — page number (default 1)
limit        — items per page (default 20)
isFeatured   — true/false
isBestseller — true/false
isNewArrival — true/false
isOnSale     — true/false
```

#### Reviews

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/reviews/homepage` | Get featured reviews for homepage |
| `GET` | `/api/reviews/:productId` | Get all approved reviews for a product |

#### Auth

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/register` | `{ phone, name, email? }` | Register new customer |
| `POST` | `/api/auth/login` | `{ phone }` | Request login OTP |
| `POST` | `/api/auth/send-otp` | `{ phone }` | Send OTP to phone |
| `POST` | `/api/auth/verify-otp` | `{ phone, otp }` | Verify OTP, returns JWT |

#### Misc

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/contact` | Submit contact form |
| `GET` | `/api/hero-banners` | Get active hero banner images |
| `GET` | `/api/announcement-bar` | Get active announcement bar content |
| `GET` | `/api/settings` | Get public site settings |
| `GET` | `/api/home-circles` | Get category circle data for homepage |
| `POST` | `/payment-callback` | PhonePe payment redirect callback |
| `POST` | `/api/payment/phonepe/webhook` | PhonePe async status webhook |

---

### 9.2 Customer Routes (Auth Required — JWT Bearer)

#### Profile

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/auth/me` | Get current customer profile |
| `PUT` | `/api/customer/profile` | Update customer name/email/profileImage |

#### Cart

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `GET` | `/api/cart` | — | Get cart items |
| `POST` | `/api/cart` | `{ productId, color, quantity }` | Add/update item |
| `PUT` | `/api/cart/:productId` | `{ quantity, color }` | Update item quantity |
| `DELETE` | `/api/cart/:productId` | — | Remove item from cart |

#### Wishlist

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/wishlist` | Get wishlist |
| `POST` | `/api/wishlist/:productId` | Toggle product in/out of wishlist |
| `DELETE` | `/api/wishlist/:productId` | Remove product from wishlist |

#### Addresses

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/addresses` | List saved addresses |
| `POST` | `/api/addresses` | Add new address |
| `PUT` | `/api/addresses/:id` | Update address |
| `DELETE` | `/api/addresses/:id` | Delete address |

**Address Body:**
```json
{
  "name": "Deepa Hande",
  "phone": "9999999999",
  "addressLine1": "123 Main St",
  "addressLine2": "Apt 4B",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "isDefault": true
}
```

#### Orders

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `GET` | `/api/orders` | — | List customer's orders |
| `GET` | `/api/orders/:id` | — | Get order details |
| `POST` | `/api/orders` | See below | Create new order |

**`POST /api/orders` Body:**
```json
{
  "items": [
    { "productId": "...", "color": "Red", "quantity": 2 }
  ],
  "shippingAddress": { ...address fields... },
  "paymentMethod": "COD",
  "notes": "Please pack carefully"
}
```

#### Payments

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/payment/phonepe/initiate` | Initiate PhonePe payment for an order |
| `GET` | `/api/payment/phonepe/status/:merchantOrderId` | Check payment status |

**`POST /api/payment/phonepe/initiate` Body:**
```json
{
  "orderId": "mongo_order_id",
  "amount": 1299,
  "customerPhone": "9999999999"
}
```

#### Reviews

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/api/reviews` | `{ productId, rating, title, comment }` | Submit review |
| `POST` | `/api/reviews/upload-image` | `multipart/form-data: image` | Upload review photo |
| `PUT` | `/api/reviews/:reviewId/helpful` | — | Vote review as helpful |

---

### 9.3 Admin Routes (Auth Required — Session Cookie)

#### Admin Auth

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `POST` | `/api/admin/login` | `{ email, password }` | Admin login (sets session) |
| `GET` | `/api/admin/verify` | — | Verify current admin session |

#### Categories (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/admin/categories` | Create category |
| `PUT` | `/api/admin/categories/:id` | Update category |
| `DELETE` | `/api/admin/categories/:id` | Delete category |

#### Products (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/admin/products` | Create product |
| `PATCH` | `/api/admin/products/:id` | Update product |
| `DELETE` | `/api/admin/products/:id` | Delete product |
| `GET` | `/api/admin/inventory` | View inventory with stock levels |
| `POST` | `/api/admin/products/import` | Bulk import products via Excel file |
| `GET` | `/api/admin/products/export` | Export all products as Excel |

#### Orders (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/orders` | List all orders (with filters) |
| `GET` | `/api/admin/orders/:id` | Get order details |
| `POST` | `/api/admin/orders/:id/approve` | Approve order → triggers Shiprocket |
| `POST` | `/api/admin/orders/:id/reject` | Reject order |

#### Customers (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/customers` | List all customers |
| `GET` | `/api/admin/customers/:id` | Get customer details |

#### Reviews (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/reviews` | List all reviews pending approval |
| `PUT` | `/api/admin/reviews/:id/approve` | Approve a review |
| `DELETE` | `/api/admin/reviews/:id` | Delete a review |

#### Media (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/admin/upload-media` | Upload hero banner, ramani-banner, or promotional video |
| `POST` | `/api/admin/hero-banners` | Add a hero banner entry |
| `PUT` | `/api/admin/hero-banners/:id` | Update hero banner |
| `DELETE` | `/api/admin/hero-banners/:id` | Delete hero banner |

#### Announcements (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/admin/announcements` | List announcements |
| `POST` | `/api/admin/announcements` | Create announcement |
| `PUT` | `/api/admin/announcements/:id` | Update announcement |
| `DELETE` | `/api/admin/announcements/:id` | Delete announcement |

#### Settings & Analytics (Admin)

| Method | Path | Description |
|--------|------|-------------|
| `PUT` | `/api/admin/settings` | Update site settings |
| `GET` | `/api/admin/analytics` | Get dashboard analytics (revenue, orders, customers) |

---

## 10. Hosting & Infrastructure

### Production Server

| Property | Details |
|----------|---------|
| Server type | Linux VPS (Hostinger/similar) |
| Server user | `root` |
| Project directory | `/root/RamanifashionV3` |
| Domain | `ramanifashion.in` and `www.ramanifashion.in` |
| SSL | Let's Encrypt via Certbot (auto-renew) |
| SSL cert path | `/etc/letsencrypt/live/ramanifashion.in/` |
| Process manager | PM2 (`ramaniV2` app) |
| Reverse proxy | Nginx |
| Node.js version | 20 |

### Nginx Configuration

The `nginx.conf` file in the project root is the Nginx site config. It:

- Serves frontend static files from `/root/RamanifashionV3/dist/public`
- Proxies `/api/*` to Express on `http://localhost:5000`
- Proxies `/images`, `/media`, `/payment-callback` to Express
- Redirects HTTP → HTTPS
- Sets `client_max_body_size 20M` for file uploads

**Nginx site config location on server:**
```
/etc/nginx/sites-available/ramanifashion.in
/etc/nginx/sites-enabled/ramanifashion.in   ← symlinked
```

### PM2 Process

PM2 manages the Node.js process. Config: `ecosystem.config.cjs`

```bash
# View running processes
pm2 list

# View logs
pm2 logs ramaniV2

# Restart
pm2 restart ramaniV2

# Stop
pm2 stop ramaniV2
```

---

## 11. Deployment Steps

### Prerequisites

- Node.js 20 installed on server (`nvm` recommended)
- `npm` available
- PM2 installed globally: `npm install -g pm2`
- Nginx installed: `apt install nginx`
- Certbot installed for SSL: `apt install certbot python3-certbot-nginx`

---

### Step 1 — Clone the Repository

```bash
cd /root
git clone <repository_url> RamanifashionV3
cd RamanifashionV3
```

### Step 2 — Install Dependencies

```bash
npm install
```

### Step 3 — Configure Environment Variables

Create a `.env` file in the project root (or set them in `ecosystem.config.cjs`):

```bash
cp .env.example .env   # if example exists
# Then fill in all values from Section 8 above
```

Alternatively, all env vars are already defined in `ecosystem.config.cjs` — update them there.

### Step 4 — Build the Application

```bash
npm run build
```

This produces:
- `dist/public/` — compiled React frontend
- `dist/index.js` — compiled Express server

### Step 5 — Configure Nginx

```bash
# Copy the nginx config
cp nginx.conf /etc/nginx/sites-available/ramanifashion.in

# Enable the site
ln -s /etc/nginx/sites-available/ramanifashion.in /etc/nginx/sites-enabled/

# Test config
nginx -t

# Reload Nginx
systemctl reload nginx
```

### Step 6 — Set Up SSL (First Time)

```bash
certbot --nginx -d ramanifashion.in -d www.ramanifashion.in
```

Follow prompts. Certbot will auto-modify the Nginx config and set up auto-renewal.

### Step 7 — Start with PM2

```bash
# Start using the ecosystem config
pm2 start ecosystem.config.cjs

# Save PM2 process list for auto-restart on reboot
pm2 save

# Set PM2 to start on system boot
pm2 startup
# (Run the command it outputs)
```

### Step 8 — Verify Deployment

```bash
# Check process is running
pm2 status

# Check logs for errors
pm2 logs ramaniV2 --lines 50

# Check Nginx
systemctl status nginx

# Test the site
curl -I https://ramanifashion.in
```

---

### Updating the Application (Re-Deploy)

```bash
cd /root/RamanifashionV3

# Pull latest changes
git pull origin main

# Install any new dependencies
npm install

# Rebuild
npm run build

# Restart the server
pm2 restart ramaniV2
```

---

### Development Mode (Local)

```bash
# Install dependencies
npm install

# Start dev server (hot-reload, port 5000)
npm run dev
```

The app runs at `http://localhost:5000`. Both frontend (Vite HMR) and backend are served from a single port.

---

## 12. Admin Panel Guide

### Accessing the Admin Panel

URL: `https://ramanifashion.in/admin`

Default credentials:
- **Email:** `deepahande@ramanifashion.in`
- **Password:** *(set during initial seed — check `server/seed.ts`)*

### Admin Panel Sections

| Section | URL | Description |
|---------|-----|-------------|
| Dashboard | `/admin` | Overview stats: orders, revenue, customers, products |
| Products | `/admin/products` | Add/edit/delete products, manage color variants, upload images |
| Categories | `/admin/categories` | Manage categories and subcategories |
| Orders | `/admin/orders` | View/approve/reject orders, trigger Shiprocket shipment |
| Customers | `/admin/customers` | Browse customer list, view order history |
| Inventory | `/admin/inventory` | View stock levels by product and color |
| Reviews | `/admin/reviews` | Approve or delete customer reviews |
| Media | `/admin/media` | Upload hero banners, ramani-banner, and promotional video |
| Announcements | `/admin/announcements` | Manage marquee announcement bar |
| Analytics | `/admin/analytics` | Revenue charts, top products, order trends |
| Settings | `/admin/settings` | Site name, shipping charges, free shipping threshold |

### Order Workflow

```
Order Placed → Pending
     ↓ (Admin approves)
Approved → Shiprocket order created → AWB assigned → Pickup scheduled
     ↓
Shipped → Delivered
     ↓ (Admin rejects instead)
Rejected
```

---

## 13. Utility Scripts

### `clear_customer_data.js`

Wipes all customer data (orders, carts, wishlists, OTPs, etc.) from MongoDB while preserving products and admin users. Useful for clearing test data before going live.

```bash
# Run with production DB
MONGODB_URI="<connection_string>" node clear_customer_data.js
```

> ⚠️ **Irreversible.** Always back up MongoDB Atlas before running this.

### `clear_customer_data.mjs`

ESM version of the same script. Use with:

```bash
MONGODB_URI="<connection_string>" node clear_customer_data.mjs
```

### Drizzle Kit (Legacy / Unused)

`drizzle.config.ts` and `shared/schema.ts` contain PostgreSQL schema definitions from an earlier phase of development. These are **not actively used** — the app runs entirely on MongoDB. They can be ignored.

---

## Setup Guides (Separate Files)

| File | Content |
|------|---------|
| `MSG91_SETUP_GUIDE.md` | Step-by-step guide to set up MSG91 WhatsApp OTP |
| `SHIPROCKET_SETUP_GUIDE.md` | Shiprocket account and API setup |
| `SHIPROCKET_TESTING_GUIDE.md` | How to test Shiprocket integration end-to-end |
| `design_guidelines.md` | Brand colors, typography, UI design guidelines |

---

*Document generated: August 2026*
