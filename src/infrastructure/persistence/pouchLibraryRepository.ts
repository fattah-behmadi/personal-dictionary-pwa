import type { LibraryRepository } from "../../models/library/LibraryRepository";
import PouchDB from "pouchdb-browser";
import {
  parseRecord,
  validateRelationships,
  type LibraryRecord,
} from "../../models/library/records";
import { seedInitialLibrary } from "./seedInitialLibrary";

export const db = new PouchDB<LibraryRecord>("personal-english-lexicon-v1", {
  adapter: "idb",
});
export type LibraryDB = typeof db;
export async function readLibrary(database: LibraryDB = db) {
  const result = await database.allDocs({ include_docs: true });
  const records: LibraryRecord[] = [];
  let invalid = 0;
  for (const row of result.rows)
    if (row.doc) {
      try {
        records.push(parseRecord(row.doc));
      } catch {
        invalid++;
      }
    }
  return { records, invalid };
}
export async function saveRecord(
  input: LibraryRecord,
  database: LibraryDB = db,
) {
  const doc = parseRecord({ ...input, updatedAt: new Date().toISOString() });
  const { records } = await readLibrary(database);
  validateRelationships([...records.filter((d) => d._id !== doc._id), doc]);
  const response = await database.put(doc);
  return { ...doc, _rev: response.rev };
}
export async function saveBatch(
  inputs: LibraryRecord[],
  database: LibraryDB = db,
) {
  const docs = inputs.map(parseRecord);
  const { records } = await readLibrary(database);
  if (new Set(docs.map((d) => d._id)).size !== docs.length)
    throw new Error("Duplicate IDs in batch.");
  validateRelationships([
    ...records.filter((d) => !docs.some((x) => x._id === d._id)),
    ...docs,
  ]);
  // Entries first: a partial storage failure cannot leave examples pointing at absent entries.
  for (const doc of [
    ...docs.filter((d) => d.type === "entry"),
    ...docs.filter((d) => d.type === "example"),
  ])
    await database.put(doc);
}
export async function getConflicts(database: LibraryDB = db) {
  const rows = await database.allDocs({ include_docs: true, conflicts: true });
  const result: { id: string; versions: LibraryRecord[] }[] = [];
  for (const row of rows.rows) {
    const doc = row.doc;
    if (doc?._conflicts?.length) {
      const versions = [
        parseRecord(doc),
        ...(await Promise.all(
          doc._conflicts.map(async (rev) =>
            parseRecord(await database.get(doc._id, { rev })),
          ),
        )),
      ];
      result.push({ id: doc._id, versions });
    }
  }
  return result;
}
export async function resolveConflict(
  id: string,
  chosen: LibraryRecord,
  expectedRevisions: string[],
  database: LibraryDB = db,
) {
  const current = await database.get(id, { conflicts: true });
  const revisions = [current._rev, ...(current._conflicts || [])];
  if ([...revisions].sort().join() !== [...expectedRevisions].sort().join())
    throw new Error("This conflict changed. Refresh and compare again.");
  const snapshots = await Promise.all(
    revisions.map((rev) => database.get(id, { rev })),
  );
  // Keep a device-only recovery snapshot before explicitly discarding any revision.
  await database.put({
    _id: `_local/resolution-${crypto.randomUUID()}`,
    versions: snapshots,
    resolvedAt: new Date().toISOString(),
  } as unknown as LibraryRecord);
  const result = await saveRecord(
    { ...chosen, _id: id, _rev: current._rev },
    database,
  );
  for (const rev of current._conflicts || []) await database.remove(id, rev);
  return result;
}

export function createPouchLibraryRepository(
  database: LibraryDB = db,
  { seedSamples = false }: { seedSamples?: boolean } = {},
): LibraryRepository {
  let initialization: Promise<void> | undefined;
  const initialize = () =>
    (initialization ??= seedInitialLibrary(database).catch((error) => {
      initialization = undefined;
      throw error;
    }));
  return {
    readLibrary: async () => {
      if (seedSamples) await initialize();
      return readLibrary(database);
    },
    saveRecord: (doc) => saveRecord(doc, database),
    saveBatch: (docs) => saveBatch(docs, database),
    getConflicts: () => getConflicts(database),
    resolveConflict: (id, chosen, revisions) =>
      resolveConflict(id, chosen, revisions, database),
    subscribe(onChange, onError) {
      const changes = database
        .changes({ since: "now", live: true })
        .on("change", onChange)
        .on("error", onError);
      return () => {
        changes.cancel();
      };
    },
  };
}
