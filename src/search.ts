import MiniSearch from 'minisearch';
import { labelOf, type LibraryRecord, type Entry } from './model';

export const tokenize = (s: string) => s.normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
export function containsWords(text: string, query: string) {
  const words = tokenize(text), needle = tokenize(query);
  return needle.length > 0 && words.some((_,i)=>needle.every((w,j)=>words[i+j]===w));
}
const normalize = (s:string) => tokenize(s).join(' ');
export type SearchResult = {doc:LibraryRecord;rank:number;reason:string;terms:string[]};
export class LibrarySearch {
  private docs: LibraryRecord[];
  private index: MiniSearch;
  constructor(records:LibraryRecord[]) {
    this.docs=records.filter(d=>!d.trashed);
    this.index=new MiniSearch({idField:'id',fields:['content'],tokenize,searchOptions:{combineWith:'AND',prefix:false,fuzzy:false}});
    this.index.addAll(this.docs.map(d=>({id:d._id,content:d.type==='entry'?[d.term,d.notes,...d.tags,...d.forms.map(f=>f.value),...d.senses.flatMap(s=>[s.pos,s.definition,s.persian,s.usage]),d.ipaUK,d.ipaUS].join(' '):[d.text,d.translation,d.notes,d.source,d.register,...d.tags].join(' ')})));
  }
  search(query:string,filter='all'):SearchResult[] {
    const q=normalize(query);
    if (!q) return this.docs.filter(d=>filter==='all'||(d.type==='entry'?d.kind: 'example')===filter).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(doc=>({doc,rank:4,reason:'Saved locally',terms:[]}));
    const exact=this.docs.filter((d):d is Entry=>d.type==='entry'&&(normalize(d.term)===q||d.forms.some(f=>normalize(f.value)===q)));
    const exactIds=new Set(exact.map(d=>d._id));
    const terms=Array.from(new Set([query,...exact.flatMap(e=>[e.term,...e.forms.map(f=>f.value)])]));
    const hits=new Set(this.index.search(query).map(h=>h.id));
    const relatedIds=new Set(exact.flatMap(e=>e.related.map(r=>r.entryId)));
    const result:SearchResult[]=[];
    for(const doc of this.docs){
      if(filter!=='all'&&(doc.type==='entry'?doc.kind:'example')!==filter)continue;
      if(exactIds.has(doc._id))result.push({doc,rank:1,reason:'Exact headword or saved form',terms});
      else if(doc.type==='example'&&doc.links.some(l=>exactIds.has(l.entryId)))result.push({doc,rank:2,reason:'Example linked to the matched entry or sense',terms});
      else if(doc.type==='example'&&terms.some(t=>containsWords(doc.text,t)||containsWords(doc.translation,t)))result.push({doc,rank:3,reason:`Sentence contains “${terms.find(t=>containsWords(doc.text,t)||containsWords(doc.translation,t))}”`,terms});
      else if(hits.has(doc._id)||relatedIds.has(doc._id)||(doc.type==='entry'&&(doc.related.some(r=>exactIds.has(r.entryId))||terms.some(t=>containsWords(doc.term,t)))))result.push({doc,rank:4,reason:'Related entry, meaning, or other library content',terms});
    }
    return result.sort((a,b)=>a.rank-b.rank||labelOf(a.doc).localeCompare(labelOf(b.doc)));
  }
}
