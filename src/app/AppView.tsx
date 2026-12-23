import { BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppViewModel } from '../controllers/app/useAppController';
import '../i18n/index';
import { translateMessage } from '../i18n/messages';
import { type Example } from '../models/library/records';
import { Button } from '../views/atoms/Button/Button';
import { Toast } from '../views/molecules/Toast/Toast';
import { ExampleCard } from '../views/organisms/ExampleCard/ExampleCard';
import { TrashDialog } from '../views/organisms/TrashDialog/TrashDialog';
import { EntryDetailPage } from '../views/pages/entry-detail/EntryDetailPage';
import { LibraryPage } from '../views/pages/library/LibraryPage';
import { TrashPage } from '../views/pages/trash/TrashPage';
import { AppShell } from '../views/templates/AppShell/AppShell';
import { Assistant } from './screens/AssistantScreen';
import { Editor } from './screens/EditorScreen';
import { Pronunciation } from './screens/PronunciationControl';
import { Reports } from './screens/ReportsScreen';
import { Settings } from './screens/SettingsScreen';
export function AppView(controller:AppViewModel){const {t}=useTranslation('common');const {setSettings,setApiKey,setModel,afterConflictResolution,checkUpdate,installUpdate,createEntry,records,invalid,loaded,fatal,query,setQuery,filter,setFilter,tag,setTag,pos,setPos,editor,setEditor,notice,setNotice,undo,setUndo,deleteTarget,setDeleteTarget,settings,status,lastSync,pending,conflicts,apiKey,model,contextId,setContextId,online,notify,updateReady,offlineReady,reload,navigate,performSync,active,entries,results,page,detail,save,batch,trash,addExample,openEditor,selectedNavigation,headerTitle,focusContent}=controller;
const exampleCard=(d:Example,terms:string[]=[],reason?:string)=><ExampleCard key={d._id} record={d} records={records} onNavigate={navigate} terms={terms} reason={reason}/>;
return <AppShell title={headerTitle} selectedNavigation={selectedNavigation} online={online} hasSync={!!settings.endpoint} status={status} pending={pending} conflictCount={conflicts.length} onCreateEntry={createEntry} onSkipToContent={focusContent}>
{(updateReady||offlineReady)&&<div className="update-banner">{updateReady?<><span>{t("aSoftwareUpdateIsReadyThisDoesNotSyncYour")}</span><Button onClick={installUpdate}>{t("updateReload")}</Button></>:<span>{t("appShellIsReadyForOfflineUseYourLibraryStays")}</span>}</div>}
{fatal&&<div className="notice error" role="alert">{translateMessage(fatal)}<Button onClick={()=>void reload()}>{t("retryLocalStorage")}</Button></div>}{invalid>0&&<div className="notice error" role="alert">{invalid} {t("databaseRecordsFailedValidationAndWereExcludedTheyHaveNot")}</div>}{!loaded?<div className="empty"><BookOpen size={32}/><h2>{t("openingYourLocalLibrary")}</h2></div>:editor?<Editor key={editor._id} initial={editor} records={records} onSave={save} onCancel={()=>setEditor(undefined)}/>:page==='assistant'?<Assistant records={records} apiKey={apiKey} model={model} onSave={batch} onSettings={()=>navigate('/settings')} notify={notify} contextId={contextId} setContextId={setContextId}/>:page==='reports'?<Reports records={records} invalid={invalid} onImport={batch} onView={id=>navigate(`/entry/${encodeURIComponent(id)}`)} filterLibrary={f=>{setFilter(f);setQuery('');navigate('/library');}} notify={notify}/>:page==='settings'?<Settings settings={settings} setSettings={setSettings} status={!online&&settings.endpoint?'Offline / unreachable':status} lastSync={lastSync} pending={pending} onSync={performSync} apiKey={apiKey} setApiKey={setApiKey} model={model} setModel={setModel} conflicts={conflicts} reload={afterConflictResolution} notify={notify} updateReady={updateReady} checkUpdate={checkUpdate} installUpdate={installUpdate} onTrash={()=>navigate('/trash')}/>:page==='trash'?<TrashPage records={records} filter={filter} navigate={navigate} page={page} trash={trash}/>:page==='entry'?<EntryDetailPage records={records} filter={filter} tag={tag} setTag={setTag} pos={pos} notice={notice} setDeleteTarget={setDeleteTarget} setContextId={setContextId} notify={notify} navigate={navigate} active={active} entries={entries} detail={detail} trash={trash} addExample={addExample} openEditor={openEditor} exampleCard={exampleCard} pronunciation={detail?.type==='entry'?<Pronunciation entry={detail} notify={notify}/>:null}/>:<LibraryPage records={records} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} tag={tag} setTag={setTag} pos={pos} setPos={setPos} settings={settings} online={online} navigate={navigate} active={active} entries={entries} results={results} page={page} trash={trash} addExample={addExample} openEditor={openEditor} exampleCard={exampleCard}/>}
{notice&&<Toast message={notice} onDismiss={()=>{setNotice('');setUndo(undefined);}} onUndo={undo?()=>void trash(undo,true):undefined}/>}
{deleteTarget&&<TrashDialog record={deleteTarget} onCancel={()=>setDeleteTarget(undefined)} onConfirm={()=>void trash(deleteTarget)}/>}
</AppShell>;}
