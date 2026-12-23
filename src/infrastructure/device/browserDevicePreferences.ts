import {emptySync} from '../../models/sync/SyncGateway';
import type {DevicePreferences} from '../../models/device/DevicePreferences';
const keys={sync:'lexicon.sync',key:'lexicon.ai-key',model:'lexicon.model',lastSync:'lexicon.last-sync',dirty:'lexicon.dirty'} as const;
export function createDevicePreferences(storage:Storage):DevicePreferences {
  const read=(key:string)=>storage.getItem(key)||'';
  return {
    readSyncSettings(){try{return {...emptySync,...JSON.parse(read(keys.sync)||'{}')};}catch{return {...emptySync};}},
    saveSyncSettings(settings){storage.setItem(keys.sync,JSON.stringify(settings));},
    readRememberedKey:()=>read(keys.key),
    saveKey(key,remember){storage.removeItem(keys.key);if(remember&&key)storage.setItem(keys.key,key);},
    readModel:()=>read(keys.model)||'mistral-small-latest',
    saveModel(model){storage.setItem(keys.model,model);},
    readLastSync:()=>read(keys.lastSync),
    saveLastSync(time){if(time)storage.setItem(keys.lastSync,time);else storage.removeItem(keys.lastSync);},
    readDirtyToken:()=>read(keys.dirty),markDirty(){storage.setItem(keys.dirty,crypto.randomUUID());},clearDirty(){storage.removeItem(keys.dirty);},
    subscribe(onChange){window.addEventListener('storage',onChange);return()=>window.removeEventListener('storage',onChange);},
  };
}
