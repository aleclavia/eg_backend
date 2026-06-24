# Echelon Garage — Backend (API)

REST API for **Echelon Garage**, a retro motorcycle marketplace. Built with
Node.js, Express, Sequelize and MySQL. JWT authentication, role-based access,
image uploads, email + PDF receipts, and dashboard/report endpoints.

The frontend lives in a separate repository: **eg_frontend**.

## Requirements

- Node.js 18+
- MySQL 8+ (running locally or reachable over the network)

## Setup

```bash
git clone https://github.com/aleclavia/eg_backend.git
cd eg_backend
npm install

# Configure environment
cp .env.example .env
# edit .env and set DB_*, JWT_SECRET, etc.

# Create the database (once)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS echelon_garage;"

# Seed a default admin (+ a sample motorcycle) — idempotent
npm run seed

# Start the server
npm start         # http://localhost:3000
```

`npm run dev` runs with nodemon for auto-reload.

## Environment variables (`.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_USER` | MySQL user | `root` |
| `DB_PASSWORD` | MySQL password | `password` |
| `DB_NAME` | Database name | `echelon_garage` |
| `DB_DIALECT` | Sequelize dialect | `mysql` |
| `JWT_SECRET` | Secret for signing JWTs | `your_jwt_secret_key_here` |
| `PORT` | API port | `3000` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@echelon.com` |
| `ADMIN_PASSWORD` | Seeded admin password | `admin123` |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASS` | SMTP for receipts (optional) | — |

Default admin login: **admin@echelon.com / admin123** (override via `.env`).

## CORS

The API enables CORS for all origins (`cors()`), so the separately-served
frontend can call it directly. Tighten this in production if needed.

## API overview

| Base | Purpose |
| --- | --- |
| `/api/users` | register, login, logout, profile, admin user management |
| `/api/items` | motorcycle CRUD, search, image upload |
| `/api/orders` | place / list / update / delete orders |
| `/api/dashboard` | stats, charts, inquiries, sales reports |
| `/uploads/*` | uploaded motorcycle images (static) |

## Project structure

```
config/       Sequelize DB connection
models/       User, Item, Order, Stock, Inquiry
controllers/  request handlers
routes/       Express routers
middleware/   auth (JWT + role checks)
uploads/      uploaded images (gitignored)
seed.js       creates default admin + sample item
index.js      app entry point
```
