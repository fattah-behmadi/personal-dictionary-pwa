import {z} from 'zod';
import {recordSchema,validateRelationships,newId,type LibraryRecord} from './records';
const backupSchema=z.object({format:z.literal('personal-english-lexicon'),version:z.literal(1),exportedAt:z.string().datetime(),records:z.array(recordSchema).max(100000)});
export function exportLibrary(records:LibraryRecord[]) {
  const clean=records.map(d=>{const parsed=recordSchema.parse(d);delete parsed._rev;return parsed;});
  validateRelationships(clean);
  return JSON.stringify({format:'personal-english-lexicon',version:1,exportedAt:new Date().toISOString(),records:clean},null,2);
}
export function parseBackup(raw:string):LibraryRecord[]{
  if(raw.length>50_000_000)throw new Error('Backup exceeds the 50 MB limit.');
  const data=backupSchema.parse(JSON.parse(raw));
  const records=data.records.map(d=>{delete d._rev;return d;});
  if(new Set(records.map(d=>d._id)).size!==records.length)throw new Error('Backup contains duplicate record IDs.');
  validateRelationships(records);return records;
}
// Copy the entire imported graph when IDs collide; no existing record is overwritten.
export function prepareImport(incoming:LibraryRecord[],existing:LibraryRecord[]):LibraryRecord[]{
  const ids=new Set(existing.map(d=>d._id));
  if(!incoming.some(d=>ids.has(d._id)))return incoming;
  const mapping=new Map(incoming.map(d=>[d._id,newId(d.type)]));
  const copied=incoming.map(doc=>{
    const d=structuredClone(doc);d._id=mapping.get(d._id)!;delete d._rev;
    if(d.type==='entry')d.related=d.related.map(r=>({...r,entryId:mapping.get(r.entryId)!}));
    else d.links=d.links.map(l=>({...l,entryId:mapping.get(l.entryId)!}));
    return d;
  });validateRelationships(copied);return copied;
}
