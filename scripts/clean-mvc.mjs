import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const read=p=>fs.readFileSync(p,'utf8');const write=(p,s)=>fs.writeFileSync(p,s);
function update(p,fn){write(p,fn(read(p)));}
// Finish feature/view boundary wiring before compiler-based import cleanup.
update('src/app/AppView.tsx',s=>s.replace('const {','const {focusContent,').replace('<AppShell title=','<AppShell onSkipToContent={focusContent} title='));
update('src/controllers/assistant/useAssistantController.ts',s=>"import {useOnlineStatus} from '../device/useOnlineStatus';\n"+s.replace('const {assistant,repository,sync,preferences,files}=useServices();','const {assistant}=useServices();\nconst online=useOnlineStatus();').replace('return {changeContext,','return {online,changeContext,'));
update('src/views/pages/assistant/AssistantPage.tsx',s=>s.replace('AssistantPage({','AssistantPage({online,').replace(/navigator\.onLine/g,'online'));
update('src/controllers/device/useDeviceController.ts',s=>s.replace("import {useEffect,useState} from 'react';","import {useState} from 'react';\nimport {useOnlineStatus} from './useOnlineStatus';").replace('const [online,setOnline]=useState(navigator.onLine);','const online=useOnlineStatus();').replace(/  useEffect\(\(\)=>\{const changed=.*?\},\[\]\);\n/,''));
update('src/controllers/pronunciation/usePronunciationController.ts',s=>"import {useOnlineStatus} from '../device/useOnlineStatus';\n"+s.replace('const offline=navigator.onLine===false;','const offline=!useOnlineStatus();'));
// Generated ExampleCard's original return used its short argument name already.
// Prune generated, now-unused imports/destructured props using real TS symbols (not text matches).
function prune(){
 const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile).config;
 const parsed=ts.parseJsonConfigFileContent(config,ts.sys,process.cwd());
 const program=ts.createProgram(parsed.fileNames,parsed.options),checker=program.getTypeChecker();
 let total=0;
 for(const sf of program.getSourceFiles()){
  if(!sf.fileName.replaceAll('\\','/').startsWith(path.resolve('src').replaceAll('\\','/'))||sf.isDeclarationFile)continue;
  const counts=new Map();
  const symbolFor=n=>ts.isShorthandPropertyAssignment(n.parent)?checker.getShorthandAssignmentValueSymbol(n.parent):checker.getSymbolAtLocation(n);
  function count(n){if(ts.isImportDeclaration(n))return;if(ts.isIdentifier(n)){const symbol=symbolFor(n);if(symbol)counts.set(symbol,(counts.get(symbol)||0)+1);}ts.forEachChild(n,count);}count(sf);
  const changes=[];
  for(const imp of sf.statements.filter(ts.isImportDeclaration)){
   const clause=imp.importClause;if(!clause)continue;
   const named=clause.namedBindings;const defaultUsed=clause.name&&(counts.get(checker.getSymbolAtLocation(clause.name))||0)>0;
   let retained=[];if(named&&ts.isNamedImports(named))retained=named.elements.filter(n=>(counts.get(checker.getSymbolAtLocation(n.name))||0)>0);
   const namespaceUsed=named&&ts.isNamespaceImport(named)&&(counts.get(checker.getSymbolAtLocation(named.name))||0)>0;
   if(!defaultUsed&&!retained.length&&!namespaceUsed){changes.push([imp.getStart(sf),imp.end,'']);continue;}
   let bindings=[];if(defaultUsed)bindings.push(clause.name.getText(sf));if(retained.length)bindings.push(`{${retained.map(s=>s.getText(sf)).join(',')}}`);if(namespaceUsed)bindings.push(named.getText(sf));
   changes.push([imp.getStart(sf),imp.end,`import ${clause.isTypeOnly?'type ':''}${bindings.join(',')} from ${imp.moduleSpecifier.getText(sf)};`]);
  }
  function cleanBindings(n){
   if(ts.isObjectBindingPattern(n)&&!n.elements.some(e=>e.dotDotDotToken)){
    const retained=n.elements.filter(e=>(counts.get(checker.getSymbolAtLocation(e.name))||0)>1);
    if(retained.length!==n.elements.length)changes.push([n.getStart(sf),n.end,`{${retained.map(e=>e.getText(sf)).join(',')}}`]);
   }ts.forEachChild(n,cleanBindings);
  }cleanBindings(sf);
  let text=sf.getFullText();for(const [start,end,value] of changes.sort((a,b)=>b[0]-a[0]))text=text.slice(0,start)+value+text.slice(end);
  write(sf.fileName,text);total+=changes.length;
 }
 console.log(`Cleaned ${total} extracted imports/prop bindings using TypeScript symbols.`);
}
prune();
