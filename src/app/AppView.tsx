import {Card} from '../views/atoms/Card/Card';
import {Button,IconButton} from '../views/atoms/Button/Button';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useRegisterSW} from 'virtual:pwa-register/react';
import {BookOpen,Search,Sparkles,BarChart3,RefreshCw,Plus,ArrowLeft,ArrowRight,Pencil,Trash2,Check,Link as LinkIcon,Upload,CloudOff,X,RotateCcw} from 'lucide-react';
import {newRecord,labelOf,type LibraryRecord,type Entry,type Example,kinds} from '../models/library/records';
import {LibrarySearch} from '../models/library/LibrarySearch';
import {Editor} from './screens/EditorScreen';
import {Field} from '../views/molecules/FormField/FormField';
import {Pronunciation} from './screens/PronunciationControl';
import {Settings,type Conflict} from './screens/SettingsScreen';
import {Reports} from './screens/ReportsScreen';
import {Assistant} from './screens/AssistantScreen';
import type {AppViewModel} from '../controllers/app/useAppController';
import {LibraryPage} from '../views/pages/library/LibraryPage';
import {TrashPage} from '../views/pages/trash/TrashPage';
import {EntryDetailPage} from '../views/pages/entry-detail/EntryDetailPage';
import {TrashDialog} from '../views/organisms/TrashDialog/TrashDialog';
import {AppShell} from '../views/templates/AppShell/AppShell';
import {ExampleCard} from '../views/organisms/ExampleCard/ExampleCard';
import {Toast} from '../views/molecules/Toast/Toast';
export function AppView(controller:AppViewModel){const {setSettings,setApiKey,setModel,afterConflictResolution,checkUpdate,installUpdate,createEntry,records,invalid,loaded,fatal,query,setQuery,filter,setFilter,tag,setTag,pos,setPos,editor,setEditor,notice,setNotice,undo,setUndo,deleteTarget,setDeleteTarget,settings,setSettingsState,status,setStatus,lastSync,pending,conflicts,apiKey,setApiKeyState,model,setModelState,contextId,setContextId,online,registration,notify,updateReady,offlineReady,updateServiceWorker,reload,navigate,markDirty,performSync,active,entries,results,page,detail,save,batch,trash,addExample,openEditor,selectedNavigation,headerTitle}=controller;
const exampleCard=(d:Example,terms:string[]=[],reason?:string)=><ExampleCard record={d} records={records} onNavigate={navigate} terms={terms} reason={reason}/>;
return <AppShell title={headerTitle} selectedNavigation={selectedNavigation} online={online} hasSync={!!settings.endpoint} status={status} pending={pending} conflictCount={conflicts.length} onCreateEntry={createEntry}>
{(updateReady||offlineReady)&&<div className="update-banner">{updateReady?<><span>A software update is ready. This does not sync your library.</span><Button onClick={installUpdate}>Update & reload</Button></>:<span>App shell is ready for offline use. Your library stays on this device.</span>}</div>}
{fatal&&<div className="notice error" role="alert">{fatal}<Button onClick={()=>void reload()}>Retry local storage</Button></div>}{invalid>0&&<div className="notice error" role="alert">{invalid} database records failed validation and were excluded. They have not been erased. Correct the data at the sync source; export is blocked to prevent an incomplete backup.</div>}{!loaded?<div className="empty"><BookOpen size={32}/><h2>Opening your local library…</h2></div>:editor?<Editor key={editor._id} initial={editor} records={records} onSave={save} onCancel={()=>setEditor(undefined)}/>:page==='assistant'?<Assistant records={records} apiKey={apiKey} model={model} onSave={batch} onSettings={()=>navigate('/settings')} notify={notify} contextId={contextId} setContextId={setContextId}/>:page==='reports'?<Reports records={records} invalid={invalid} onImport={batch} onView={id=>navigate(`/entry/${encodeURIComponent(id)}`)} filterLibrary={f=>{setFilter(f);setQuery('');navigate('/library');}} notify={notify}/>:page==='settings'?<Settings settings={settings} setSettings={setSettings} status={!online&&settings.endpoint?'Offline / unreachable':status} lastSync={lastSync} pending={pending} onSync={performSync} apiKey={apiKey} setApiKey={setApiKey} model={model} setModel={setModel} conflicts={conflicts} reload={afterConflictResolution} notify={notify} updateReady={updateReady} checkUpdate={checkUpdate} installUpdate={installUpdate} onTrash={()=>navigate('/trash')}/>:page==='trash'?<TrashPage records={records} filter={filter} navigate={navigate} page={page} trash={trash}/>:page==='entry'?<EntryDetailPage records={records} filter={filter} tag={tag} setTag={setTag} pos={pos} notice={notice} setDeleteTarget={setDeleteTarget} setContextId={setContextId} notify={notify} navigate={navigate} active={active} entries={entries} detail={detail} trash={trash} addExample={addExample} openEditor={openEditor} exampleCard={exampleCard} pronunciation={detail?.type==='entry'?<Pronunciation entry={detail} notify={notify}/>:null}/>:<LibraryPage records={records} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} tag={tag} setTag={setTag} pos={pos} setPos={setPos} settings={settings} online={online} navigate={navigate} active={active} entries={entries} results={results} page={page} trash={trash} addExample={addExample} openEditor={openEditor} exampleCard={exampleCard}/>}
{notice&&<Toast message={notice} onDismiss={()=>{setNotice('');setUndo(undefined);}} onUndo={undo?()=>void trash(undo,true):undefined}/>}
{deleteTarget&&<TrashDialog record={deleteTarget} onCancel={()=>setDeleteTarget(undefined)} onConfirm={()=>void trash(deleteTarget)}/>}
</AppShell>;}
