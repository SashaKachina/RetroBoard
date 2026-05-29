import { SqliteRetroRepository } from "@/features/storage/sqlite-repository";
import type { RetroRepository } from "@/features/storage/types";

let repository: RetroRepository | null = null;

export function getRetroRepository() {
  repository ??= new SqliteRetroRepository();
  return repository;
}
