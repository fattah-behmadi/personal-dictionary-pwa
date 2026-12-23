import {useState,useRef} from 'react';
import {Download,Upload,BarChart3,ArrowRight} from 'lucide-react';
import {exportLibrary,parseBackup,prepareImport} from '../../models/library/backup';
import {labelOf,kinds,type LibraryRecord,type Entry} from '../../models/library/records';

import {useServices} from '../servicesContext';
export type ReportsOptions={records:LibraryRecord[];onImport:(docs:LibraryRecord[])=>Promise<void>;onView:(id:string)=>void;filterLibrary:(filter:string)=>void;notify:(s:string)=>void;invalid:number};
export function useReportsController(options:ReportsOptions){
const {records,onImport,onView,filterLibrary,notify,invalid}=options;
const {assistant,repository,sync,preferences,files}=useServices();
const [preview,setPreview]=useState<LibraryRecord[]>();
const [error,setError]=useState('');
const [busy,setBusy]=useState(false);
const [incomplete,setIncomplete]=useState('unverified');
const file=useRef<HTMLInputElement>(null);
const active=records.filter(d=>!d.trashed);
const entries=active.filter((d):d is Entry=>d.type==='entry');
const missingExamples=(d:LibraryRecord)=>d.type==='entry'&&!active.some(x=>x.type==='example'&&x.links.some(l=>l.entryId===d._id));
const needs=active.filter(d=>incomplete==='unverified'?!d.verified:incomplete==='meaning'?d.type==='entry'&&(!d.senses.length||d.senses.some(s=>!s.persian.trim()&&!s.definition.trim())):incomplete==='examples'?missingExamples(d):d.type==='entry'&&!d.ipaUK&&!d.ipaUS&&!d.audioUK&&!d.audioUS);
function download(){try{const content=exportLibrary(records);files.downloadText(content,`lexicon-backup-${new Date().toISOString().slice(0,10)}.json`);notify('Backup downloaded. It includes trash and relationships, never credentials.');}catch(e){setError(e instanceof Error?e.message:'Export failed.');}}
async function importData(){if(!preview)return;setBusy(true);try{await onImport(prepareImport(preview,records));setPreview(undefined);notify('Backup restored locally. Existing records were preserved.');}catch(e){setError(`${e instanceof Error?e.message:'Import failed.'} Storage writes are not atomic; inspect the library before retrying.`);}finally{setBusy(false);}}
function grouped(values:string[]){return Object.entries(values.reduce<Record<string,number>>((acc,v)=>{acc[v]=(acc[v]||0)+1;return acc;},{})).sort((a,b)=>b[1]-a[1]);}
const months=grouped(active.map(d=>d.createdAt.slice(0,7))).sort((a,b)=>a[0].localeCompare(b[0]));
const onFileChange:React.ChangeEventHandler<HTMLInputElement>=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;setError('');try{if(f.size>50_000_000)throw new Error('Backup exceeds the 50 MB limit.');setPreview(parseBackup(await f.text()));}catch(e){setPreview(undefined);setError(e instanceof Error?e.message:'Invalid backup.');}};
return {records,onView,filterLibrary,invalid,preview,setPreview,error,busy,incomplete,setIncomplete,file,active,entries,needs,download,importData,grouped,months,onFileChange};
}
export type ReportsViewModel=ReturnType<typeof useReportsController>;
