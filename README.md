# Trimaan Real Estate And Developer

A full-stack Indian real estate marketplace inspired by 99acres.com, built with React, TypeScript, Tailwind CSS, Express.js, MongoDB/Mongoose, Google Maps Platform, and Cloudinary-ready media management.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router v6, Axios (with automatic JWT refresh interceptor), React Hook Form, `@vis.gl/react-google-maps` (Maps JS API + Places API New `AutocompleteSuggestion`), and Lucide icons.
- **Backend (`server.ts`, `server/`)**: Express.js REST APIs, Helmet security headers, rate limiting, Zod request validation, Multer image uploads (Cloudinary with automatic local `/uploads` disk fallback), Nodemailer SMTP (with console preview fallback), and SEO endpoints (`/sitemap.xml`, `/robots.txt`).
- **Database (`server/models/index.ts`, `server/db.ts`)**: 16 Mongoose models (`User`, `Property`, `Category`, `Location`, `Inquiry`, `Favorite`, `PropertyView`, `SiteVisit`, `Notification`, `Review`, `Plan`, `Subscription`, `BlogPost`, `AdminLog`, `WebsiteSetting`, `PropertyReport`) with compound indexes and full-text search. Connects to `MONGODB_URI` or falls back automatically to an embedded `MongoMemoryServer` instance for local evaluation.

---

## Key Features

1. **19 Public Pages & SEO Routes**:
   - Home, Buy (`/buy`), Rent (`/rent`), Commercial (`/commercial`), Residential (`/residential`), Plot & Land (`/plots-land`), Agricultural Land (`/agricultural-land`), Property Details (`/property/:slugOrId`), Search Results (`/search`), About Us, Contact Us, Post Property (`/post-property`), Login, Register, Forgot/Reset Password, Privacy Policy, Terms & Conditions, HTML Sitemap, and 404.
   - City SEO pages (`/property/buy/:city`, `/property/rent/:city`, `/property/commercial/:city`), dynamic `<title>`, canonical URLs, OpenGraph/Twitter tags, `RealEstateListing` JSON-LD, `/sitemap.xml`, and `/robots.txt`.
2. **9-Step Property Submission Wizard**:
   - Captures Basic Details, Location + interactive Google Maps pin picker, Area (sq.ft / sq.yd / sq.m / acre), Configuration, Pricing (INR Lakhs/Crores formatting), Amenities, Photos/Floorplan/Video, Contact/Role, and Review & Submit.
   - **Mandatory Moderation Workflow**: All newly submitted listings receive `approvalStatus = "PENDING"` and are excluded from public endpoints until an Admin approves them. Material edits by non-admins to approved listings automatically revert `approvalStatus` to `"PENDING"`.
3. **Advanced Search Engine**:
   - Live city/locality/pincode autocomplete, URL-synced filters (purpose, category, subcategory, city, locality, sector, budget range, BHK, area unit/range, furnishing, facing, possession, amenities), Grid/Map view toggle, and sorting (`latest`, `price_asc`, `price_desc`, `area_asc`, `featured`).
4. **Role-Based Dashboards**:
   - **Buyer**: Saved properties, sent inquiries, site visit schedule & notifications.
   - **Seller / Agent / Builder**: My listings with moderation status & rejection feedback, quick pause/sold controls, leads & visit responses, and RERA/agency profile.
   - **Admin Panel (`/admin`)**: KPI analytics, pending property approval/rejection queue with mandatory reason, verify/feature toggles, user management (ban/activate/role), inquiries with CSV export, spam/report moderation, blog CMS, and audit logs.
5. **Security & Spam Protection**:
   - Access + Refresh JWT tokens, bcrypt password hashing, RBAC middleware, honeypot + challenge/reCAPTCHA verification on inquiries, and rate-limited auth/submission endpoints.

---

## Environment Variables

Copy `.env.example` to `.env` for local or production configuration:

| Variable | Purpose |
| :--- | :--- |
| `PORT` | Server port (defaults to `3000`) |
| `APP_URL` | Public origin URL for sitemap & email links |
| `MONGODB_URI` | MongoDB connection string (optional in dev; uses embedded `MongoMemoryServer` when empty) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Secrets for signing JWT tokens |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps Platform key for interactive maps and Places Autocomplete |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional Cloudinary media hosting (falls back to `/uploads`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional SMTP credentials (logs to console when unset) |
| `RECAPTCHA_SECRET_KEY` | Optional Google reCAPTCHA verification secret |

---

## Running Locally & Seeding

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Manually re-run the idempotent sample database seed
npm run seed

# Production build and start
npm run build
npm start
```

> Note: When the server starts with an empty database, `seedIfEmpty()` automatically populates sample Tricity/Punjab listings (all marked `isDemoData: true`), categories, locations, blog posts, plans, and demo user accounts.

---

## Demo Evaluation Accounts

All seeded accounts share the password **`Trimaan@2026`**:

| Role | Email | Dashboard |
| :--- | :--- | :--- |
| **Super Admin** | `admin@trimaanrealestate.in` | `/admin` |
| **Buyer** | `buyer.demo@trimaanrealestate.in` | `/dashboard/buyer` |
| **Property Owner (Seller)** | `seller.demo@trimaanrealestate.in` | `/dashboard/seller` |
| **Real Estate Agent** | `agent.demo@trimaanrealestate.in` | `/dashboard/partner` |
| **Builder / Developer** | `builder.demo@trimaanrealestate.in` | `/dashboard/partner` |

Seeded sample property `TRM-2026-1011` (`Pending Review Independent Kothi in Sector 6, Patiala`) intentionally starts in `PENDING` state so you can verify that pending listings stay hidden publicly until approved in `/admin`.
