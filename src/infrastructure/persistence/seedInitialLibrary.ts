import {
  createInitialSampleRecords,
  initialSampleVersion,
} from "../../models/library/initialSampleData";
import type { LibraryRecord } from "../../models/library/records";
import type { LibraryDB } from "./pouchLibraryRepository";

export const initialSampleMarkerId = "_local/initial-sample-data";
interface SeedMarker {
  version: number;
  state: "pending" | "complete" | "skipped";
}
const hasStatus = (error: unknown, status: number) =>
  !!error &&
  typeof error === "object" &&
  "status" in error &&
  error.status === status;

async function readMarker(database: PouchDB.Database<SeedMarker>) {
  try {
    return await database.get<SeedMarker>(initialSampleMarkerId);
  } catch (error) {
    if (!hasStatus(error, 404)) throw error;
  }
}

/** Local-only marker: seed once, preserve existing libraries, and resume interrupted writes. */
export async function seedInitialLibrary(database: LibraryDB): Promise<void> {
  // _local documents share the PouchDB handle but have a separate, non-library schema.
  const markers = database as unknown as PouchDB.Database<SeedMarker>;
  let marker = await readMarker(markers);
  if (!marker) {
    const { doc_count: count } = await database.info();
    const state = count > 0 ? "skipped" : "pending";
    try {
      await markers.put({
        _id: initialSampleMarkerId,
        version: initialSampleVersion,
        state,
      });
    } catch (error) {
      if (!hasStatus(error, 409)) throw error;
    }
    marker = await readMarker(markers);
  }
  if (marker?.state !== "pending") return;
  const records = createInitialSampleRecords();
  for (const type of ["entry", "example"] as const) {
    const group = records.filter((record) => record.type === type);
    const existing = await database.allDocs({
      keys: group.map((record) => record._id),
    });
    // Existing documents and tombstones win, even if another tab edited them while seeding.
    const missing = new Set(
      existing.rows
        .filter((row) => "error" in row && row.error === "not_found")
        .map((row) => row.key),
    );
    const inserts: LibraryRecord[] = group.filter((record) =>
      missing.has(record._id),
    );
    if (!inserts.length) continue;
    const results = await database.bulkDocs(inserts);
    for (const result of results)
      if ("error" in result && result.error && !hasStatus(result, 409))
        throw new Error(result.message || "Sample data could not be saved.");
  }
  // Re-read the marker so concurrent tabs can finish without overwriting each other's revision.
  marker = await readMarker(markers);
  if (marker?.state === "pending")
    try {
      await markers.put({ ...marker, state: "complete" });
    } catch (error) {
      if (!hasStatus(error, 409)) throw error;
    }
}
