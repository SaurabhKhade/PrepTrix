import Dexie, { type Table } from "dexie";
import type { ProgressRecord, MetaRecord } from "./types";

class PreptrixDB extends Dexie {
  progress!: Table<ProgressRecord, string>;
  meta!: Table<MetaRecord, string>;

  constructor() {
    super("preptrix");
    this.version(1).stores({
      progress: "taskId, status, completedDate, updatedAt",
      meta: "key",
    });
  }
}

export const db = new PreptrixDB();