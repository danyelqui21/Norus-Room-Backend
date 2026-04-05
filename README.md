# salas-backend — Norus Room API

NestJS monorepo containing 5 microservices. All public traffic goes through `salas-api-gateway`.

| Service | Port | Responsibility |
|---|---|---|
| auth-service | 3010 | Login, register, Google OAuth, JWT, password reset |
| catalog-service | 3011 | Products, bundles, categories, distributors, reviews, discounts |
| commerce-service | 3012 | Cart, wishlist, orders, PayPal checkout |
| notification-service | 3013 | Email sending + newsletter subscribers |
| location-service | 3014 | States and municipalities |

---

## Stack

| Layer | Tech |
|---|---|
| Framework | NestJS 11 |
| Database | PostgreSQL 16 (TypeORM, `synchronize: true` in dev) |
| Message bus | RabbitMQ (optional — services start without it) |
| Cache / Queue | Redis + BullMQ |
| Auth | JWT (access 15 m / refresh 30 d / admin 8 h) + Google OAuth2 |
| Password hashing | bcrypt cost 12 |
| Email | Nodemailer (SMTP) |
| Payments | PayPal REST SDK |

---

## Project structure

```
apps/
├── auth-service/src/
│   └── modules/
│       ├── auth/         # Login, register, Google OAuth, JWT, password reset
│       ├── users/        # Customer profile
│       └── employees/    # Staff management (admin only)
│
├── catalog-service/src/
│   └── modules/catalog/
│       ├── entities/     # Product, Bundle, Category, Distributor, Discount, Review
│       ├── services/     # ProductsService, BundlesService, DiscountsService, etc.
│       └── controllers/  # REST controllers
│
├── commerce-service/src/
│   └── modules/commerce/ # Cart, Wishlist, Orders, PayPal
│
├── notification-service/src/
│   └── modules/          # Email service + newsletter
│
└── location-service/src/
    └── modules/locations/ # States + municipalities

libs/
├── common/               # Guards, filters, decorators, CustomError
├── database/             # Shared TypeORM DatabaseModule
└── events/               # RabbitMQ event patterns + payloads
```

---

## Environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME` | PostgreSQL connection |
| `RABBITMQ_URL` | RabbitMQ URL — comment out to start without event bus |
| `JWT_ACCESS_SECRET` | 64-char random hex — customer access tokens (15 m) |
| `JWT_REFRESH_SECRET` | 64-char random hex — customer refresh tokens (30 d) |
| `JWT_ADMIN_SECRET` | 64-char random hex — employee tokens (8 h) |
| `GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET` | Google OAuth2 credentials |
| `GOOGLE_CALLBACK_URL` | OAuth redirect URI (must match Google Console) |
| `PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET` | PayPal REST API credentials |
| `PAYPAL_MODE` | `sandbox` or `live` |
| `MAIL_HOST / MAIL_PORT / MAIL_USER / MAIL_PASS` | SMTP credentials |
| `MAIL_FROM` | Sender address |
| `FRONTEND_URL` | Used in reset-password email links |

> `PORT` is **not** set in `.env`. Each service uses its own default port (3010–3014). Override per-service by passing `PORT=xxxx` before the command.

---

## Running locally

### Prerequisites

- Node 20+
- PostgreSQL 16 running (or `docker compose up -d postgres`)
- Redis running (or `docker compose up -d redis`)
- RabbitMQ (optional — or `docker compose up -d rabbitmq`)

### Install

```bash
npm install
```

### Start all 5 services (watch mode)

```bash
npm run start:all
```

This starts all services concurrently with color-coded output per service.

### Start individual services

```bash
npm run start:auth          # auth-service      → http://localhost:3010
npm run start:catalog       # catalog-service   → http://localhost:3011
npm run start:commerce      # commerce-service  → http://localhost:3012
npm run start:notification  # notification-service → http://localhost:3013
npm run start:location      # location-service  → http://localhost:3014
```

### Swagger docs (when running)

| Service | Swagger URL |
|---|---|
| auth | `http://localhost:3010/api/docs` |
| catalog | `http://localhost:3011/api/docs` |
| commerce | `http://localhost:3012/api/docs` |
| notification | `http://localhost:3013/api/docs` |
| location | `http://localhost:3014/api/docs` |

---

## Build for production

```bash
# Build all services
npm run build:all

# Build individual services
npm run build:auth
npm run build:catalog
npm run build:commerce
npm run build:notification
npm run build:location

# Run a compiled service
PORT=3010 node dist/apps/auth-service/main
PORT=3011 node dist/apps/catalog-service/main
# ... etc
```

Each service compiles to a single webpack bundle at `dist/apps/{service-name}/main.js`.

---

## Docker

Each service uses the shared `Dockerfile` with a `SERVICE` build arg:

```bash
# Build a specific service image
docker build --build-arg SERVICE=auth-service -t salas-auth .
docker build --build-arg SERVICE=catalog-service -t salas-catalog .

# Run
docker run -p 3010:3010 --env-file .env -e PORT=3010 salas-auth
```

Or use Docker Compose from the repo root:

```bash
cd ..
docker compose up --build -d
```

---

## Seed

Populates categories, distributors, states/municipalities, sample products, bundles, and two users.

```bash
npm run seed
```

Seeded credentials:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@norusroom.com.mx` | `Test123!` |
| Customer | `cliente@ejemplo.com` | `Test123!` |

> Change the admin password after first login.

---

## RabbitMQ event bus

Catalog and notification services connect to RabbitMQ only when `RABBITMQ_URL` is set. Without it, both services start normally and only HTTP endpoints are unavailable for async events.

To enable the event bus locally:

```bash
# Uncomment in .env:
RABBITMQ_URL=amqp://localhost:5672

# Start RabbitMQ
docker compose up -d rabbitmq
```

---

## JWT audiences

| Token | `aud` | Secret | Expiry |
|---|---|---|---|
| Customer access | `customer` | `JWT_ACCESS_SECRET` | 15 m |
| Customer refresh | `customer` | `JWT_REFRESH_SECRET` | 30 d |
| Admin | `admin` | `JWT_ADMIN_SECRET` | 8 h |

Customer and admin tokens are issued with different `aud` claims — the API gateway rejects cross-audience requests.
