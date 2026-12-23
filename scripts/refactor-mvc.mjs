import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import postcss from 'postcss';

const root=process.cwd();
const originals=Object.fromEntries(fs.readdirSync('src').filter(n=>/\.(tsx?|css)$/.test(n)).map(n=>[n,fs.readFileSync(`src/${n}`,'utf8')]));
const write=(name,content)=>{fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,content);};
const parse=(text)=>ts.createSourceFile('source.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const functionOf=(text,name)=>parse(text).statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
const namesOf=(n)=>ts.isIdentifier(n)?[n.text]:n.elements?.flatMap(e=>e.name?namesOf(e.name):[])||[];
const bindings=(statements)=>statements.flatMap(n=>ts.isVariableStatement(n)?n.declarationList.declarations.flatMap(d=>namesOf(d.name)):ts.isFunctionDeclaration(n)&&n.name?[n.name.text]:[]);
const importsOf=(text)=>parse(text).statements.filter(ts.isImportDeclaration).map(n=>n.getText()).join('\n');
const used=(text,name)=>new RegExp(`\\b${name}\\b`).test(text);
function edits(text,replacements){for(const [start,end,value] of replacements.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+value+text.slice(end);return text;}
function relative(from,to){const rel=path.posix.relative(path.posix.dirname(from),to.replace(/\.(tsx?|css)$/,''));return rel.startsWith('.')?rel:`./${rel}`;}
const modules={model:'src/models/library/records.ts',db:'src/infrastructure/persistence/pouchLibraryRepository.ts',search:'src/models/library/LibrarySearch.ts',backup:'src/models/library/backup.ts',sync:'src/infrastructure/sync/couchSyncGateway.ts',ai:'src/infrastructure/assistant/mistralGateway.ts',Editor:'src/app/screens/EditorScreen.tsx',Pronunciation:'src/app/screens/PronunciationControl.tsx',Settings:'src/app/screens/SettingsScreen.tsx',Reports:'src/app/screens/ReportsScreen.tsx',Assistant:'src/app/screens/AssistantScreen.tsx',App:'src/app/App.tsx'};
function rewriteImports(text,file){
 const source=parse(text),changes=[];
 for(const imp of source.statements.filter(ts.isImportDeclaration)){
  const module=imp.moduleSpecifier.text;const key=module.startsWith('./')?module.slice(2):'';
  if(!modules[key])continue;
  const clause=imp.importClause;
  if(key==='model'&&clause?.namedBindings&&ts.isNamedImports(clause.namedBindings)){
   const groups=new Map();for(const spec of clause.namedBindings.elements){const name=(spec.propertyName||spec.name).text;const target=['Suggestions','parseSuggestions','materializeSuggestions','suggestionSchema'].includes(name)?'src/models/assistant/suggestions.ts':modules.model;if(!groups.has(target))groups.set(target,[]);groups.get(target).push(spec.getText());}
   changes.push([imp.getStart(source),imp.end,[...groups].map(([target,specs])=>`import ${clause.isTypeOnly?'type ':''}{${specs.join(',')}} from '${relative(file,target)}';`).join('\n')]);
  }else if(key==='Editor'&&clause?.namedBindings&&ts.isNamedImports(clause.namedBindings)&&clause.namedBindings.elements.some(s=>s.name.text==='Field')){
   const specs=clause.namedBindings.elements.filter(s=>s.name.text!=='Field').map(s=>s.getText());changes.push([imp.getStart(source),imp.end,`${specs.length?`import {${specs}} from '${relative(file,modules.Editor)}';`:''}\nimport {Field} from '${relative(file,'src/views/molecules/FormField/FormField.tsx')}';`]);
  }else changes.push([imp.moduleSpecifier.getStart(source),imp.moduleSpecifier.end,`'${relative(file,modules[key])}'`]);
 }
 return edits(text,changes);
}
const atomPaths={Button:'Button',IconButton:'Button',Input:'Input',TextArea:'Input',Select:'Input',Badge:'Badge',Card:'Card'};
function atomic(text,file){
 const source=parse(text),changes=[],components=new Set();
 function visit(n){
  if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n)){
   const opening=ts.isJsxElement(n)?n.openingElement:n;const tag=opening.tagName.getText(source);
   const attr=opening.attributes.properties.find(p=>ts.isJsxAttribute(p)&&p.name.getText()==='className');
   const cls=attr?.initializer&&ts.isStringLiteral(attr.initializer)?attr.initializer.text:'';
   let name=({button:cls.includes('icon-button')?'IconButton':'Button',input:'Input',textarea:'TextArea',select:'Select'})[tag];
   if(tag==='span'&&cls==='badge')name='Badge';
   if(['section','article','div'].includes(tag)&&/\bcard\b/.test(cls))name='Card';
   if(name){
    components.add(name);let replacement=name;
    if(name==='Card')replacement+=` as="${tag}"`;
    if(tag==='button'&&!opening.attributes.properties.some(p=>ts.isJsxAttribute(p)&&p.name.getText()==='type')){
     let parent=n.parent;while(parent&&!((ts.isJsxElement(parent)&&parent.openingElement.tagName.getText()==='form')))parent=parent.parent;
     if(parent)replacement+=' type="submit"';
    }
    changes.push([opening.tagName.getStart(source),opening.tagName.end,replacement]);
    if(ts.isJsxElement(n))changes.push([n.closingElement.tagName.getStart(source),n.closingElement.tagName.end,name]);
   }
  }ts.forEachChild(n,visit);
 }visit(source);
 const groups=new Map();for(const name of components){const folder=atomPaths[name];if(!groups.has(folder))groups.set(folder,[]);groups.get(folder).push(name);}
 return [...groups].map(([folder,names])=>`import {${names.join(',')}} from '${relative(file,`src/views/atoms/${folder}/${folder}.tsx`)}';`).join('\n')+'\n'+edits(text,changes);
}

