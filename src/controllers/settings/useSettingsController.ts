import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../../i18n/index';
import type { SyncSettings,SyncState } from '../../models/sync/SyncGateway';
import { connectionHelp,emptySync,validateEndpoint } from '../../models/sync/SyncGateway';

import type { Conflict } from '../../models/library/LibraryRepository';
import { parseRecord,type LibraryRecord } from '../../models/library/records';
import { useServices } from '../servicesContext';
export type SettingsOptions={settings:SyncSettings;setSettings:(s:SyncSettings)=>void;status:SyncState;lastSync:string;pending:boolean;onSync:()=>Promise<void>;apiKey:string;setApiKey:(key:string,remember:boolean)=>void;model:string;setModel:(s:string)=>void;conflicts:Conflict[];reload:()=>Promise<void>;notify:(s:string)=>void;updateReady:boolean;checkUpdate:()=>Promise<void>;installUpdate:()=>void;onTrash:()=>void};
export function useSettingsController(options:SettingsOptions){const {t}=useTranslation('settings');
const {settings,setSettings,status,lastSync,pending,onSync,apiKey,setApiKey,model,setModel,conflicts,reload,notify,updateReady,checkUpdate,installUpdate,onTrash}=options;
const {assistant,repository,sync,preferences}=useServices();
const [draft,setDraft]=useState(settings);
const [keyDraft,setKeyDraft]=useState(apiKey);
const [remember,setRemember]=useState(!!preferences.readRememberedKey());
const [testing,setTesting]=useState(false);
const [error,setError]=useState('');
const [merge,setMerge]=useState<Record<string,string>>({});
async function test(){setTesting(true);setError('');try{validateEndpoint(draft.endpoint,location.protocol);await sync.testConnection(draft);notify(t("connectionSuccessfulTheDatabaseIsReachableNoSyncWasPerformed"));}catch(e){setError(e instanceof Error&&e.message.includes('HTTPS')?e.message:connectionHelp);}finally{setTesting(false);}}
async function testKey(){setTesting(true);setError('');try{if(!keyDraft.trim())throw new Error(t("enterAMistralKeyFirst"));await assistant.testKey(keyDraft);notify(t("mistralAcceptedTheKeySaveItBelowToUseIt"));}catch(e){setError(e instanceof TypeError?t("mistralCouldNotBeReachedCheckInternetAndProviderCors"):e instanceof Error?e.message:t("keyTestFailed"));}finally{setTesting(false);}}
async function resolve(c:Conflict,chosen:LibraryRecord){try{await repository.resolveConflict(c.id,chosen,c.versions.map(v=>v._rev!));await reload();notify(t("conflictResolvedExplicitlySyncAgainToSendTheDecision"));}catch(e){setError(e instanceof Error?e.message:t("couldNotResolveThisConflict"));}}
const saveMergedVersion:(c:Conflict)=>void=(c)=>{try{const chosen=parseRecord(JSON.parse(merge[c.id]??JSON.stringify(c.versions[0])));if(chosen._id!==c.id)throw new Error(t("keepTheOriginalRecordId"));void resolve(c,chosen);}catch(e){setError(e instanceof Error?e.message:t("invalidMergedRecord"));}};
const saveConnection:React.FormEventHandler<HTMLFormElement>=e=>{e.preventDefault();try{if(draft.endpoint)validateEndpoint(draft.endpoint,location.protocol);setSettings(draft);setError('');notify(t("syncSettingsSavedOnThisDeviceOnly"));}catch(e){setError(e instanceof Error?e.message:t("invalidSettings"));}};
function removeConnection(){setDraft({...emptySync});setSettings({...emptySync});notify(t("connectionAndCredentialsRemovedFromThisDevice"));}
function saveKeyPreference(){setApiKey(keyDraft,remember);notify(remember?t("keyRememberedOnThisDevice"):t("keyAvailableForThisAppSessionOnly"));}
function removeKey(){setKeyDraft('');setRemember(false);setApiKey('',false);notify(t("apiKeyRemoved"));}
return {removeConnection,saveKeyPreference,removeKey,settings,setSettings,status,lastSync,pending,onSync,setApiKey,model,setModel,conflicts,reload,notify,updateReady,checkUpdate,installUpdate,onTrash,draft,setDraft,keyDraft,setKeyDraft,remember,setRemember,testing,error,merge,setMerge,test,testKey,resolve,saveMergedVersion,saveConnection};
}
export type SettingsViewModel=ReturnType<typeof useSettingsController>;
