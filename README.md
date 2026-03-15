# Allgrid

A minimalist digital archive for artifact curation. Upload images, arrange them on a draggable grid, and organize collections — all in a clean, distraction-free interface.

![React](https://img.shields.io/badge/React-19-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue) ![Express](https://img.shields.io/badge/Express-5-green) ![Prisma](https://img.shields.io/badge/Prisma-7-purple)

## Tech Stack

| Layer     | Technology                             |
| --------- | -------------------------------------- |
| Frontend  | React 19, TypeScript, Vite 8, Tailwind CSS v4 |
| Backend   | Node.js, Express 5, TypeScript        |
| Database  | PostgreSQL (Supabase)                  |
| ORM       | Prisma 7                               |
| Auth      | Firebase Authentication                |
| Drag & Drop | dnd-kit                              |
| State     | TanStack Query                         |

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+
- A [Supabase](https://supabase.com) project (free tier works)
- A [Firebase](https://console.firebase.google.com) project (free tier works)

### 1. Clone & install

```bash
git clone https://github.com/Electroworks-store/Allgrid.git
cd Allgrid
npm install
```

### 2. Configure environment variables

Copy the example env files and fill in your credentials:

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

**`frontend/.env`** — paste your Firebase web config values.

**`backend/.env`** — paste your Supabase connection string. Optionally add your Firebase service account JSON path.

See [SETUP.md](SETUP.md) for detailed instructions on getting these values.

### 3. Push the database schema

```bash
cd backend
npx prisma generate
npx prisma db push
```

### 4. Run the dev server

```bash
npm run dev
```

This starts both the frontend (http://localhost:5173) and backend (http://localhost:3001) concurrently.

## Project Structure

```
allgrid/
├── frontend/               # React + Vite app
│   ├── src/
│   │   ├── components/     # GridCanvas, Sidebar, ArtifactCard, etc.
│   │   ├── hooks/          # TanStack Query hooks
│   │   ├── lib/            # Firebase config, utilities
│   │   ├── pages/          # AuthPage, GridPage, SettingsPage
│   │   ├── services/       # API client
│   │   └── types/          # TypeScript interfaces
│   └── .env.example
├── backend/                # Express API
│   ├── src/
│   │   ├── lib/            # Prisma client, Firebase Admin
│   │   ├── middleware/      # Auth middleware
│   │   ├── routes/         # Artifact CRUD
│   │   └── shared/         # Zod schemas, shared types
│   ├── prisma/             # Schema & migrations
│   └── .env.example
├── SETUP.md                # Detailed setup guide
└── package.json            # Workspace root
```

## Scripts

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start frontend + backend concurrently |
| `npm run dev:frontend` | Start frontend only |
| `npm run dev:backend` | Start backend only |
| `npm run build` | Build frontend for production |
| `npm run typecheck` | Type-check backend |

## License

MIT