// Models contain schemas and pure domain operations. Adapters keep database/service details.
const recordSource=originals['model.ts'];const split=recordSource.indexOf('const suggestionSense');
write(modules.model,recordSource.slice(0,split));
write('src/models/assistant/suggestions.ts',`import {z} from 'zod';\nimport {kinds,newId,newRecord,parseRecord,validateRelationships,type Entry,type LibraryRecord} from '../library/records';\nconst text=z.string().max(20000);const required=text.trim().min(1);\n`+recordSource.slice(split));
for(const name of ['db','search','backup','sync','ai'])write(modules[name],rewriteImports(originals[`${name}.ts`],modules[name]));

// Feature hooks own state/operations; page components receive only their view models.
const featureList=[['Assistant','assistant'],['Editor','editor'],['Settings','settings'],['Reports','reports'],['Pronunciation','pronunciation']];
for(const [name,folder] of featureList){
 const original=originals[`${name}.tsx`];const fn=functionOf(original,name);const type=fn.parameters[0].type.getText();
 const options=namesOf(fn.parameters[0].name);const returned=fn.body.statements.find(ts.isReturnStatement);const pre=fn.body.statements.filter(n=>n.pos<returned.pos);
 let jsx=returned.expression.getText();let logic=pre.map(s=>s.getText()).join('\n');
 const newFunctions=[];
 // Nontrivial inline IO/validation handlers belong to the controller as well.
 const jsxSource=parse(`const view=${jsx};`),hoist=[];
 function walk(n){if(ts.isJsxAttribute(n)&&n.initializer&&ts.isJsxExpression(n.initializer)&&n.initializer.expression){const expr=n.initializer.expression;const body=expr.getText();let action;
  if(name==='Reports'&&n.name.getText()==='onChange'&&body.includes('f.size>50_000_000'))action=['onFileChange','React.ChangeEventHandler<HTMLInputElement>'];
  if(name==='Settings'&&n.name.getText()==='onSubmit')action=['saveConnection','React.FormEventHandler<HTMLFormElement>'];
  if(name==='Settings'&&n.name.getText()==='onClick'&&body.includes('const chosen=parseRecord'))action=['saveMergedVersion','(c:Conflict)=>void'];
  if(action){const [id,type]=action;newFunctions.push(type.startsWith('(')?`const ${id}:${type}=(c)=>{${body.slice(body.indexOf('{')+1,-1)}};`:`const ${id}:${type}=${body};`);hoist.push([expr.getStart(jsxSource)-11,expr.end-11,type.startsWith('(')?`()=>${id}(c)`:id]);}
 }ts.forEachChild(n,walk);}walk(jsxSource);jsx=edits(jsx,hoist);
 logic+='\n'+newFunctions.join('\n');
 if(name==='Assistant')logic=logic.replace(/\bchat\(/g,'assistant.chat(');
 if(name==='Settings'){
  logic=logic.replace(/\btestConnection\(/g,'sync.testConnection(').replace(/\bresolveConflict\(/g,'repository.resolveConflict(').replace("!!localStorage.getItem('lexicon.ai-key')",'!!preferences.readRememberedKey()');
  const from="const response=await fetch('https://api.mistral.ai/v1/models'";const at=logic.indexOf(from),end=logic.indexOf("notify('Mistral accepted",at);if(at>=0)logic=logic.slice(0,at)+'await assistant.testKey(keyDraft);'+logic.slice(end);
 }
 if(name==='Reports'){
  const at=logic.indexOf('const url=URL.createObjectURL'),end=logic.indexOf("notify('Backup downloaded",at);
  if(at>=0)logic=logic.slice(0,at)+"files.downloadText(content,`lexicon-backup-${new Date().toISOString().slice(0,10)}.json`);"+logic.slice(end);
 }
 const localNames=[...bindings(pre),...newFunctions.map(f=>f.match(/const (\w+)/)[1])];
 const needed=[...new Set([...options,...localNames])].filter(n=>used(jsx,n));
 const hook=`use${name}Controller`;const controllerFile=`src/controllers/${folder}/${hook}.ts`;
 const originalImports=importsOf(original).replace(/export type Conflict[^\n]*/g,'');
 const extra=name==='Settings'?"import type {Conflict} from '../../models/library/LibraryRepository';":'';
 let controller=`${rewriteImports(originalImports,controllerFile)}\n${extra}\nimport {useServices} from '../servicesContext';\nexport type ${name}Options=${type};\nexport function ${hook}(options:${name}Options){\nconst {${options.join(',')}}=options;\nconst {assistant,repository,sync,preferences,files}=useServices();\n${logic}\nreturn {${needed.join(',')}};\n}\nexport type ${name}ViewModel=ReturnType<typeof ${hook}>;\n`;
 // Field is exclusively a presentation primitive, never a controller dependency.
 controller=controller.replace(/^import \{Field\}[^\n]*\n/gm,'');
 write(controllerFile,controller);
 const pageFile=`src/views/${name==='Pronunciation'?'organisms':'pages'}/${folder}/${name}${name==='Pronunciation'?'':'Page'}.tsx`;
 let page=`${rewriteImports(importsOf(original),pageFile)}\nimport type {${name}ViewModel} from '${relative(pageFile,controllerFile)}';\n${name==='Settings'?"import type {Conflict} from '../../../models/library/LibraryRepository';":''}\nexport function ${name}${name==='Pronunciation'?'View':'Page'}({${needed.join(',')}}:${name}ViewModel){return ${jsx};}\n`;
 // Database validation and service errors are handled by the hook, not imported by the view.
 page=page.replace(/^import .* from ['"][^'"]*infrastructure[^'"]*['"];?\n/gm,'');
 write(pageFile,atomic(page,pageFile));
 const screenFile=`src/app/screens/${name}${name==='Pronunciation'?'Control':'Screen'}.tsx`;
 write(screenFile,`import {${hook},type ${name}Options} from '${relative(screenFile,controllerFile)}';\nimport {${name}${name==='Pronunciation'?'View':'Page'}} from '${relative(screenFile,pageFile)}';\nexport function ${name}(props:${name}Options){const viewModel=${hook}(props);return <${name}${name==='Pronunciation'?'View':'Page'} {...viewModel}/>;}\n${name==='Settings'?"export type {Conflict} from '../../models/library/LibraryRepository';":''}`);
}

// Extract application-level views at the existing conditional boundaries.
const app=originals['App.tsx'],appFn=functionOf(app,'App');const appReturn=appFn.body.statements.find(ts.isReturnStatement).expression;
let routeExpression;function findMain(n){if(ts.isJsxElement(n)&&n.openingElement.tagName.getText()==='main')routeExpression=n.children.find(c=>ts.isJsxExpression(c)&&c.expression&&ts.isConditionalExpression(c.expression))?.expression;ts.forEachChild(n,findMain);}findMain(appReturn);
const routeBranches=[];let current=routeExpression;while(ts.isConditionalExpression(current)){routeBranches.push({test:current.condition.getText(),yes:current.whenTrue});current=current.whenFalse;}
const library=current;const trash=routeBranches.find(b=>b.test==="page==='trash'").yes;const detail=routeBranches.find(b=>b.test==="page==='entry'").yes;
const pageFragments=[['Library',library],['Trash',trash],['EntryDetail',detail]];
const appBindings=[...bindings(appFn.body.statements.filter(n=>!ts.isReturnStatement(n))),'newRecord','labelOf','kinds'];
const pure=['newRecord','labelOf','kinds'];
const replacements=[];
for(const [name,node] of pageFragments){
 const file=`src/views/pages/${name==='EntryDetail'?'entry-detail':name.toLowerCase()}/${name}Page.tsx`;
 const needed=appBindings.filter(n=>!pure.includes(n)&&used(node.getText(),n));
 let jsx=node.getText().replace(/<Pronunciation entry=\{detail\} notify=\{notify\}\/>/g,'{pronunciation}');
 if(name==='EntryDetail')needed.push('pronunciation');
 const types=needed.filter(n=>n!=='pronunciation');
 let source=`${rewriteImports(importsOf(app),file)}\nimport type {ReactNode} from 'react';\nimport type {AppViewModel} from '../../../controllers/app/useAppController';\nexport type ${name}PageProps=Pick<AppViewModel,${types.map(n=>`'${n}'`).join('|')}>${name==='EntryDetail'?' & {pronunciation:ReactNode}':''};\nexport function ${name}Page({${needed.join(',')}}:${name}PageProps){return ${jsx};}\n`;
 source=source.replace(/^import .* from ['"][^'"]*(?:infrastructure|app\/screens)[^'"]*['"];?\n/gm,'');
 write(file,atomic(source,file));
 const callProps=types.map(n=>`${n}={${n}}`).join(' ')+(name==='EntryDetail'?' pronunciation={detail?.type===\'entry\'?<Pronunciation entry={detail} notify={notify}/>:null}':'');
 replacements.push([node.getStart(),node.end,`<${name}Page ${callProps}/>`]);
}
// Keep route wiring in the app composition layer. Shell/chrome is extracted below.
let rootJsx=edits(app,replacements);rootJsx=functionOf(rootJsx,'App').body.statements.find(ts.isReturnStatement).expression.getText();
let composition=`${rewriteImports(importsOf(app),'src/app/AppView.tsx')}\nimport type {AppViewModel} from '../controllers/app/useAppController';\nimport {LibraryPage} from '../views/pages/library/LibraryPage';\nimport {TrashPage} from '../views/pages/trash/TrashPage';\nimport {EntryDetailPage} from '../views/pages/entry-detail/EntryDetailPage';\nimport {TrashDialog} from '../views/organisms/TrashDialog/TrashDialog';\nexport function AppView(controller:AppViewModel){const {${appBindings.filter(n=>!pure.includes(n)&&used(rootJsx,n)&&!['entryLinks','exampleCard'].includes(n)).join(',')}}=controller;return ${rootJsx};}\n`;
composition=composition.replace(/^import .* from ['"][^'"]*infrastructure[^'"]*['"];?\n/gm,'');
write('src/app/AppView.tsx',atomic(composition,'src/app/AppView.tsx'));
const highlight=functionOf(app,'Highlight').getText().replace('function Highlight','export function Highlight');
write('src/views/atoms/Highlight/Highlight.tsx',highlight);
const dialog=functionOf(app,'TrashDialog').getText().replace('function TrashDialog','export function TrashDialog');
write('src/views/organisms/TrashDialog/TrashDialog.tsx',atomic(`import {useEffect,useRef} from 'react';\nimport {labelOf,type LibraryRecord} from '../../../models/library/records';\n${dialog}`,'src/views/organisms/TrashDialog/TrashDialog.tsx'));
const links=appFn.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='entryLinks');
const example=appFn.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='exampleCard');
write('src/views/organisms/ExampleCard/ExampleCard.tsx',atomic(`import {ArrowRight,Link as LinkIcon} from 'lucide-react';\nimport {Highlight} from '../../atoms/Highlight/Highlight';\nimport {labelOf,type LibraryRecord,type Example} from '../../../models/library/records';\nexport function ExampleCard({record:d,records,onNavigate:navigate,terms=[],reason}:{record:Example;records:LibraryRecord[];onNavigate:(path:string)=>void;terms?:string[];reason?:string}){\n${links.getText()}\n${example.body.statements.find(ts.isReturnStatement).getText()}\n}`,'src/views/organisms/ExampleCard/ExampleCard.tsx'));

// Tests move with their responsibility and keep testing the actual production adapters.
for(const [old,file] of [['core.test.ts','src/tests/integration/library.test.ts'],['api.test.ts','src/tests/integration/mistral.test.ts'],['ui.test.tsx','src/tests/integration/userFlows.test.tsx']])write(file,rewriteImports(originals[old],file));
write('src/tests/setup.ts',originals['test-setup.ts']);write('src/tests/doubles/pwa.ts',originals['test-sw.ts']);

// Split CSS by ownership, preserving responsive overrides last in the import order.
const css=postcss.parse(originals['styles.css']);
const buckets={tokens:[],base:[],utilities:[],atoms:[],molecules:[],organisms:[],templates:[],library:[],detail:[],editor:[],settings:[],reports:[],assistant:[],responsive:[]};
for(const node of css.nodes){let bucket='base';const s=node.selector||'';
 if(node.type==='atrule')bucket='responsive';
 else if(s===':root')bucket='tokens';
 else if(/sidebar|brand|workspace|app-shell|topbar|mobile-nav|mobile-brand|sidebar-foot/.test(s))bucket='templates';
 else if(/entry-hero|sense-number|\.sense |definition|usage|form-pill/.test(s))bucket='detail';
 else if(/entry-card|term-button|sense-preview|search-box|filters|results-summary|result-group|library-foot/.test(s))bucket='library';
 else if(/editor|link-row/.test(s))bucket='editor';
 else if(/stats|conflict|version/.test(s)&&!/report-stats/.test(s))bucket='settings';
 else if(/report-stats|\.stat|review-row|bar-row|import-list/.test(s))bucket='reports';
 else if(/chat|message|suggestion|chip/.test(s))bucket='assistant';
 else if(/\.card|\.example|sentence|match-reason|modal|toast|update-banner/.test(s))bucket='organisms';
 else if(/field|check|notice/.test(s))bucket='molecules';
 else if(/button|input|textarea|select|badge|\.tag|count|form-tag|mark/.test(s))bucket='atoms';
 else if(/row|spread|stack|compact|end|wrap|grid|two|three|muted|small|accent|danger|warning|preserve|sr-only|skip-link|eyebrow|\.dot|ipa|translation|code|empty|page-intro/.test(s))bucket='utilities';
 buckets[bucket].push(node.toString());
}
const cssPaths={tokens:'src/views/styles/tokens.css',base:'src/views/styles/base.css',utilities:'src/views/styles/utilities.css',atoms:'src/views/atoms/controls.css',molecules:'src/views/molecules/form-feedback.css',organisms:'src/views/organisms/records-feedback.css',templates:'src/views/templates/AppShell/AppShell.css',library:'src/views/pages/library/LibraryPage.css',detail:'src/views/pages/entry-detail/EntryDetailPage.css',editor:'src/views/pages/editor/EditorPage.css',settings:'src/views/pages/settings/SettingsPage.css',reports:'src/views/pages/reports/ReportsPage.css',assistant:'src/views/pages/assistant/AssistantPage.css',responsive:'src/views/styles/responsive.css'};
for(const [bucket,file] of Object.entries(cssPaths))write(file,buckets[bucket].join('\n'));
write('src/views/organisms/TrashDialog/TrashDialog.css',originals['dialog.css']);
write('src/views/styles/index.css',Object.values(cssPaths).map(file=>`@import '${path.posix.relative('src/views/styles',file)}';`).join('\n')+"\n@import '../organisms/TrashDialog/TrashDialog.css';\n");

// Remove only the original source files this script has replaced.
for(const filename of Object.keys(originals))if(filename!=='main.tsx')fs.unlinkSync(`src/${filename}`);
console.log('MVC modules, feature view/controller pairs, atomic primitives imports, styles and relocated tests generated.');
