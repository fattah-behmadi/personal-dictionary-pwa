import type {SyncSettings} from '../sync/SyncGateway';
export interface DevicePreferences {
  readSyncSettings():SyncSettings;
  saveSyncSettings(settings:SyncSettings):void;
  readRememberedKey():string;
  saveKey(key:string,remember:boolean):void;
  readModel():string;
  saveModel(model:string):void;
  readLastSync():string;
  saveLastSync(time:string):void;
  readDirtyToken():string;
  markDirty():void;
  clearDirty():void;
  subscribe(onChange:()=>void):()=>void;
}
