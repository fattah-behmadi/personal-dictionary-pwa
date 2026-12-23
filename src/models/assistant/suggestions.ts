import {z} from 'zod';
import {kinds,newId,newRecord,parseRecord,validateRelationships,type Entry,type LibraryRecord} from '../library/records';
const text=z.string().max(20000);const required=text.trim().min(1);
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
