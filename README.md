# SG / MY Infrastructure Catalog

A small CRUD web app cataloguing **publicly known** categories of critical
infrastructure in Singapore and Malaysia. Educational portfolio project.

## What it is (and isn't)

This is a public reference catalogue of well-known facilities (airports,
seaports, power, water, telecom, rail, publicly-acknowledged bases) at a
**general city/region level**.

It intentionally does **not** contain: named individuals, precise
coordinates, source-reliability/confidence grading, or any link-analysis /
graph export. It is not an intelligence or targeting tool.

## Stack

- Next.js 14 (App Router) + TypeScript
- SQLite (`better-sqlite3`) — server-side persistence in `data/catalog.db`
- Plain CSS, no external UI libraries

## Run

```bash
npm install
npm run dev
# open http://localhost:3000
```

The database file `data/catalog.db` is created and seeded automatically on
first run. It survives restarts; delete it to reseed from scratch.

## Features

- Create / read / update / delete assets
- Filter by country, type, class; full-text search; sort
- Criticality rating (1–5)
- Simplified JSON export at `/api/export`

## API

| Method | Path              | Purpose                          |
|--------|-------------------|----------------------------------|
| GET    | `/api/assets`     | list (filters: country/type/category/q/sort) |
| POST   | `/api/assets`     | create                           |
| GET    | `/api/assets/:id` | read one                         |
| PUT    | `/api/assets/:id` | update                           |
| DELETE | `/api/assets/:id` | delete                           |
| GET    | `/api/export`     | download simplified JSON         |
# crud-app
