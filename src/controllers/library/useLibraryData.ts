import {useCallback,useEffect,useState} from 'react';
import type {LibraryRecord} from '../../models/library/records';
import type {Conflict} from '../../models/library/LibraryRepository';
import {useServices} from '../servicesContext';
import {errorText} from '../shared/errors';
export function useLibraryData(){
  const {repository}=useServices();const [records,setRecords]=useState<LibraryRecord[]>([]);const [invalid,setInvalid]=useState(0);const [conflicts,setConflicts]=useState<Conflict[]>([]);const [loaded,setLoaded]=useState(false);const [fatal,setFatal]=useState('');
  const reload=useCallback(async()=>{try{const data=await repository.readLibrary();setRecords(data.records);setInvalid(data.invalid);setConflicts(await repository.getConflicts());setFatal('');}catch(e){setFatal(`Cannot open local storage. ${errorText(e)} Check browser storage permissions and free space.`);}finally{setLoaded(true);}},[repository]);
  useEffect(()=>{void reload();let timer:ReturnType<typeof setTimeout>;const unsubscribe=repository.subscribe(()=>{clearTimeout(timer);timer=setTimeout(()=>void reload(),80);},()=>setFatal('The database change listener stopped. Reload this app to reconnect.'));return()=>{unsubscribe();clearTimeout(timer);};},[repository,reload]);
  return {records,invalid,conflicts,loaded,fatal,reload};
}
