import {useState} from 'react';
import {Sparkles,Send,Check,ArrowRight} from 'lucide-react';
import {parseSuggestions} from '../../models/assistant/suggestions';
import type {Message} from '../../models/assistant/AssistantGateway';
import {materializeSuggestions,type Suggestions} from '../../models/assistant/suggestions';
import {type Entry,type LibraryRecord} from '../../models/library/records';


import {useServices} from '../servicesContext';
export type AssistantOptions={records:LibraryRecord[];apiKey:string;model:string;onSave:(d:LibraryRecord[])=>Promise<void>;onSettings:()=>void;notify:(m:string)=>void;contextId:string;setContextId:(id:string)=>void};
export function useAssistantController(options:AssistantOptions){
const {records,apiKey,model,onSave,onSettings,notify,contextId,setContextId}=options;
const {assistant,repository,sync,preferences,files}=useServices();
const [messages,setMessages]=useState<Message[]>([]);
const [input,setInput]=useState('');
const [busy,setBusy]=useState(false);
const [error,setError]=useState('');
const [raw,setRaw]=useState('');
const [preview,setPreview]=useState<Suggestions>();
const [selected,setSelected]=useState<string[]>([]);
const context=records.find((d):d is Entry=>d.type==='entry'&&d._id===contextId&&!d.trashed);
async function send(structured=false){
    if(busy)return;const user=input.trim();if(!user&&!messages.length){setError('Enter a language question or a request for suggestions.');return;}
    setBusy(true);setError('');const conversation:Message[]=[...messages,...(user?[{role:'user' as const,content:user}]:[])];
    try{const response=await assistant.chat(apiKey,model,structured?[...conversation,{role:'user',content:'Prepare useful study material from this conversation for my lexicon. Return the required JSON.'}]:conversation,context,structured);
      if(structured){setRaw(response);setPreview(undefined);setSelected([]);try{const p=parseSuggestions(response);setPreview(p);}catch{setError('The AI output did not match the library schema. Edit the JSON below and validate it, or try preparing again. Nothing has been saved.');}}
      else {setMessages([...conversation,{role:'assistant',content:response}]);setInput('');}
    }catch(e){setError(e instanceof Error?e.message:'AI request failed.');}finally{setBusy(false);}
  }
function validate(){try{setPreview(parseSuggestions(raw));setSelected([]);setError('');notify('Validated. Select the items you want to save.');}catch(e){setPreview(undefined);setError(e instanceof Error?e.message:'Invalid JSON.');}}
function toggle(id:string){setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);}
async function save(){if(!preview||!selected.length)return;setBusy(true);try{
    const data={entries:preview.entries.filter((_,i)=>selected.includes(`entry-${i}`)),examples:preview.examples.filter((_,i)=>selected.includes(`example-${i}`))};
    const docs=materializeSuggestions(data);
    if(context)for(const d of docs)if(d.type==='entry')d.related.push({entryId:context._id,relation:'related'});
    await onSave(docs);setPreview(undefined);setRaw('');setSelected([]);notify(`${docs.length} records saved locally as AI-generated and unverified.`);
  }catch(e){setError(e instanceof Error?e.message:'Could not save. Some earlier items may have been saved; inspect your library before retrying.');}finally{setBusy(false);}}

function changeContext(id:string){setContextId(id);setMessages([]);setRaw('');setPreview(undefined);}
function changeStructuredOutput(value:string){setRaw(value);setPreview(undefined);setSelected([]);}
return {changeContext,changeStructuredOutput,records,apiKey,model,onSettings,contextId,setContextId,messages,setMessages,input,setInput,busy,error,raw,setRaw,preview,setPreview,selected,setSelected,context,send,validate,toggle,save};
}
export type AssistantViewModel=ReturnType<typeof useAssistantController>;
