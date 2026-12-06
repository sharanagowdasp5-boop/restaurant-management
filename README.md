# DineFlow

DineFlow is a single-restaurant management and digital dining foundation. MongoDB is the source of truth for authentication identities, roles, secure action tokens, sessions, and restaurant operations.

## Features

- **Authentication:** email or mobile number with password, Google OpenID Connect ID-token sign-in, secure time-limited password-reset links, logout, and rotating refresh sessions.
- **Registration and access:** customers can register and sign in immediately; restaurant administrator applications require administrator approval; staff and administrator accounts use secure invitation links. The server assigns and checks roles.
- **Authorization:** distinct customer, owner, staff, and administrator experiences with role-protected API routes.
- **Restaurant operations:** public menu browsing, protected menu and category management, staff directory/invitations, restaurant settings, dining-table management, and customer order history.
- **Frontend:** React, Vite, responsive sage/olive/cream styling, form validation, loading states, Google Sign-In, and success/error notifications.
- **API security:** Express validation, Helmet, credentialed CORS, HTTP-only SameSite cookies, hashed refresh and action tokens, login/action rate limits, and origin checks for unsafe browser requests.

This project currently models a **single restaurant**. Approved owners share the existing restaurant workspace; tenant-specific restaurant provisioning and multi-restaurant data isolation are not implemented.

## Requirements

- Node.js 20 or newer and npm.
- A MongoDB Atlas database or reachable MongoDB instance for all application data.
- SMTP credentials for password-reset and staff/administrator invitation links.
- A Google OAuth web client ID to enable Google Sign-In.

## Install and configure

From the project root:

```powershell
npm install
npm install --prefix backend
npm install --prefix frontend
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Configure `backend\.env`:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string for all application data |
| `JWT_SECRET` | Random secret of at least 32 characters |
| `CLIENT_ORIGIN` | Comma-separated exact frontend origins allowed by CORS and request-origin checks |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID; must match the frontend client ID |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE` | Email provider settings for password resets and invitations |
| `MAIL_FROM` | Verified sender address for outgoing action-link email |

Set the same Google client ID in `frontend\.env` as `VITE_GOOGLE_CLIENT_ID`. `VITE_API_BASE_URL` and `VITE_SOCKET_URL` can be left as shown for local development. The Vite development server proxies API and Socket.IO requests to `http://localhost:5000`.

Use your Atlas **database user** credentials in `MONGODB_URI`, percent-encode reserved characters in its password, and restrict Atlas Network Access to the required client IPs. Keep both `.env` files private; do not put real passwords, tokens, or provider credentials in source control or chat.

Authentication uses the same MongoDB database as restaurant operations. The API stores users, hashed time-limited action tokens, sessions, and refresh-token hashes in MongoDB collections; no separate database setup or SQL migration is required.

### Create the first administrator

The first administrator is provisioned by an operator command, never public registration. Configure the database and MongoDB variables, then run:

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "Use-A-Unique-Long-Password-Here"
$env:ADMIN_NAME = "Restaurant Administrator"
npm run seed:admin
Remove-Item Env:\ADMIN_EMAIL, Env:\ADMIN_PASSWORD, Env:\ADMIN_NAME
```

The seed command refuses to create another administrator if one already exists. Further administrators can only be invited from the protected administrator-access page.

## Run and validate

```powershell
npm run dev
npm run build
npm test
```

The frontend runs at `http://localhost:5173` or `http://127.0.0.1:5173`, the API at `http://localhost:5000`, and the health endpoint at `http://localhost:5000/api/health`. The frontend API proxy targets `127.0.0.1:5000`; the backend must finish connecting to MongoDB before it starts listening. Backend tests use provider and database-model mocks; they do not require live database or provider credentials. A live health check requires MongoDB to be connected.

In development, the API allows the local Vite/preview ports and localhost ports 3000, 5173–5175. For a LAN address or production deployment, add the exact frontend origin (including scheme and port) to `CLIENT_ORIGIN`; production startup requires this setting. Avoid wildcard origins. Vite uses port 5173 strictly so it cannot silently move to an origin that is not configured.

### Frontend preview and routes

The frontend `.env.example` defaults to API mode (`VITE_USE_MOCKS=false`). Copy it to `frontend\.env` to connect through the Vite proxy. To use the development-only mock preview instead, set `VITE_USE_MOCKS=true` and open `/demo`; mock sign-in does not call authentication endpoints or create backend records. Mock mode is only enabled during Vite development.

Public pages include `/`, `/about`, `/menu`, `/offers`, `/contact`, `/food/:itemId`, `/login`, `/register`, `/forgot-password`, `/verify-otp`, `/reset-password`, and `/staff-invite`. Customer pages are under `/customer` (menu, cart, checkout, tracking, order history, reservations, favorites, rewards, profile, support, and settings). Staff pages are under `/workspace`, with role-protected manager, waiter, kitchen, cashier, and administrator screens. `/unauthorized`, `/not-found`, and `/server-error` are the custom error pages.

The frontend API client uses `VITE_API_BASE_URL` (and still accepts `VITE_API_URL` for compatibility). API service modules are in `frontend/src/services`; mock repository and menu services are separate from the live API client. Checkout and payment views are previews only: they do not accept card details or report a successful payment.

To run and validate only the frontend, use `npm run dev --prefix frontend`, `npm run build --prefix frontend`, and `npm test --prefix frontend`.

