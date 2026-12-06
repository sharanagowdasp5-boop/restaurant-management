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

Set the same Google client ID in `frontend\.env` as `VITE_GOOGLE_CLIENT_ID`. `VITE_API_URL` and `VITE_SOCKET_URL` can be left as shown for local development. The Vite development server proxies API and Socket.IO requests to `http://localhost:5000`.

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

The frontend runs at `http://localhost:5173` or `http://127.0.0.1:5173`, the API at `http://localhost:5000`, and the health endpoint at `http://localhost:5000/api/health`. Backend tests use provider and database-model mocks; they do not require live database, email, SMS, or Google credentials. A live health check requires MongoDB to be connected.

When opening the frontend from another device or a LAN address, add that exact origin (including scheme and port) to the comma-separated `CLIENT_ORIGIN` value. Avoid wildcard origins.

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

## Production notes and boundaries

Use HTTPS, a unique strong `JWT_SECRET`, restricted MongoDB network access, a trusted SMTP provider, and frontend origins that exactly match the comma-separated `CLIENT_ORIGIN` allowlist. Do not expose provider credentials to Vite variables except the public Google client ID.

Menu browsing and the foundational restaurant/admin workflows are connected to the existing API. QR table ordering, cart/checkout, payments, kitchen workflows, and tenant-specific owner workspaces are not included yet.
