# DineFlow

DineFlow is a single-restaurant management and digital dining foundation. Stage 1 establishes the monorepo, MongoDB data architecture, secure authentication, role authorization, and protected internal restaurant administration. It intentionally does not implement a restaurant-owner analytics dashboard, delivery partner UI, or multi-restaurant super admin.

## What is included

- **Digital menu:** public menu browsing with category, search, and dietary filters; protected manager/admin menu and category management with ingredients, allergens, prices, and availability.
- **React + Vite frontend:** responsive landing, login, customer registration, email OTP verification, forgot/reset password, staff invitation acceptance, unauthorized, and 404 pages.
- **Portable frontend builds:** Rollup’s official WebAssembly distribution avoids native-binary policy and platform restrictions.
- **Express REST API:** structured request validation, JSON error responses, request logging, Helmet, credentialed CORS, cookie parsing, body-size limits, health endpoint, and rate-limited authentication routes.
- **Socket.IO foundation:** cookie-authenticated connections and user/role rooms; application events will be added with their dependent workflows in later stages.
- **MongoDB/Mongoose:** `User`, `Customer`, `Employee`, `Restaurant`, `DiningTable`, `TableSession`, `FoodCategory`, `FoodItem`, `Reservation`, and `AuditLog` models with timestamps, validation, references, and relevant indexes.
- **Authentication:** bcrypt password hashing; JWT in an HTTP-only, SameSite=Strict cookie; customer-only public registration; email OTP verification; password reset; logout; account status checks; and session invalidation after password changes.
- **Authorization:** distinct customer, manager, waiter, chef, cashier, and administrator roles. Staff accounts are created by an administrator, must accept an emailed invitation, and remain pending until an administrator approves them.
- **Internal administration:** protected staff directory/invitations/approval, restaurant profile and basic settings, and dining-table creation/status management. These screens use the real API, not sample dashboard responses.
- **UI foundations:** role-protected navigation, accessible form errors, loading indicators, responsive layouts, and success/error toast notifications.

## Requirements

- Node.js 20 or newer and npm.
- A MongoDB Atlas database or a reachable MongoDB instance.
- SMTP credentials for registration verification, staff invitations, and password reset emails. OTPs are not returned by the API.

## Install and configure

From the DineFlow project root, run:

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend\.env` and replace the `MONGODB_URI` placeholders with your Atlas **database user** credentials, cluster hostname, and database name. Percent-encode reserved characters in the database password. In Atlas, add your current client IP under Network Access. Also set a random `JWT_SECRET` of at least 32 characters, `CLIENT_ORIGIN`, and SMTP settings. Keep `.env` files private; they are ignored by Git. The Vite development server proxies `/api` requests to `http://localhost:5000`; set `VITE_API_URL` only when using a different API origin.

Set up the first internal administrator from PowerShell (the account is created only by this local operator command, never public registration):

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "Use-A-Unique-Long-Password-Here"
$env:ADMIN_NAME = "Restaurant Administrator"
npm run seed:admin
Remove-Item Env:\ADMIN_EMAIL, Env:\ADMIN_PASSWORD, Env:\ADMIN_NAME
```

Then start both development servers:

```powershell
npm run dev
```

The frontend is at `http://localhost:5173`, the API at `http://localhost:5000`, and its health endpoint is `http://localhost:5000/api/health`.

Run the frontend production build and backend tests:

```powershell
npm run build
npm test
```

For production, set `NODE_ENV=production`, use HTTPS, use a strong unique JWT secret, configure trusted SMTP and MongoDB Atlas credentials, and restrict `CLIENT_ORIGIN` to the deployed frontend origin. The session cookie is marked `Secure` in production.

## API outline

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public; creates a customer account pending email verification |
| `POST` | `/api/auth/verify-otp` | Public; verifies a customer email and starts a session |
| `POST` | `/api/auth/accept-invite` | Public; lets an invited staff member set a password |
| `POST` | `/api/auth/login` | Public; validates credentials and selected role |
| `POST` | `/api/auth/logout` | Public; clears the session cookie |
| `GET` | `/api/auth/me` | Authenticated |
| `POST` | `/api/auth/forgot-password`, `/api/auth/reset-password` | Public; OTP-based password reset |
| `GET` | `/api/menu`, `/api/menu/categories` | Public; available dishes and categories |
| `GET` | `/api/menu/manage` | Administrator or manager; full catalog including unavailable dishes |
| `POST`, `PATCH`, `DELETE` | `/api/menu`, `/api/menu/:id` | Administrator or manager; manage menu items |
| `POST`, `PATCH`, `DELETE` | `/api/menu/categories` | Administrator or manager; manage menu categories |
| `GET`, `PATCH` | `/api/users/me` | Authenticated; own profile only |
| `GET` | `/api/employees` | Administrator or manager |
| `POST`, `PATCH` | `/api/employees` | Administrator; create, approve, or suspend staff |
| `GET`, `PATCH` | `/api/restaurant` | Administrator or manager |
| `GET`, `POST`, `PATCH` | `/api/tables` | Administrator or manager |

Protected endpoints validate request data and check role permissions server-side. Unsafe HTTP methods carrying a browser `Origin` are restricted to `CLIENT_ORIGIN`. Duplicate unique values return `409`; validation failures return `400`; missing/expired authentication returns `401`; role failures return `403`. Health returns `503` until MongoDB is connected.

## Current boundaries and follow-up

The menu catalog is connected to its REST API. Secure QR table sessions, cart and order placement, POS, payment, kitchen, waiter-service, and reservation workflows remain to be implemented. Email-based flows require a working SMTP service. No real Atlas connection or SMTP delivery can be verified until project credentials are configured.

Automated checks cover password hashing, OTP behavior, model constraints and collection separation, role middleware, API health connectivity, and menu input/permission validation. Run them with `npm test`.
