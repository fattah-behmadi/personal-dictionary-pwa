import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const read=p=>fs.readFileSync(p,'utf8');const write=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s);};
const update=(p,fn)=>write(p,fn(read(p)));
const replace=(text,changes)=>{for(const [start,end,value] of changes.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+value+text.slice(end);return text;};
const source=text=>ts.createSourceFile('view.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);

update('src/infrastructure/persistence/pouchLibraryRepository.ts',s=>`import type {LibraryRepository} from '../../models/library/LibraryRepository';\n`+s+`\nexport function createPouchLibraryRepository(database:LibraryDB=db):LibraryRepository{return {readLibrary:()=>readLibrary(database),saveRecord:doc=>saveRecord(doc,database),saveBatch:docs=>saveBatch(docs,database),getConflicts:()=>getConflicts(database),resolveConflict:(id,chosen,revisions)=>resolveConflict(id,chosen,revisions,database),subscribe(onChange,onError){const changes=database.changes({since:'now',live:true}).on('change',onChange).on('error',onError);return()=>{changes.cancel();};}};}\n`);
update('src/infrastructure/sync/couchSyncGateway.ts',s=>{
 const start=s.indexOf('export type SyncSettings'),end=s.indexOf('export function remoteDatabase');
 s=s.slice(0,start)+`import {validateEndpoint,type SyncSettings,type SyncGateway} from '../../models/sync/SyncGateway';\nimport type {LibraryDB} from '../persistence/pouchLibraryRepository';\nexport {validateEndpoint} from '../../models/sync/SyncGateway';\n`+s.slice(end);
 s=s.replace('validateEndpoint(settings.endpoint)','validateEndpoint(settings.endpoint,location.protocol)').replace('synchronize(settings:SyncSettings)','synchronize(settings:SyncSettings,database:LibraryDB=db)').replace('await db.sync','await database.sync').replace('await getConflicts()','await getConflicts(database)');
 s=s.slice(0,s.indexOf('export const connectionHelp'));
 return s+`\nexport function createCouchSyncGateway(database:LibraryDB=db):SyncGateway{return {testConnection,synchronize:settings=>synchronize(settings,database)};}\n`;
});
update('src/infrastructure/assistant/mistralGateway.ts',s=>s.replace("import {parseSuggestions,type Entry} from '../../models/library/records';","import type {Entry} from '../../models/library/records';\nimport {parseSuggestions} from '../../models/assistant/suggestions';").replace("export type Message={role:'user'|'assistant';content:string};","import type {Message} from '../../models/assistant/AssistantGateway';")+`\nexport async function testKey(key:string){if(!key.trim())throw new Error('Enter a Mistral key first.');const response=await fetch('https://api.mistral.ai/v1/models',{headers:{Authorization:\`Bearer \${key}\`},signal:AbortSignal.timeout(20000)});if(!response.ok)throw new Error(\`Key test failed (HTTP \${response.status}). Check the key and account permissions.\`);}\n`);
// The original import was split by the migration. Fix any type imported from the old API module.
update('src/infrastructure/assistant/mistralGateway.ts',s=>s.replace(/import \{parseSuggestions\} from '[^']+';\nimport \{type Entry\} from '[^']+';/,"import {parseSuggestions} from '../../models/assistant/suggestions';\nimport type {Entry} from '../../models/library/records';"));
update('src/controllers/assistant/useAssistantController.ts',s=>s.replace(/import \{chat,parseSuggestions,type Message\} from '[^']+';/,"import {parseSuggestions} from '../../models/assistant/suggestions';\nimport type {Message} from '../../models/assistant/AssistantGateway';"));
update('src/controllers/settings/useSettingsController.ts',s=>s.replace(/from '..\/..\/infrastructure\/sync\/couchSyncGateway'/g,"from '../../models/sync/SyncGateway'").replace('connectionHelp,testConnection,validateEndpoint,emptySync','connectionHelp,validateEndpoint,emptySync').replace(/import \{resolveConflict\}[^\n]*\n/,'').replace(/validateEndpoint\(draft.endpoint\)/g,'validateEndpoint(draft.endpoint,location.protocol)'));
update('src/controllers/assistant/useAssistantController.ts',s=>s.replace(/import .*infrastructure.*\n/g,''));
// Feature controllers can be used without services when they only operate on form state.
update('src/controllers/editor/useEditorController.ts',s=>s.replace(/import \{useServices\}[^\n]*\n/,'').replace(/const \{assistant,repository,sync,preferences,files\}=useServices\(\);\n/,''));
// Pronunciation uses a browser adapter; no SpeechSynthesis objects are created in views/controllers.
update('src/controllers/pronunciation/usePronunciationController.ts',s=>s.replace('const {assistant,repository,sync,preferences,files}=useServices();','const {speech}=useServices();').replace("const supported='speechSynthesis' in window;",'const supported=speech.isSupported();').replace("const load=()=>setVoices(speechSynthesis.getVoices());load();speechSynthesis.addEventListener('voiceschanged',load);return()=>speechSynthesis.removeEventListener('voiceschanged',load);",'const load=()=>setVoices(speech.getVoices());load();return speech.subscribe(load);').replace('[supported]);','[supported,speech]);').replace("const utterance=new SpeechSynthesisUtterance(entry.term);utterance.lang=region;utterance.voice=selected;utterance.onerror=()=>notify('Pronunciation is unavailable from this voice. Try another voice.');speechSynthesis.cancel();speechSynthesis.speak(utterance);","speech.speak(entry.term,region,selected,()=>notify('Pronunciation is unavailable from this voice. Try another voice.'));") );

// Introduce explicit actions for settings and AI preview mutations.
update('src/controllers/settings/useSettingsController.ts',s=>{
 const at=s.indexOf('return {settings,');
 return s.slice(0,at)+`function removeConnection(){setDraft({...emptySync});setSettings({...emptySync});notify('Connection and credentials removed from this device.');}\nfunction saveKeyPreference(){setApiKey(keyDraft,remember);notify(remember?'Key remembered on this device.':'Key available for this app session only.');}\nfunction removeKey(){setKeyDraft('');setRemember(false);setApiKey('',false);notify('API key removed.');}\n`+s.slice(at).replace('return {settings,','return {removeConnection,saveKeyPreference,removeKey,settings,');
});
update('src/views/pages/settings/SettingsPage.tsx',s=>s.replace('SettingsPage({','SettingsPage({removeConnection,saveKeyPreference,removeKey,').replace("()=>{setDraft(emptySync);setSettings(emptySync);notify('Connection and credentials removed from this device.');}",'removeConnection').replace("()=>{setApiKey(keyDraft,remember);notify(remember?'Key remembered on this device.':'Key available for this app session only.');}",'saveKeyPreference').replace("()=>{setKeyDraft('');setRemember(false);setApiKey('',false);notify('API key removed.');}",'removeKey'));
update('src/controllers/assistant/useAssistantController.ts',s=>{
 const at=s.indexOf('return {records,');
 return s.slice(0,at)+`function changeContext(id:string){setContextId(id);setMessages([]);setRaw('');setPreview(undefined);}\nfunction changeStructuredOutput(value:string){setRaw(value);setPreview(undefined);setSelected([]);}\n`+s.slice(at).replace('return {records,','return {changeContext,changeStructuredOutput,records,');
});
update('src/views/pages/assistant/AssistantPage.tsx',s=>s.replace('AssistantPage({','AssistantPage({changeContext,changeStructuredOutput,').replace("e=>{setContextId(e.target.value);setMessages([]);setRaw('');setPreview(undefined);}",'e=>changeContext(e.target.value)').replace("e=>{setRaw(e.target.value);setPreview(undefined);setSelected([]);}",'e=>changeStructuredOutput(e.target.value)'));

// AppView is composition only: controllers own all persistence and software-update actions.
update('src/app/AppView.tsx',text=>{
 const ast=source(text),changes=[];
 function walk(n){if(ts.isJsxAttribute(n)&&n.parent.parent.tagName?.getText(ast)==='Settings'){
  const name=n.name.getText(ast),handlers={setSettings:'setSettings',setApiKey:'setApiKey',setModel:'setModel',reload:'afterConflictResolution',checkUpdate:'checkUpdate',installUpdate:'installUpdate'};
  if(handlers[name])changes.push([n.getStart(ast),n.end,`${name}={${handlers[name]}}`]);
 }ts.forEachChild(n,walk);}walk(ast);text=replace(text,changes).replace('()=>void updateServiceWorker(true)','installUpdate');
 const current=source(text);let main;function find(n){if(ts.isJsxElement(n)&&n.openingElement.tagName.getText(current)==='main')main=n;ts.forEachChild(n,find);}find(current);
 const content=main.children.map(n=>n.getText(current)).join('');
 const declaration=current.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='AppView');
 const destructured=declaration.body.statements[0].getText(current).replace('const {','const {setSettings,setApiKey,setModel,afterConflictResolution,checkUpdate,installUpdate,createEntry,');
 return `${current.statements.filter(ts.isImportDeclaration).map(n=>n.getText()).join('\n')}\nimport {AppShell} from '../views/templates/AppShell/AppShell';\nimport {ExampleCard} from '../views/organisms/ExampleCard/ExampleCard';\nimport {Toast} from '../views/molecules/Toast/Toast';\nexport function AppView(controller:AppViewModel){${destructured}\nconst exampleCard=(d:Example,terms:string[]=[],reason?:string)=><ExampleCard record={d} records={records} onNavigate={navigate} terms={terms} reason={reason}/>;\nreturn <AppShell title={headerTitle} selectedNavigation={selectedNavigation} online={online} hasSync={!!settings.endpoint} status={status} pending={pending} conflictCount={conflicts.length} onCreateEntry={createEntry}>\n{(updateReady||offlineReady)&&<div className="update-banner">{updateReady?<><span>A software update is ready. This does not sync your library.</span><Button onClick={installUpdate}>Update & reload</Button></>:<span>App shell is ready for offline use. Your library stays on this device.</span>}</div>}\n${content}\n{notice&&<Toast message={notice} onDismiss={()=>{setNotice('');setUndo(undefined);}} onUndo={undo?()=>void trash(undo,true):undefined}/>}\n{deleteTarget&&<TrashDialog record={deleteTarget} onCancel={()=>setDeleteTarget(undefined)} onConfirm={()=>void trash(deleteTarget)}/>}\n</AppShell>;}\n`;
});
for(const name of ['library/LibraryPage','entry-detail/EntryDetailPage'])update(`src/views/pages/${name}.tsx`,s=>s.replace("'exampleCard'|",'').replace("|'exampleCard'",'').replace(/(PageProps=Pick<AppViewModel,[^;]*?)(>)/,(m,b,end)=>`${b}${end} & {exampleCard:ExampleRenderer}`).replace('export type ',"import type {ExampleRenderer} from '../../contracts/ExampleRenderer';\nexport type "));

// The test runner still exercises the same adapters and UI workflows through new locations.
update('src/tests/integration/userFlows.test.tsx',s=>s.replace("import {Assistant} from '../../app/screens/AssistantScreen';","import {Assistant as AssistantScreen} from '../../app/screens/AssistantScreen';\nimport {ServicesProvider} from '../../controllers/servicesContext';\nimport {createAppServices} from '../../app/createAppServices';\nimport type {ComponentProps} from 'react';\nfunction Assistant(props:ComponentProps<typeof AssistantScreen>){return <ServicesProvider services={createAppServices()}><AssistantScreen {...props}/></ServicesProvider>;}") );
update('src/main.tsx',s=>s.replace("import App from './App';","import App from './app/App';").replace("import './styles.css';\nimport './dialog.css';","import './views/styles/index.css';"));
update('vitest.config.ts',s=>s.replace("./src/test-sw.ts","./src/tests/doubles/pwa.ts").replace("./src/test-setup.ts","./src/tests/setup.ts"));
console.log('MVC adapters, feature actions, application composition and test paths wired.');
