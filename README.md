# AI-Powered P2P Tutoring Platform

An AI-driven peer-to-peer tutoring platform tailored for universities. Students can match with vetted peer tutors, book live sessions, and share syllabi or study materials through a unified experience powered by Next.js, Prisma, PostgreSQL, and MinIO.

---

## Contents
1. [Tech Stack](#tech-stack)
2. [Repository Layout](#repository-layout)
3. [Prerequisites](#prerequisites)
4. [Environment Configuration](#environment-configuration)
5. [Local Development Workflow](#local-development-workflow)
6. [Database & Prisma Tips](#database--prisma-tips)
7. [Object Storage (MinIO)](#object-storage-minio)
8. [Core Data Model](#core-data-model)
9. [Available NPM Scripts](#available-npm-scripts)
10. [Troubleshooting](#troubleshooting)

---

## Tech Stack

| Layer            | Details                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| Frontend         | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4         |
| Backend runtime  | Next.js server components & API routes                                  |
| Data layer       | Prisma ORM 6, PostgreSQL 15 (Docker)                                    |
| Object storage   | MinIO (S3-compatible) for syllabus & attachment uploads                 |
| Tooling          | ESLint 9, Docker Compose 3.8, npm scripts                               |

---

## Repository Layout

```
app/                  # App Router routes, layouts, API handlers, UI components
prisma/schema.prisma  # Source of truth for the relational data model
docker-compose.yml    # PostgreSQL + MinIO services for local development
docker-data/          # Persistent volumes for the Docker services (gitignored)
.env                  # Sample environment variables (duplicate into .env.local)
public/               # Static assets served by Next.js
```

---

## Prerequisites

- **Node.js 20+** (aligns with Next.js 16 requirements)  
  `node -v`
- **npm 10+** (ships with Node 20)  
  `npm -v`
- **Docker Desktop** (or Docker Engine) with **Docker Compose 2/3** support  
  `docker --version`, `docker compose version`
- **OpenSSL** (or similar) if you need to mint local certificates.

> Tip: On macOS/Windows, leave Docker Desktop running so Postgres/MinIO stay available.

---

## Environment Configuration

A template `.env` is committed with placeholder values. Duplicate it into `.env.local` (Next.js automatically loads it) and adjust credentials to match your machine:

```bash
cp .env .env.local
```

| Variable         | Description                                                    | Example                                                          |
| ---------------- | -------------------------------------------------------------- | ---------------------------------------------------------------- |
| `DATABASE_URL`   | Prisma/PostgreSQL connection string                           | `postgresql://your_db_user:your_db_password@localhost:5432/p2p_tutoring_mvp` |
| `OSS_ENDPOINT`   | MinIO/S3 endpoint                                              | `http://127.0.0.1:9000`                                          |
| `OSS_ACCESS_KEY` | MinIO root user                                               | `your_minio_access_key`                                          |
| `OSS_SECRET_KEY` | MinIO root password                                           | `your_minio_secret_key`                                          |
| `OSS_BUCKET_NAME`| Bucket for uploads (create it manually the first time)        | `syllabus-uploads`                                               |
| `OSS_USE_SSL`    | Whether to use HTTPS when calling MinIO                       | `false`                                                          |

Keep secrets out of version control; only `.env.local` should contain real credentials.

---

## Local Development Workflow

1. **Install JavaScript dependencies**
   ```bash
   npm install
   ```

2. **Boot local infrastructure**
   ```bash
   docker compose up -d   # or: docker-compose up -d
   ```
   - PostgreSQL is exposed on `localhost:5432` with credentials defined in `docker-compose.yml`.
   - MinIO API/Console run on `http://localhost:9000` / `http://localhost:9001`.

3. **Run database migrations**
   ```bash
   npx prisma migrate dev
   ```
   This command reads `prisma/schema.prisma`, updates the database schema, and regenerates the Prisma Client.

4. **Start the Next.js app**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`. The server reloads automatically as you edit files under `app/`.

5. **(Optional) Inspect data**
   ```bash
   npx prisma studio
   ```
   Prisma Studio opens a local GUI for CRUD operations on your Postgres data.

To stop services, run `docker compose down` (use `-v` to wipe volumes) and `Ctrl+C` the Next.js process.

---

## Database & Prisma Tips

- **Formatting & validation**
  ```bash
  npx prisma format
  npx prisma validate
  ```
- **Creating a new migration**
  ```bash
  npx prisma migrate dev --name add-session-feedback
  ```
- **Regenerating the client without migrating**
  ```bash
  npx prisma generate
  ```
- **Resetting the local database**
  ```bash
  docker compose down -v  # removes volumes
  docker compose up -d
  npx prisma migrate dev
  ```

---

## Object Storage (MinIO)

1. Launch the stack with `docker compose up -d`.
2. Open the console at [http://localhost:9001](http://localhost:9001) and log in using `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD`.
3. Create the bucket specified by `OSS_BUCKET_NAME` (default `syllabus-uploads`).
4. Use the API endpoint `OSS_ENDPOINT` for any S3 SDK integrations (MinIO is fully S3 compatible).

For production you would point these variables to a managed S3/OSS provider and rotate credentials via your secrets manager.

---

## Core Data Model

Defined in `prisma/schema.prisma` and represented through Prisma Client:

- **University**: Top-level tenant. Holds metadata about partner universities and is the parent of `User` and `Course` records.
- **User**: Represents both students and tutors. Each user belongs to a `University`, has a `role` (`STUDENT`, `TUTOR`, `ADMIN`), and participates in sessions either as `student` or `tutor`.
- **Course**: Courses offered within a university. Tutors declare which courses they can teach via the `TutorCourses` relation.
- **Session**: Booking entity capturing `startTime`, `endTime`, `status` (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), plus relational links to the student and tutor.

These models have been migrated to the local database via `npx prisma migrate dev`, so any teammate pulling the repo only needs to run the migrations to reproduce the schema.

---

## Available NPM Scripts

| Script          | Purpose                                  |
| --------------- | ---------------------------------------- |
| `npm run dev`   | Run the Next.js development server       |
| `npm run build` | Production build for deployment          |
| `npm run start` | Launch the production server             |
| `npm run lint`  | Execute ESLint with the Next.js config   |

---

## Troubleshooting

- **Ports already in use**: Stop other local Postgres/MinIO instances or change the `ports` mapping in `docker-compose.yml`.
- **`prisma migrate dev` fails**: Ensure Docker is running, the `db` container is healthy (`docker compose ps`), and `DATABASE_URL` matches the credentials in `docker-compose.yml`.
- **Cannot upload to MinIO**: Confirm the bucket exists and that the access/secret keys match your `.env.local`.
- **Node version mismatch**: Use `nvm`, `fnm`, or Volta to pin Node 20+ before running `npm install`.
- **Dirty Docker volumes**: `docker compose down -v` to reset Postgres/MinIO storage, then rerun migrations.

---

With Docker services running and the Next.js dev server started, you now have a fully functional local environment that mirrors production architecture. Happy building!
