import {useState} from 'react';
import {CloudOff,RefreshCw,KeyRound,Download,Trash2} from 'lucide-react';
import type {SyncSettings,SyncState} from '../../models/sync/SyncGateway';
import {connectionHelp,validateEndpoint,emptySync} from '../../models/sync/SyncGateway';

import {labelOf,parseRecord,type LibraryRecord} from '../../models/library/records';
import type {Conflict} from '../../models/library/LibraryRepository';
import {useServices} from '../servicesContext';
export type SettingsOptions={settings:SyncSettings;setSettings:(s:SyncSettings)=>void;status:SyncState;lastSync:string;pending:boolean;onSync:()=>Promise<void>;apiKey:string;setApiKey:(key:string,remember:boolean)=>void;model:string;setModel:(s:string)=>void;conflicts:Conflict[];reload:()=>Promise<void>;notify:(s:string)=>void;updateReady:boolean;checkUpdate:()=>Promise<void>;installUpdate:()=>void;onTrash:()=>void};
export function useSettingsController(options:SettingsOptions){
const {settings,setSettings,status,lastSync,pending,onSync,apiKey,setApiKey,model,setModel,conflicts,reload,notify,updateReady,checkUpdate,installUpdate,onTrash}=options;
const {assistant,repository,sync,preferences,files}=useServices();
const [draft,setDraft]=useState(settings);
const [keyDraft,setKeyDraft]=useState(apiKey);
const [remember,setRemember]=useState(!!preferences.readRememberedKey());
const [testing,setTesting]=useState(false);
const [error,setError]=useState('');
const [merge,setMerge]=useState<Record<string,string>>({});
async function test(){setTesting(true);setError('');try{validateEndpoint(draft.endpoint,location.protocol);await sync.testConnection(draft);notify('Connection successful. The database is reachable. No sync was performed.');}catch(e){setError(e instanceof Error&&e.message.includes('HTTPS')?e.message:connectionHelp);}finally{setTesting(false);}}
async function testKey(){setTesting(true);setError('');try{if(!keyDraft.trim())throw new Error('Enter a Mistral key first.');await assistant.testKey(keyDraft);notify('Mistral accepted the key. Save it below to use it.');}catch(e){setError(e instanceof TypeError?'Mistral could not be reached. Check internet and provider CORS/browser restrictions.':e instanceof Error?e.message:'Key test failed.');}finally{setTesting(false);}}
async function resolve(c:Conflict,chosen:LibraryRecord){try{await repository.resolveConflict(c.id,chosen,c.versions.map(v=>v._rev!));await reload();notify('Conflict resolved explicitly. Sync again to send the decision.');}catch(e){setError(e instanceof Error?e.message:'Could not resolve this conflict.');}}
const saveMergedVersion:(c:Conflict)=>void=(c)=>{try{const chosen=parseRecord(JSON.parse(merge[c.id]??JSON.stringify(c.versions[0])));if(chosen._id!==c.id)throw new Error('Keep the original record ID.');void resolve(c,chosen);}catch(e){setError(e instanceof Error?e.message:'Invalid merged record.');}};
const saveConnection:React.FormEventHandler<HTMLFormElement>=e=>{e.preventDefault();try{if(draft.endpoint)validateEndpoint(draft.endpoint,location.protocol);setSettings(draft);setError('');notify('Sync settings saved on this device only.');}catch(e){setError(e instanceof Error?e.message:'Invalid settings.');}};
function removeConnection(){setDraft({...emptySync});setSettings({...emptySync});notify('Connection and credentials removed from this device.');}
function saveKeyPreference(){setApiKey(keyDraft,remember);notify(remember?'Key remembered on this device.':'Key available for this app session only.');}
function removeKey(){setKeyDraft('');setRemember(false);setApiKey('',false);notify('API key removed.');}
return {removeConnection,saveKeyPreference,removeKey,settings,setSettings,status,lastSync,pending,onSync,setApiKey,model,setModel,conflicts,reload,notify,updateReady,checkUpdate,installUpdate,onTrash,draft,setDraft,keyDraft,setKeyDraft,remember,setRemember,testing,error,merge,setMerge,test,testKey,resolve,saveMergedVersion,saveConnection};
}
export type SettingsViewModel=ReturnType<typeof useSettingsController>;
