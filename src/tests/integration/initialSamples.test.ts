import { afterEach, describe, expect, it, vi } from "vitest";
import PouchDB from "pouchdb-browser";
import { createInitialSampleRecords } from "../../models/library/initialSampleData";
import {
  newRecord,
  validateRelationships,
  type Entry,
  type Example,
  type LibraryRecord,
} from "../../models/library/records";
import { LibrarySearch } from "../../models/library/LibrarySearch";
import { exportLibrary, parseBackup } from "../../models/library/backup";
import {
  createPouchLibraryRepository,
  readLibrary,
  saveRecord,
} from "../../infrastructure/persistence/pouchLibraryRepository";
import {
  initialSampleMarkerId,
  seedInitialLibrary,
} from "../../infrastructure/persistence/seedInitialLibrary";

const databases: PouchDB.Database<LibraryRecord>[] = [];
function database() {
  const db = new PouchDB<LibraryRecord>(`samples-${crypto.randomUUID()}`, {
    adapter: "idb",
  });
  databases.push(db);
  return db;
}
afterEach(async () => {
  vi.restoreAllMocks();
  for (const db of databases.splice(0)) await db.destroy();
});

describe("initial lesson sample data", () => {
  it("extracts valid bilingual vocabulary, linked examples, corrections, variants, and lead forms", () => {
    const records = createInitialSampleRecords();
    const entries = records.filter(
      (record): record is Entry => record.type === "entry",
    );
    const examples = records.filter(
      (record): record is Example => record.type === "example",
    );
    expect(entries).toHaveLength(65);
    expect(examples).toHaveLength(37);
    expect(() => validateRelationships(records)).not.toThrow();
    expect(
      records.every(
        (record) => !record.verified && record.tags.includes("sample"),
      ),
    ).toBe(true);
    expect(
      entries.every((entry) =>
        entry.senses.some((sense) => sense.persian.trim()),
      ),
    ).toBe(true);
    expect(
      examples.every(
        (example) => example.links.length > 0 && example.source === "data.txt",
      ),
    ).toBe(true);
    expect(
      examples.find((example) =>
        example.text.startsWith("In the morning I did some work"),
      )?.links,
    ).toHaveLength(8);
    expect(
      entries.find((entry) => entry.term === "do some work")?.senses[0].usage,
    ).toContain("made some work");
    expect(entries.some((entry) => entry.term === "made some work")).toBe(
      false,
    );
    const lead = entries.find((entry) => entry.term === "lead")!;
    expect(lead.forms.map((form) => form.value)).toEqual(["led", "led"]);
    expect(lead.related).toHaveLength(6);
    expect(lead.ipaUK).toBe("/liːd/");
    const run = entries.find((entry) => entry.term === "run")!;
    expect(run.senses).toHaveLength(4);
    const business = examples.find(
      (example) => example.text === "They run a small business together.",
    )!;
    expect(business.links).toContainEqual({
      entryId: run._id,
      senseId: run.senses[1].id,
    });
    expect(
      entries.find((entry) => entry.term === "lead someone by the nose")?.kind,
    ).toBe("idiom");
    expect(parseBackup(exportLibrary(records))).toHaveLength(records.length);
  });
  it("generates identical records for every device and supports English, Farsi and saved-form search", () => {
    const records = createInitialSampleRecords();
    expect(createInitialSampleRecords()).toEqual(records);
    const search = new LibrarySearch(records);
    expect((search.search("make a decision")[0].doc as Entry).term).toBe(
      "make a decision",
    );
    expect(
      search
        .search("make a decision")
        .some((result) => result.rank === 2 && result.doc.type === "example"),
    ).toBe(true);
    expect(search.search("تصمیم").length).toBeGreaterThan(0);
    expect((search.search("led")[0].doc as Entry).term).toBe("lead");
  });
  it("seeds an empty app repository once and preserves edits and trashed samples on reopening", async () => {
    const db = database();
    const repository = createPouchLibraryRepository(db, { seedSamples: true });
    const first = await repository.readLibrary();
    expect(first.invalid).toBe(0);
    expect(first.records).toHaveLength(102);
    const edited = await repository.saveRecord({
      ...first.records[0],
      notes: "My own notes",
      trashed: true,
    });
    await seedInitialLibrary(db);
    const reopened = await createPouchLibraryRepository(db, {
      seedSamples: true,
    }).readLibrary();
    expect(reopened.records).toHaveLength(102);
    expect(
      reopened.records.find((record) => record._id === edited._id),
    ).toMatchObject({ notes: "My own notes", trashed: true });
    expect(
      ((await db.get(initialSampleMarkerId)) as unknown as { state: string })
        .state,
    ).toBe("complete");
  });
  it("does not seed a nonempty library, including one containing only trash", async () => {
    const db = database();
    const existing = await saveRecord(
      { ...newRecord(), term: "My word", trashed: true } as Entry,
      db,
    );
    await seedInitialLibrary(db);
    expect((await readLibrary(db)).records).toEqual([existing]);
    expect(
      ((await db.get(initialSampleMarkerId)) as unknown as { state: string })
        .state,
    ).toBe("skipped");
  });
  it("protects invalid existing documents instead of treating them as an empty library", async () => {
    const db = database();
    await db.put({
      _id: "unrecognized-data",
      type: "unknown",
    } as unknown as LibraryRecord);
    await seedInitialLibrary(db);
    const snapshot = await readLibrary(db);
    expect(snapshot.records).toHaveLength(0);
    expect(snapshot.invalid).toBe(1);
    expect((await db.info()).doc_count).toBe(1);
  });
  it("handles simultaneous initializations without duplicate records or broken links", async () => {
    const db = database();
    await Promise.all([seedInitialLibrary(db), seedInitialLibrary(db)]);
    const snapshot = await readLibrary(db);
    expect(snapshot.records).toHaveLength(102);
    expect(() => validateRelationships(snapshot.records)).not.toThrow();
    const rows = await db.allDocs({ conflicts: true, include_docs: true });
    expect(rows.rows.every((row) => !row.doc?._conflicts?.length)).toBe(true);
  });
  it("resumes interrupted writes and preserves edits made before retrying", async () => {
    const db = database(),
      bulk = db.bulkDocs.bind(db);
    let failed = false;
    const failure = vi
      .spyOn(db, "bulkDocs")
      .mockImplementation((...args: Parameters<typeof db.bulkDocs>) => {
        const docs = args[0];
        if (!failed && docs.some((doc) => doc.type === "example")) {
          failed = true;
          return Promise.reject(new Error("Storage temporarily unavailable"));
        }
        return bulk(...args);
      });
    const repository = createPouchLibraryRepository(db, { seedSamples: true });
    await expect(repository.readLibrary()).rejects.toThrow(
      "Storage temporarily unavailable",
    );
    failure.mockRestore();
    const partial = await readLibrary(db);
    expect(partial.records).toHaveLength(65);
    await saveRecord({ ...partial.records[0], notes: "Keep my edit" }, db);
    const complete = await repository.readLibrary();
    expect(complete.records).toHaveLength(102);
    expect(
      complete.records.find((record) => record._id === partial.records[0]._id)
        ?.notes,
    ).toBe("Keep my edit");
    expect(() => validateRelationships(complete.records)).not.toThrow();
  });
  it("does not repopulate samples if records are subsequently permanently removed", async () => {
    const db = database();
    await seedInitialLibrary(db);
    const snapshot = await readLibrary(db);
    await db.bulkDocs(
      snapshot.records.map((record) => ({ ...record, _deleted: true })),
    );
    await seedInitialLibrary(db);
    expect((await readLibrary(db)).records).toHaveLength(0);
  });
  it("merges samples from two independently initialized devices without duplicates or conflicts", async () => {
    const left = database(),
      right = database();
    await Promise.all([seedInitialLibrary(left), seedInitialLibrary(right)]);
    await left.sync(right);
    for (const db of [left, right]) {
      const snapshot = await readLibrary(db);
      expect(snapshot.records).toHaveLength(102);
      const rows = await db.allDocs({ conflicts: true, include_docs: true });
      expect(rows.rows.every((row) => !row.doc?._conflicts?.length)).toBe(true);
    }
  });
});
