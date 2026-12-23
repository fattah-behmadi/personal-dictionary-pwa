import {useCallback,useState} from 'react';
import {newRecord,type Entry} from '../../models/library/records';
import {useLibraryData} from '../library/useLibraryData';
import {useLibrarySearch} from '../library/useLibrarySearch';
import {useLibraryActions} from '../library/useLibraryActions';
import {useSyncController} from '../sync/useSyncController';
import {useNavigationController} from './useNavigationController';
import {useDeviceController} from '../device/useDeviceController';
import {usePwaController} from '../device/usePwaController';
const titles:Record<string,string>={library:'Library & search',assistant:'Mistral AI assistant',reports:'Reports & backup',settings:'Sync & settings',trash:'Recover your records',entry:'Entry detail'};
export function useAppController(){
  const [notice,setNotice]=useState('');const notify=useCallback((message:string)=>setNotice(message),[]);const [contextId,setContextId]=useState('');
  const navigation=useNavigationController();const data=useLibraryData();const search=useLibrarySearch(data.records);const device=useDeviceController();const pwa=usePwaController(notify);const sync=useSyncController({recordCount:data.records.length,conflicts:data.conflicts,reload:data.reload,notify});
  const actions=useLibraryActions({...navigation,reload:data.reload,markDirty:sync.markDirty,notify});
  const active=data.records.filter(d=>!d.trashed);const entries=active.filter((d):d is Entry=>d.type==='entry');const detail=data.records.find(d=>d._id===navigation.recordId);
  const selectedNavigation=['entry','trash'].includes(navigation.page)?'library':navigation.page;
  const headerTitle=actions.editor?`${actions.editor._rev?'Edit':'Add'} ${actions.editor.type}`:titles[navigation.page]||titles.library;
  const createEntry=()=>actions.openEditor(newRecord());
  async function afterConflictResolution(){sync.markDirty();await data.reload();}
  return {...navigation,...data,...search,...device,...pwa,...sync,...actions,notice,setNotice,notify,contextId,setContextId,active,entries,detail,selectedNavigation,headerTitle,createEntry,afterConflictResolution};
}
export type AppViewModel=ReturnType<typeof useAppController>;
