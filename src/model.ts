import { z } from 'zod';

export const kinds = ['word', 'collocation', 'phrase', 'idiom', 'grammar'] as const;
const text = z.string().max(20000);
const required = text.trim().min(1);
const id = z.string().min(1).max(200);
const date = z.string().datetime();
const audio = z.union([z.literal(''), z.string().url().refine(v => /^https?:\/\//i.test(v), 'Use an HTTP(S) audio URL without credentials').refine(v => !new URL(v).username && !new URL(v).password, 'Audio URLs must not contain credentials')]);
export const senseSchema = z.object({ id, pos: required, definition: text, persian: text, usage: text }).refine(s => !!(s.definition.trim() || s.persian.trim()), 'Each sense needs an English definition or Persian meaning');
export const formSchema = z.object({ id, label: required, value: required });
export const relationshipSchema = z.object({ entryId: id, relation: z.enum(['related', 'derived', 'collocation', 'phrase', 'grammar']) });
const base = { _id: id, _rev: z.string().optional(), schemaVersion: z.literal(1), createdAt: date, updatedAt: date, trashed: z.boolean(), aiGenerated: z.boolean(), verified: z.boolean(), tags: z.array(required).max(100), notes: text };
export const entrySchema = z.object({ ...base, type: z.literal('entry'), kind: z.enum(kinds), term: required, senses: z.array(senseSchema).max(100), forms: z.array(formSchema).max(100), related: z.array(relationshipSchema).max(200), ipaUK: text, ipaUS: text, audioUK: audio, audioUS: audio }).refine(e => e._id.startsWith('entry:'), 'Invalid entry ID').refine(e => new Set(e.senses.map(s=>s.id)).size === e.senses.length && new Set(e.forms.map(f=>f.id)).size === e.forms.length, 'Sense and form IDs must be unique');
export const exampleSchema = z.object({ ...base, type: z.literal('example'), text: required, translation: text, register: text, source: text, links: z.array(z.object({entryId: id, senseId: id.optional()})).max(200) }).refine(e => e._id.startsWith('example:'), 'Invalid example ID').refine(e => new Set(e.links.map(l=>`${l.entryId}/${l.senseId || ''}`)).size === e.links.length, 'Duplicate example link');
export const recordSchema = z.union([entrySchema, exampleSchema]);
export type Entry = z.infer<typeof entrySchema>;
export type Example = z.infer<typeof exampleSchema>;
export type LibraryRecord = Entry | Example;
export type Sense = Entry['senses'][number];
export const newId = (prefix: string) => `${prefix}:${crypto.randomUUID()}`;
export const newSense = (): Sense => ({id:newId('sense'),pos:'verb',definition:'',persian:'',usage:''});
export function newRecord(type: 'entry' | 'example' = 'entry'): LibraryRecord {
  const common = {_id:newId(type),schemaVersion:1 as const,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),trashed:false,aiGenerated:false,verified:true,tags:[],notes:''};
  return type === 'entry' ? {...common,type,kind:'word',term:'',senses:[],forms:[],related:[],ipaUK:'',ipaUS:'',audioUK:'',audioUS:''} : {...common,type,text:'',translation:'',register:'neutral',source:'',links:[]};
}
export function validateRelationships(records: LibraryRecord[]) {
  const entries = new Map(records.filter((d): d is Entry => d.type === 'entry').map(d=>[d._id,d]));
  for (const doc of records) {
    if (doc.type === 'entry') {
      for (const rel of doc.related) if (!entries.has(rel.entryId) || rel.entryId === doc._id) throw new Error(`Invalid relationship in ${doc.term}`);
    } else for (const link of doc.links) {
      const e = entries.get(link.entryId);
      if (!e || (link.senseId && !e.senses.some(s=>s.id === link.senseId))) throw new Error(`Unresolved entry or sense in example: ${doc.text}`);
    }
  }
}
export function parseRecord(input: unknown) { return recordSchema.parse(input); }
export const labelOf = (doc: LibraryRecord) => doc.type === 'entry' ? doc.term : doc.text;

const suggestionSense = z.object({pos:required,definition:text,persian:text,usage:text}).refine(s=>!!(s.definition.trim()||s.persian.trim()),'A suggestion sense needs a meaning');
export const suggestionSchema = z.object({
  entries: z.array(z.object({kind:z.enum(kinds),term:required,notes:text,tags:z.array(required),senses:z.array(suggestionSense),forms:z.array(z.object({label:required,value:required})),ipaUK:text,ipaUS:text,
    examples:z.array(z.object({text:required,translation:text,register:text,source:text,senseIndex:z.number().int().min(0).nullable()}))
  }).refine(e=>e.examples.every(x=>x.senseIndex===null||x.senseIndex<e.senses.length),'Example references an invalid sense')).max(30),
  examples:z.array(z.object({text:required,translation:text,register:text,source:text,notes:text,tags:z.array(required)})).max(30),
}).strict();
export type Suggestions = z.infer<typeof suggestionSchema>;
export function parseSuggestions(raw: string): Suggestions { return suggestionSchema.parse(JSON.parse(raw.replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''))); }
export function materializeSuggestions(data: Suggestions): LibraryRecord[] {
  const records: LibraryRecord[] = [];
  for (const item of data.entries) {
    const e = newRecord() as Entry;
    const {examples,...fields} = item;
    Object.assign(e,fields,{senses:item.senses.map(s=>({...s,id:newId('sense')})),forms:item.forms.map(f=>({...f,id:newId('form')})),aiGenerated:true,verified:false});
    records.push(parseRecord(e));
    for (const example of examples) records.push(parseRecord({...newRecord('example'),...example,aiGenerated:true,verified:false,links:[{entryId:e._id,...(example.senseIndex===null?{}:{senseId:e.senses[example.senseIndex].id})}]}));
  }
  for (const item of data.examples) records.push(parseRecord({...newRecord('example'),...item,aiGenerated:true,verified:false}));
  validateRelationships(records);
  return records;
}
