import { neon } from "@neondatabase/serverless";
import {
  DEFAULT_MENUS,
  LunchHistoryItem,
  MenuCategory,
  MenuItem,
} from "./defaultMenus";

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;

export type StorageMode = "postgres" | "memory";

// In-memory fallback when DATABASE_URL / POSTGRES_URL is not configured yet
let memoryMenus: MenuItem[] = DEFAULT_MENUS.map((m, idx) => ({
  ...m,
  id: idx + 1,
  created_at: new Date().toISOString(),
}));
let memoryHistory: LunchHistoryItem[] = [];
let nextMenuId = memoryMenus.length + 1;
let nextHistoryId = 1;

let initialized = false;

export function getStorageMode(): StorageMode {
  return DATABASE_URL ? "postgres" : "memory";
}

function getSql() {
  if (!DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  return neon(DATABASE_URL);
}

async function ensureSchema() {
  if (!DATABASE_URL || initialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS menus (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT '',
      emoji TEXT NOT NULL DEFAULT '🍽️',
      tags TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE menus ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT ''
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS lunch_history (
      id SERIAL PRIMARY KEY,
      menu_name TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT '',
      emoji TEXT NOT NULL DEFAULT '🍽️',
      picked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE lunch_history ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT ''
  `;

  const countRows = await sql`SELECT COUNT(*)::int AS count FROM menus`;
  const count = Number(countRows[0]?.count ?? 0);
  if (count === 0) {
    for (const item of DEFAULT_MENUS) {
      await sql`
        INSERT INTO menus (name, category, brand, emoji, tags)
        VALUES (${item.name}, ${item.category}, ${item.brand}, ${item.emoji}, ${item.tags})
      `;
    }
  }

  initialized = true;
}

export async function listMenus(): Promise<{
  menus: MenuItem[];
  storage: StorageMode;
}> {
  if (!DATABASE_URL) {
    return { menus: [...memoryMenus], storage: "memory" };
  }
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, category, brand, emoji, tags, created_at
    FROM menus
    ORDER BY id ASC
  `;
  return {
    menus: rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      category: String(r.category) as MenuCategory,
      brand: String(r.brand ?? ""),
      emoji: String(r.emoji || "🍽️"),
      tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
      created_at: r.created_at
        ? new Date(String(r.created_at)).toISOString()
        : undefined,
    })),
    storage: "postgres",
  };
}

export async function addMenu(input: {
  name: string;
  category: MenuCategory;
  brand: string;
  emoji: string;
  tags: string[];
}): Promise<{ menu: MenuItem; storage: StorageMode }> {
  if (!DATABASE_URL) {
    const created: MenuItem = {
      id: nextMenuId++,
      name: input.name,
      category: input.category,
      brand: input.brand,
      emoji: input.emoji || "🍽️",
      tags: input.tags,
      created_at: new Date().toISOString(),
    };
    memoryMenus.push(created);
    return { menu: created, storage: "memory" };
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO menus (name, category, brand, emoji, tags)
    VALUES (${input.name}, ${input.category}, ${input.brand}, ${input.emoji || "🍽️"}, ${input.tags})
    RETURNING id, name, category, brand, emoji, tags, created_at
  `;
  const r = rows[0];
  return {
    menu: {
      id: Number(r.id),
      name: String(r.name),
      category: String(r.category) as MenuCategory,
      brand: String(r.brand ?? ""),
      emoji: String(r.emoji || "🍽️"),
      tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
      created_at: r.created_at
        ? new Date(String(r.created_at)).toISOString()
        : undefined,
    },
    storage: "postgres",
  };
}

export async function deleteMenu(id: number): Promise<{ storage: StorageMode }> {
  if (!DATABASE_URL) {
    memoryMenus = memoryMenus.filter((m) => m.id !== id);
    return { storage: "memory" };
  }
  await ensureSchema();
  const sql = getSql();
  await sql`DELETE FROM menus WHERE id = ${id}`;
  return { storage: "postgres" };
}

export async function listHistory(limit = 15): Promise<{
  history: LunchHistoryItem[];
  storage: StorageMode;
}> {
  if (!DATABASE_URL) {
    return {
      history: memoryHistory.slice(0, limit),
      storage: "memory",
    };
  }
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, menu_name, category, brand, emoji, picked_at
    FROM lunch_history
    ORDER BY picked_at DESC
    LIMIT ${limit}
  `;
  return {
    history: rows.map((r) => ({
      id: Number(r.id),
      menu_name: String(r.menu_name),
      category: String(r.category),
      brand: String(r.brand ?? ""),
      emoji: String(r.emoji || "🍽️"),
      picked_at: new Date(String(r.picked_at)).toISOString(),
    })),
    storage: "postgres",
  };
}

export async function addHistory(input: {
  menu_name: string;
  category: string;
  brand: string;
  emoji: string;
}): Promise<{ item: LunchHistoryItem; storage: StorageMode }> {
  if (!DATABASE_URL) {
    const item: LunchHistoryItem = {
      id: nextHistoryId++,
      menu_name: input.menu_name,
      category: input.category,
      brand: input.brand,
      emoji: input.emoji || "🍽️",
      picked_at: new Date().toISOString(),
    };
    memoryHistory.unshift(item);
    return { item, storage: "memory" };
  }
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO lunch_history (menu_name, category, brand, emoji)
    VALUES (${input.menu_name}, ${input.category}, ${input.brand}, ${input.emoji || "🍽️"})
    RETURNING id, menu_name, category, brand, emoji, picked_at
  `;
  const r = rows[0];
  return {
    item: {
      id: Number(r.id),
      menu_name: String(r.menu_name),
      category: String(r.category),
      brand: String(r.brand ?? ""),
      emoji: String(r.emoji || "🍽️"),
      picked_at: new Date(String(r.picked_at)).toISOString(),
    },
    storage: "postgres",
  };
}
