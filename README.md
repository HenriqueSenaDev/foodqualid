# FoodQualid

## Requirements

* Node.js 20+
* pnpm
* Docker

## Workspace Structure

This project uses a **pnpm workspace** with two packages:

```text
apps/
├── server/   # Backend
└── mobile/   # Mobile application
```

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy the example environment files to create your local `.env` files:

```bash
cp .env.example .env
cp apps/mobile/.env.example apps/mobile/.env
```

The root `.env` holds the database URL and the JWT secrets used by the backend. The mobile `.env` holds `EXPO_PUBLIC_BASE_URL`, the backend address reachable from the device or emulator.

### 3. Start local services (Database & S3 Storage)

Start PostgreSQL 17 and MinIO (S3 object storage) with Docker Compose:

```bash
docker compose up -d
```

- **PostgreSQL**: Accessible at `localhost:5432`
- **MinIO S3 API**: Accessible at `http://localhost:9000`
- **MinIO Web Console**: Accessible at `http://localhost:9001` (user: `minioadmin`, password: `minioadmin`)

To stop the services:

```bash
docker compose down
```

### 4. Run the development environment

Refer to the useful commands below for each package.

## Useful Commands

### Database

```bash
pnpm db:generate  # generate typescript types after schema updates
pnpm db:migrate   # create new migration after schema updates
pnpm db:deploy    # apply pending migrations
pnpm db:reset     # reset the database
pnpm db:studio    # open Prisma Studio
pnpm db:seed      # populate the database with seed data
```

### Backend

```bash
# Within "./apps/server"
pnpm dev    # start development server
pnpm build  # build the backend
```

### Mobile

```bash
# Within "./apps/mobile"
pnpm dev  # start Expo development server
```
