import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../../i18n/index';
import { parseRecord,type Entry,type Example,type LibraryRecord } from '../../models/library/records';

export type EditorOptions={initial:LibraryRecord;records:LibraryRecord[];onSave:(d:LibraryRecord)=>Promise<void>;onCancel:()=>void};
export function useEditorController(options:EditorOptions){const {t}=useTranslation('editor');
const {initial,records,onSave,onCancel}=options;
const [doc,setDoc]=useState<LibraryRecord>(structuredClone(initial));
const [tags,setTags]=useState(initial.tags.join(', '));
const [error,setError]=useState('');
const [saving,setSaving]=useState(false);
const entries=records.filter((d):d is Entry=>d.type==='entry'&&!d.trashed&&d._id!==doc._id);
function patch(changes:Partial<Entry>|Partial<Example>){setDoc({...doc,...changes} as LibraryRecord);}
async function submit(e:React.FormEvent){e.preventDefault();setSaving(true);setError('');try{await onSave(parseRecord({...doc,tags:Array.from(new Set(tags.split(',').map(t=>t.trim()).filter(Boolean)))}));}catch(e){setError(e instanceof Error?e.message:t("couldNotSave"));}finally{setSaving(false);}}
const removedSenseUsed=(id:string)=>records.some(d=>d.type==='example'&&d.links.some(l=>l.entryId===doc._id&&l.senseId===id));

return {initial,records,onCancel,doc,tags,setTags,error,saving,entries,patch,submit,removedSenseUsed};
}
export type EditorViewModel=ReturnType<typeof useEditorController>;