### Deploy the API on Render

The root `render.yaml` configures the backend service with `backend` as its root directory, `npm ci` as the build command, `npm start` as the start command, and `/api/health` as its health check. Supply `MONGODB_URI` and the exact deployed frontend origin in `CLIENT_ORIGIN`; Render generates `JWT_SECRET`. The API refuses to start in production without a valid frontend origin rather than silently allowing only localhost. Do not add a separate MongoDB service if using the existing MongoDB deployment.

For an existing manually configured Render service, use those same root-directory, build, start, and health-check values in **Settings → Build & Deploy**. Set the required environment variables in Render's environment settings. The root URL `/` returns API status, while `/api/health` reports whether the MongoDB connection is available.

For a production frontend build, set `VITE_API_BASE_URL=https://restaurantbackendfinal.onrender.com/api` and `VITE_SOCKET_URL=https://restaurantbackendfinal.onrender.com` in the frontend host's environment settings (or `frontend/.env.production`). Set backend `CLIENT_ORIGIN` to the frontend's exact HTTPS origin in the deployed backend environment. For Render Static Sites, add a **Rewrite** rule from `/*` to `/index.html` so React Router routes work on direct visits and refreshes. Authentication cookies are `SameSite=Strict`; deploy the frontend and API on the same site so browsers send the secure cookies. If they must use different sites, a deliberate cookie/CSRF configuration change is required.

## Authentication API

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Public customer registration; creates an active customer |
| `POST` | `/api/auth/register-owner` | Public restaurant administrator application; activation requires administrator approval |
| `POST` | `/api/auth/accept-invite` | Public staff/administrator invitation acceptance using a secure link token |
| `POST` | `/api/auth/login` | Public email-or-mobile and password login |
| `POST` | `/api/auth/google` | Public Google ID-token sign-in |
| `POST` | `/api/auth/google/link` | Authenticated account linking; Google email must match |
| `POST` | `/api/auth/forgot-password` | Public request for a time-limited password-reset link |
| `POST` | `/api/auth/reset-password` | Public password reset using the link token |
| `POST` | `/api/auth/refresh`, `/api/auth/logout` | Refresh or revoke the current session |
| `GET` | `/api/auth/me` | Authenticated |
| `GET` | `/api/auth/owner-applications` | Administrator lists owner applications |
| `PATCH` | `/api/auth/owner-applications/:userId/approve`, `/api/auth/owner-applications/:userId/reject` | Administrator reviews applications |
| `POST` | `/api/auth/admin-accounts` | Administrator-only invitations |

Unsafe browser requests must use the configured `CLIENT_ORIGIN`. Refresh and action tokens are stored hashed in MongoDB; refresh tokens rotate on use. Session cookies are HTTP-only and SameSite Strict. Password resets revoke the user's active sessions.

## Other API and Postman

Public menu endpoints are available at `/api/menu` and `/api/menu/categories`. Protected menu, restaurant, table, employee, user, and order APIs enforce role authorization on the server. Import `postman/DineFlow_Authentication.postman_collection.json` or `postman/DineFlow_Customer_Registration.openapi.yaml` to exercise authentication; password reset and invitation links require configured SMTP, and Google sign-in requires the OAuth client.

### QR table ordering and service

Managers can create tables with unique QR identities and assign active waiters. From **Workspace → Tables**, staff opens or rotates a table session; the workspace displays a session-specific QR that expires after six hours by default (staff may choose 15 minutes to 12 hours through the API). Rotation invalidates the previously issued code. Settlement closes the session and moves the table to **Cleaning**; only an explicit cleaning confirmation returns it to **Available**.

The session token is a high-entropy bearer credential stored only as a SHA-256 hash in MongoDB. The customer page reads it from the QR URL fragment, removes it from browser history, and sends it in the `X-Table-Session` header. The API checks the active, unexpired session for menu access, order placement, order tracking, and one-tap table requests. Order prices, variants, add-ons, tax, and discounts are validated or calculated server-side. `POST /api/dining/orders` requires an `Idempotency-Key`; an order ID and order number are created server-side. Customers cannot use the authenticated staff order endpoint to bypass the table-session flow.

Waiters can approve/reject orders, track table requests, and progress service; unanswered requests are escalated when the request queue is refreshed after two minutes. Approved orders are distributed to kitchen stations based on each menu item’s station. Kitchen staff progress each item through acceptance, preparation, and ready; the combined order is ready when every item is ready. Managers and cashiers can apply discounts and settle table bills.

An active rotating QR is still a bearer credential: anyone who obtains a live image of it can use it until rotation, expiry, or settlement. QR scanning alone cannot prove physical presence. For stronger venue-presence enforcement, deploy an additional control such as restaurant Wi-Fi validation, NFC, or staff-assisted customer approval.

## Production notes and boundaries

Use HTTPS, a unique strong `JWT_SECRET`, restricted MongoDB network access, a trusted SMTP provider, and frontend origins that exactly match the comma-separated `CLIENT_ORIGIN` allowlist. Do not expose provider credentials to Vite variables except the public Google client ID.

The current scope does not include payment-provider processing, reservations/waitlists, table combinations, or binary image storage/upload; menu item images use HTTPS URLs. This project remains a single-restaurant workspace, not a tenant-isolated multi-restaurant service.
