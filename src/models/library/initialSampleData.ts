import sample from "./data/initial-sample-data.json";
import {
  parseRecord,
  validateRelationships,
  type LibraryRecord,
} from "./records";

export const initialSampleVersion = sample.version;
const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const entryId = (term: string) =>
  `entry:sample-v${sample.version}-${slug(term)}`;
const senseId = (term: string, index = 0) =>
  `sense:sample-v${sample.version}-${slug(term)}${index ? `-${index}` : ""}`;

/** Fixed IDs and timestamps give every device the same initial documents. */
export function createInitialSampleRecords(): LibraryRecord[] {
  const base = {
    schemaVersion: 1,
    createdAt: sample.createdAt,
    updatedAt: sample.createdAt,
    trashed: false,
    aiGenerated: false,
    verified: false,
  };
  const entries = sample.entries.map((item) =>
    parseRecord({
      ...base,
      _id: entryId(item.term),
      type: "entry",
      kind: item.kind,
      term: item.term,
      tags: item.tags,
      notes: `Source: ${sample.source}`,
      senses: (
        item.meanings ?? [
          { pos: item.pos, persian: item.persian, usage: item.usage },
        ]
      ).map((meaning, index) => ({
        id: senseId(item.term, index),
        pos: meaning.pos,
        definition: "",
        persian: meaning.persian,
        usage: meaning.usage,
      })),
      forms: (item.forms ?? []).map((form, index) => ({
        ...form,
        id: `form:sample-v${sample.version}-${slug(item.term)}-${index}`,
      })),
      related: (item.related ?? []).map((term) => ({
        entryId: entryId(term),
        relation: "related",
      })),
      ipaUK: "ipaUK" in item ? item.ipaUK : "",
      ipaUS: "ipaUS" in item ? item.ipaUS : "",
      audioUK: "",
      audioUS: "",
    }),
  );
  const examples = sample.examples.map((item, index) =>
    parseRecord({
      ...base,
      _id: `example:sample-v${sample.version}-${String(index + 1).padStart(3, "0")}`,
      type: "example",
      text: item.text,
      translation: item.translation,
      source: sample.source,
      register: "",
      notes: "",
      tags: ["sample", "collocations"],
      links: item.terms.map((term) => {
        const entry = sample.entries.find((entry) => entry.term === term);
        const index =
          entry?.meanings?.findIndex((meaning) =>
            meaning.terms.some((term) => item.terms.includes(term)),
          ) ?? 0;
        return {
          entryId: entryId(term),
          senseId: senseId(term, Math.max(0, index)),
        };
      }),
    }),
  );
  const records = [...entries, ...examples];
  if (new Set(records.map((record) => record._id)).size !== records.length)
    throw new Error("Sample data contains duplicate IDs.");
  validateRelationships(records);
  return records;
}
