// @vitest-environment jsdom
import { cleanup,render,screen,waitFor,within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { afterEach,beforeAll,describe,expect,it,vi } from 'vitest';
import App from '../../app/App';
import { createAppServices } from '../../app/createAppServices';
import { Assistant as AssistantScreen } from '../../app/screens/AssistantScreen';
import { ServicesProvider } from '../../controllers/servicesContext';
import { db,readLibrary } from '../../infrastructure/persistence/pouchLibraryRepository';
function Assistant(props:ComponentProps<typeof AssistantScreen>){return <ServicesProvider services={createAppServices()}><AssistantScreen {...props}/></ServicesProvider>;}
beforeAll(()=>{
  Object.defineProperty(window,'scrollTo',{value:()=>{},configurable:true});
  HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
describe('working user flows',()=>{
 it('creates an entry and linked example, reloads the UI, searches and restores from trash',async()=>{
   const user=userEvent.setup();location.hash='/library';render(<App services={createAppServices({seedSamples:false})}/>);
   await screen.findByText('Your lexicon starts here');
   await user.click(screen.getByRole('button',{name:'Add your first entry'}));
   await user.type(screen.getByRole('textbox',{name:'Headword or title *'}),'take');
   await user.type(screen.getByRole('textbox',{name:'Tags (comma separated)'}),'core, travel');
   await user.click(screen.getByRole('button',{name:'Add sense'}));
   await user.type(screen.getByRole('textbox',{name:'English definition'}),'To carry something');
   await user.type(screen.getByRole('textbox',{name:'Persian meaning'}),'بردن');
   await user.click(screen.getAllByRole('button',{name:'Save on this device'})[0]);
   await screen.findByRole('heading',{name:'take'});
   const saved=(await readLibrary()).records.find(d=>d.type==='entry');expect(saved?.tags).toEqual(['core','travel']);
   await user.click(screen.getAllByRole('button',{name:'Add example'})[0]);
   await user.type(screen.getByRole('textbox',{name:'English sentence *'}),'Take an umbrella with you.');
   await user.click(screen.getAllByRole('button',{name:'Save on this device'})[0]);
   await screen.findByRole('heading',{name:'Example information'});
   cleanup();location.hash='/library';render(<App services={createAppServices({seedSamples:false})}/>);
   const search=await screen.findByRole('searchbox',{name:'Search your local library'});
   await user.type(search,'take');
   await screen.findByText('02 · LINKED EXAMPLES');
   expect(screen.getByText((_,element)=>element?.tagName==='P'&&element.textContent==='Take an umbrella with you.')).toBeTruthy();
   await user.click(screen.getByRole('button',{name:'Open entry'}));
   await screen.findByRole('heading',{name:'take'});
   await user.click(screen.getByRole('button',{name:'Move record to trash'}));
   const dialog=await screen.findByRole('dialog',{name:'Move to trash?'});
   await user.click(within(dialog).getByRole('button',{name:'Move to trash'}));
   await waitFor(async()=>expect((await db.get(saved!._id)).trashed).toBe(true));
   await user.click(await screen.findByRole('button',{name:'Undo'}));
   await waitFor(async()=>expect((await db.get(saved!._id)).trashed).toBe(false));
 },15000);
 it('keeps AI proposals unsaved until selection and explicit confirmation',async()=>{
   const proposal={entries:[{kind:'idiom',term:'take a rain check',notes:'',tags:[],senses:[{pos:'idiom',definition:'To postpone an invitation',persian:'',usage:''}],forms:[],ipaUK:'',ipaUS:'',examples:[]}],examples:[]};
   vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(proposal)}}]}),{status:200,headers:{'Content-Type':'application/json'}}));
   const onSave=vi.fn().mockResolvedValue(undefined);const user=userEvent.setup();
   render(<Assistant records={[]} apiKey="test-only-key" model="test-model" onSave={onSave} onSettings={()=>{}} notify={()=>{}} contextId="" setContextId={()=>{}}/>);
   await user.type(screen.getByRole('textbox',{name:'Your message'}),'Suggest an idiom');
   await user.click(screen.getByRole('button',{name:'Prepare to save'}));
   await screen.findByText('take a rain check');expect(onSave).not.toHaveBeenCalled();
   const confirm=screen.getByRole('button',{name:/Confirm & save/});expect((confirm as HTMLButtonElement).disabled).toBe(true);
   await user.click(screen.getByRole('checkbox'));expect(onSave).not.toHaveBeenCalled();
   await user.click(confirm);await waitFor(()=>expect(onSave).toHaveBeenCalledTimes(1));
   expect(onSave.mock.calls[0][0][0]).toMatchObject({aiGenerated:true,verified:false});
 });
});
