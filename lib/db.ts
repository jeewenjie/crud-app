import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import { SEED_ASSETS } from "./seed";

export interface Asset {
  id: number;
  name: string;
  type: string;
  country: string;
  category: string;
  location: string;
  criticality: number;
  source_url: string;
  notes: string;
  tags: string;
  geojson: string | null;
  created_at: string;
  updated_at: string;
}

export type AssetInput = Omit<Asset, "id" | "created_at" | "updated_at">;

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "catalog.db");

let db: Database.Database | null = null;

function init(): Database.Database {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  const database = new Database(DB_PATH);
  database.pragma("journal_mode = WAL");

  database.exec(`
    CREATE TABLE IF NOT EXISTS assets (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT NOT NULL,
      type         TEXT NOT NULL,
      country      TEXT NOT NULL,
      category     TEXT NOT NULL,
      location     TEXT NOT NULL DEFAULT '',
      criticality  INTEGER NOT NULL DEFAULT 3,
      source_url   TEXT NOT NULL DEFAULT '',
      notes        TEXT NOT NULL DEFAULT '',
      tags         TEXT NOT NULL DEFAULT '',
      geojson      TEXT,
      created_at   TEXT NOT NULL,
      updated_at   TEXT NOT NULL
    );
  `);

  // Seed only when empty so restarts keep user edits.
  const count = (database.prepare("SELECT COUNT(*) AS n FROM assets").get() as { n: number }).n;
  if (count === 0) {
    const now = new Date().toISOString();
    const insert = database.prepare(`
      INSERT INTO assets (name, type, country, category, location, criticality, source_url, notes, tags, geojson, created_at, updated_at)
      VALUES (@name, @type, @country, @category, @location, @criticality, @source_url, @notes, @tags, @geojson, @created_at, @updated_at)
    `);
    const seedAll = database.transaction((rows: AssetInput[]) => {
      for (const row of rows) insert.run({ ...row, created_at: now, updated_at: now });
    });
    seedAll(SEED_ASSETS);
  }

  return database;
}

export function getDb(): Database.Database {
  if (!db) db = init();
  return db;
}

// --- Query helpers -------------------------------------------------------

export interface ListFilters {
  country?: string;
  type?: string;
  category?: string;
  q?: string;
  sort?: string;
}

const SORTABLE: Record<string, string> = {
  name: "name COLLATE NOCASE ASC",
  criticality: "criticality DESC",
  country: "country ASC, name COLLATE NOCASE ASC",
  type: "type ASC, name COLLATE NOCASE ASC",
  newest: "created_at DESC",
};

export function listAssets(filters: ListFilters): Asset[] {
  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  if (filters.country) { clauses.push("country = @country"); params.country = filters.country; }
  if (filters.type) { clauses.push("type = @type"); params.type = filters.type; }
  if (filters.category) { clauses.push("category = @category"); params.category = filters.category; }
  if (filters.q) {
    clauses.push("(name LIKE @q OR location LIKE @q OR tags LIKE @q OR notes LIKE @q)");
    params.q = `%${filters.q}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const orderBy = SORTABLE[filters.sort ?? "name"] ?? SORTABLE.name;

  return getDb()
    .prepare(`SELECT * FROM assets ${where} ORDER BY ${orderBy}`)
    .all(params) as Asset[];
}

export function getAsset(id: number): Asset | undefined {
  return getDb().prepare("SELECT * FROM assets WHERE id = ?").get(id) as Asset | undefined;
}

export function createAsset(input: AssetInput): Asset {
  const now = new Date().toISOString();
  const info = getDb()
    .prepare(`
      INSERT INTO assets (name, type, country, category, location, criticality, source_url, notes, tags, geojson, created_at, updated_at)
      VALUES (@name, @type, @country, @category, @location, @criticality, @source_url, @notes, @tags, @geojson, @created_at, @updated_at)
    `)
    .run({ ...input, created_at: now, updated_at: now });
  return getAsset(Number(info.lastInsertRowid))!;
}

export function updateAsset(id: number, input: AssetInput): Asset | undefined {
  const existing = getAsset(id);
  if (!existing) return undefined;
  const now = new Date().toISOString();
  getDb()
    .prepare(`
      UPDATE assets
      SET name=@name, type=@type, country=@country, category=@category,
          location=@location, criticality=@criticality, source_url=@source_url,
          notes=@notes, tags=@tags, geojson=@geojson, updated_at=@updated_at
      WHERE id=@id
    `)
    .run({ ...input, id, updated_at: now });
  return getAsset(id);
}

export function deleteAsset(id: number): boolean {
  const info = getDb().prepare("DELETE FROM assets WHERE id = ?").run(id);
  return info.changes > 0;
}
