import { useCallback,useEffect,useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../../i18n/index';
import type { Conflict } from '../../models/library/LibraryRepository';
import type { LibraryRecord } from '../../models/library/records';
import { useServices } from '../servicesContext';
import { errorText } from '../shared/errors';
export function useLibraryData(){const {t}=useTranslation('common');
  const {repository}=useServices();const [records,setRecords]=useState<LibraryRecord[]>([]);const [invalid,setInvalid]=useState(0);const [conflicts,setConflicts]=useState<Conflict[]>([]);const [loaded,setLoaded]=useState(false);const [fatal,setFatal]=useState('');
  const reload=useCallback(async()=>{try{const data=await repository.readLibrary();setRecords(data.records);setInvalid(data.invalid);setConflicts(await repository.getConflicts());setFatal('');}catch(e){setFatal(t('storageError',{error:errorText(e)}));}finally{setLoaded(true);}},[repository,t]);
  useEffect(()=>{void reload();let timer:ReturnType<typeof setTimeout>;const unsubscribe=repository.subscribe(()=>{clearTimeout(timer);timer=setTimeout(()=>void reload(),80);},()=>setFatal(t("theDatabaseChangeListenerStoppedReloadThisAppToReconnect")));return()=>{unsubscribe();clearTimeout(timer);};},[repository,reload]);
  return {records,invalid,conflicts,loaded,fatal,reload};
}
