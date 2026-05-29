import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

let database: DatabaseSync | null = null;
const DEFAULT_MUSIC_STATE_JSON = '{"status":"stopped"}';

export function getDatabase() {
  if (database) {
    return database;
  }

  const dbPath =
    process.env.RETRO_BOARD_DB_PATH ??
    join(process.cwd(), "data", "retro-board.sqlite");

  mkdirSync(dirname(dbPath), { recursive: true });

  database = new DatabaseSync(dbPath, {
    timeout: 5000,
    enableForeignKeyConstraints: true,
  });

  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS boards (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL,
      settings_json TEXT NOT NULL,
      timer_json TEXT NOT NULL,
      music_json TEXT NOT NULL DEFAULT '${DEFAULT_MUSIC_STATE_JSON}',
      feedback_form_id TEXT,
      completed_at TEXT,
      exported INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL,
      column_name TEXT NOT NULL,
      text TEXT NOT NULL,
      author_name TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_cards_board ON cards(board_id, column_name, order_index);

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT NOT NULL,
      board_id TEXT NOT NULL,
      display_name TEXT,
      role TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (id, board_id),
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS feedback_forms (
      id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      is_anonymous INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      fields_json TEXT NOT NULL,
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS feedback_responses (
      id TEXT PRIMARY KEY,
      form_id TEXT NOT NULL,
      board_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      answers_json TEXT NOT NULL,
      rating INTEGER,
      FOREIGN KEY (form_id) REFERENCES feedback_forms(id) ON DELETE CASCADE,
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS export_results (
      id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL,
      format TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      duration_ms INTEGER,
      error_type TEXT,
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS music_tracks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      file_name TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  ensureBoardMusicColumn(database);

  return database;
}

export function closeDatabaseForTests() {
  database?.close();
  database = null;
}

function ensureBoardMusicColumn(db: DatabaseSync) {
  const columns = db.prepare("PRAGMA table_info(boards)").all() as Array<{
    name: string;
  }>;
  const hasMusicColumn = columns.some((column) => column.name === "music_json");

  if (!hasMusicColumn) {
    db.exec(
      `ALTER TABLE boards ADD COLUMN music_json TEXT NOT NULL DEFAULT '${DEFAULT_MUSIC_STATE_JSON}'`,
    );
  }
}
