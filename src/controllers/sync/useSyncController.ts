import {useCallback,useEffect,useRef,useState} from 'react';
import {connectionHelp,type SyncSettings,type SyncState} from '../../models/sync/SyncGateway';
import type {Conflict} from '../../models/library/LibraryRepository';
import {useServices} from '../servicesContext';
export function useSyncController({recordCount,conflicts,reload,notify}:{recordCount:number;conflicts:Conflict[];reload:()=>Promise<void>;notify:(message:string)=>void}){
  const {sync,preferences}=useServices();const [settings,setSettingsState]=useState(()=>preferences.readSyncSettings());const [status,setStatus]=useState<SyncState>(settings.endpoint?'Offline / unreachable':'Not configured');const [lastSync,setLastSync]=useState(()=>preferences.readLastSync());const [pending,setPending]=useState(()=>!!preferences.readDirtyToken());const syncing=useRef(false);const latestEndpoint=useRef(settings.endpoint);
  useEffect(()=>{if(latestEndpoint.current===settings.endpoint)return;latestEndpoint.current=settings.endpoint;preferences.saveLastSync('');setLastSync('');if(recordCount){preferences.markDirty();setPending(true);}},[settings.endpoint,recordCount,preferences]);
  useEffect(()=>preferences.subscribe(()=>{setPending(!!preferences.readDirtyToken());setLastSync(preferences.readLastSync());}),[preferences]);
  const markDirty=useCallback(()=>{preferences.markDirty();setPending(true);if(settings.endpoint&&!syncing.current)setStatus('Local changes pending');},[preferences,settings.endpoint]);
  const performSync=useCallback(async()=>{
    if(syncing.current)return;if(!settings.endpoint){setStatus('Not configured');return;}if(!navigator.onLine){setStatus('Offline / unreachable');return;}
    syncing.current=true;setStatus('Syncing');const dirtyAtStart=preferences.readDirtyToken();
    try{const result=await sync.synchronize(settings);if(latestEndpoint.current!==settings.endpoint)return;const time=new Date().toISOString();setLastSync(time);preferences.saveLastSync(time);const changed=preferences.readDirtyToken()!==dirtyAtStart;if(!changed){preferences.clearDirty();setPending(false);}setStatus(result.conflicts.length?'Conflict requiring attention':changed?'Local changes pending':'Up to date');await reload();}
    catch(e){if(latestEndpoint.current!==settings.endpoint)return;setStatus(navigator.onLine?'Failed':'Offline / unreachable');notify(e instanceof Error&&e.message.includes('HTTPS')?e.message:connectionHelp);}
    finally{syncing.current=false;}
  },[settings,sync,preferences,reload,notify]);
  useEffect(()=>{if(!settings.automatic||!settings.endpoint)return;void performSync();const onForeground=()=>{if(document.visibilityState==='visible')void performSync();};window.addEventListener('online',onForeground);document.addEventListener('visibilitychange',onForeground);const interval=setInterval(onForeground,60000);return()=>{window.removeEventListener('online',onForeground);document.removeEventListener('visibilitychange',onForeground);clearInterval(interval);};},[settings,performSync]);
  useEffect(()=>{if(conflicts.length)setStatus('Conflict requiring attention');else if(status==='Conflict requiring attention')setStatus(settings.endpoint?'Offline / unreachable':'Not configured');},[conflicts,status,settings.endpoint]);
  function setSettings(value:SyncSettings){preferences.saveSyncSettings(value);setSettingsState(value);setStatus(value.endpoint?'Offline / unreachable':'Not configured');}
  return {settings,setSettings,status,lastSync,pending,markDirty,performSync};
}
