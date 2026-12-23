import { useCallback,useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../../i18n/index';
import { newRecord,type Entry } from '../../models/library/records';
import { useDeviceController } from '../device/useDeviceController';
import { usePwaController } from '../device/usePwaController';
import { useLibraryActions } from '../library/useLibraryActions';
import { useLibraryData } from '../library/useLibraryData';
import { useLibrarySearch } from '../library/useLibrarySearch';
import { useSyncController } from '../sync/useSyncController';
import { useNavigationController } from './useNavigationController';

export function useAppController(){const {t}=useTranslation('common');const titles:Record<string,string>={library:t("librarySearch"),assistant:t("mistralAiAssistant"),reports:t("reportsBackup"),settings:t("syncSettings"),trash:t("recoverYourRecords"),entry:t("entryDetail")};
  const [notice,setNotice]=useState('');const notify=useCallback((message:string)=>setNotice(message),[]);const [contextId,setContextId]=useState('');
  const navigation=useNavigationController();const data=useLibraryData();const search=useLibrarySearch(data.records);const device=useDeviceController();const pwa=usePwaController(notify);const sync=useSyncController({recordCount:data.records.length,conflicts:data.conflicts,reload:data.reload,notify});
  const actions=useLibraryActions({...navigation,reload:data.reload,markDirty:sync.markDirty,notify});
  const active=data.records.filter(d=>!d.trashed);const entries=active.filter((d):d is Entry=>d.type==='entry');const detail=data.records.find(d=>d._id===navigation.recordId);
  const selectedNavigation=['entry','trash'].includes(navigation.page)?'library':navigation.page;
  const headerTitle=actions.editor?t(`editorTitles.${actions.editor._rev?'edit':'add'}${actions.editor.type==='entry'?'Entry':'Example'}`):titles[navigation.page]||titles.library;
  const createEntry=()=>actions.openEditor(newRecord());
  async function afterConflictResolution(){sync.markDirty();await data.reload();}
  return {...navigation,...data,...search,...device,...pwa,...sync,...actions,notice,setNotice,notify,contextId,setContextId,active,entries,detail,selectedNavigation,headerTitle,createEntry,afterConflictResolution};
}
export type AppViewModel=ReturnType<typeof useAppController>;
