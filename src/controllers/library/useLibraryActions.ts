import { useEffect,useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../../i18n/index';
import { newRecord,type Entry,type Example,type LibraryRecord } from '../../models/library/records';
import { useServices } from '../servicesContext';
import { errorText } from '../shared/errors';
export function useLibraryActions({route,page,navigate,reload,markDirty,notify}:{route:string;page:string;navigate:(path:string)=>void;reload:()=>Promise<void>;markDirty:()=>void;notify:(message:string)=>void}){const {t}=useTranslation('common');
  const {repository}=useServices();const [editor,setEditor]=useState<LibraryRecord>();const [undo,setUndo]=useState<LibraryRecord>();const [deleteTarget,setDeleteTarget]=useState<LibraryRecord>();
  useEffect(()=>setEditor(undefined),[route]);
  async function save(d:LibraryRecord){markDirty();await repository.saveRecord(d);await reload();setEditor(undefined);navigate(`/entry/${encodeURIComponent(d._id)}`);notify(t("savedOnThisDevice"));}
  async function batch(docs:LibraryRecord[]){markDirty();try{await repository.saveBatch(docs);}finally{await reload();}}
  async function trash(d:LibraryRecord,restore=false){try{markDirty();const saved=await repository.saveRecord({...d,trashed:!restore});setUndo(restore?undefined:saved);setDeleteTarget(undefined);await reload();if(page==='entry'&&!restore)navigate('/library');notify(restore?t("recordRestoredWithItsRelationships"):t("movedToTrashLinkedRecordsArePreserved"));}catch(e){notify(errorText(e));}}
  function openEditor(d:LibraryRecord){setEditor(structuredClone(d));window.scrollTo(0,0);}
  function addExample(entry?:Entry,senseId?:string){const d=newRecord('example') as Example;if(entry)d.links=[{entryId:entry._id,...(senseId?{senseId}:{})}];openEditor(d);}
  return {editor,setEditor,undo,setUndo,deleteTarget,setDeleteTarget,save,batch,trash,addExample,openEditor};
}
