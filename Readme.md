# Schema Visualizer

> *Because staring at raw SQL tables and trying to mentally map foreign keys is not a personality trait.*

Live at : https://schema-visual.netlify.app/

A full-stack web app that connects to your PostgreSQL (or SQL Server) database, draws you a beautiful ER diagram, lets you diff schemas across time, and even lets you modify your database structure — all from a clean UI. No more "wait, which table has the user_id again?"

---

## What It Does

- **Visualizes** your entire database schema as an interactive ER diagram
- **Tracks changes** over time with a snapshot system (like git, but for your database structure)
- **Diffs** any two snapshots so you know exactly what changed between deployments
- **Edits** your schema — create tables, add/drop columns, rename things, add foreign keys — directly from the UI
- **Exports** the diagram as a PNG or PDF so you can paste it into that Confluence doc nobody will read

---

## Architecture

```
schema-visualizer/
├── backend/                        # ASP.NET Core 8 Web API
│   └── SchemaVisualizer.API/
│       ├── Controllers/            # API endpoints
│       │   ├── ConnectionsController.cs   # manage saved DB connections
│       │   ├── SchemaController.cs        # extract schema + snapshots + diffs
│       │   ├── SnapshotController.cs      # CRUD for snapshots
│       │   └── CrudController.cs          # modify the actual DB schema
│       ├── Services/               # business logic
│       │   ├── PostgresSchemaExtractor.cs # reads PG schema via information_schema
│       │   ├── SqlServerSchemaExtractor.cs# reads SQL Server schema via sys tables
│       │   └── SchemaDiffService.cs       # compares two schema snapshots
│       ├── Models/                 # data models
│       ├── Data/                   # EF Core + SQLite (app's own storage)
│       └── Program.cs
│
└── frontend/                       # React + Vite
    └── src/
        ├── components/
        │   ├── DiagramCanvas.jsx   # React Flow ER diagram
        │   ├── CrudPanel.jsx       # schema editor UI
        │   ├── SnapshotList.jsx    # snapshot manager
        │   ├── DiffViewer.jsx      # before/after diff modal
        │   ├── ConnectionForm.jsx  # add new DB connection
        │   └── Sidebar.jsx         # connection list
        ├── pages/
        │   └── Visualizer.jsx      # main app view
        └── api/
            └── client.js           # all API calls in one place
```

### How it all fits together

```
Your Browser
     │
     ▼
React Frontend (Netlify / localhost:5173)
     │  REST API calls
     ▼
ASP.NET Core Backend (Railway / localhost:5182)
     │                         │
     ▼                         ▼
SQLite (stores your         Your actual Postgres /
connections & snapshots)    SQL Server database
                            (read for schema,
                            write for CRUD ops)
```

The backend stores nothing sensitive — it keeps connection strings in a local SQLite file and uses them on demand to talk to your real databases. Think of it as a very polished middleman.

---

## Running Locally

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download)
- [Node.js 18+](https://nodejs.org)
- A PostgreSQL or SQL Server database to connect to (local or cloud — [Neon](https://neon.tech) has a great free tier)

### Backend
```bash
cd backend/SchemaVisualizer.API
dotnet run
# Swagger UI at http://localhost:5182/swagger
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# App at http://localhost:5173
```

### Environment Variables

**frontend/.env.local**
```
VITE_API_URL=http://localhost:5182
```

---

## Deploying

| Layer | Platform | Free? |
|---|---|---|
| Frontend | [Netlify](https://netlify.com) | Yes |
| Backend | [Railway](https://railway.app) | Yes (starter plan) |
| Database (app storage) | SQLite — ships with the backend | Yes |

**Backend (Railway)**
- Root directory: `backend/SchemaVisualizer.API`
- Add env var: `ASPNETCORE_URLS=http://0.0.0.0:$PORT`

**Frontend (Netlify)**
- Base directory: `frontend`
- Build command: `npm run build`
- Publish directory: `frontend/dist`
- Add env var: `VITE_API_URL=https://your-railway-url.up.railway.app`

---

## Connecting a Database

The app accepts standard ADO.NET connection strings:

**PostgreSQL**
```
Host=localhost;Port=5432;Database=mydb;Username=postgres;Password=secret;SSL Mode=Disable
```

**Neon (cloud Postgres)**
```
Host=ep-xxx.aws.neon.tech;Database=neondb;Username=neondb_owner;Password=xxx;SSL Mode=Require;Trust Server Certificate=true
```

**SQL Server**
```
Server=localhost;Database=mydb;Trusted_Connection=True;
```

---

## Features Breakdown

### ER Diagram
Drag tables around, zoom in and out, use the minimap. Foreign key relationships show up as purple arrows. Primary keys are marked with PK, foreign keys with FK.

### Snapshots
Hit "Save Snapshot" anytime with a label like `v1.2 - added payments table`. It captures the full schema at that moment. Come back later and load any snapshot to see what the DB looked like then.

### Diff
Select two snapshots, click Diff. See exactly what tables/columns were added, removed, or modified between them. Great for validating migrations went as planned.

### Schema Editor
Switch to "Edit Schema" tab (banner turns orange — you've been warned). You can:
- Create tables with custom columns, types, PKs
- Rename or drop tables
- Add, rename, change type, set nullable, or drop columns
- Add foreign key constraints

Every operation auto-refreshes the diagram so you see the result immediately.

### Export
PNG and PDF export buttons live in the top-right corner of the diagram. Useful for docs, onboarding, or looking smart in meetings.

---

## A Few Honest Notes

- **No auth** — don't expose this to the public internet with production credentials in it
- **Connection strings are stored in plaintext** in the local SQLite file — keep the app running locally or add auth before deploying
- CRUD operations hit your **real database** — there's no sandbox or undo button. Snapshot before you experiment.
- Currently supports **PostgreSQL** and **SQL Server** only

---

## Tech Stack

| Layer | Tech |
|---|---|
| Backend | ASP.NET Core 8, EF Core, Npgsql, Microsoft.Data.SqlClient |
| App storage | SQLite (via EF Core) |
| Frontend | React 18, Vite |
| Diagram | React Flow (@xyflow/react) |
| Styling | Tailwind CSS v3 |
| HTTP client | Axios |
| PDF/PNG export | jsPDF, html-to-image |
| API docs | Swagger / Swashbuckle |

---

## Contributing

PRs welcome. If you find a bug, open an issue. If you want to add MySQL support, go for it — the `ISchemaExtractorService` interface is right there waiting for you.

---

*Built with too much of AI iterations and a genuine hatred of manually writing `\dt` every time.*
