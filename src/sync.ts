import PouchDB from 'pouchdb-browser';
import {db,getConflicts} from './db';
export type SyncSettings={endpoint:string;username:string;password:string;automatic:boolean};
export type SyncState='Not configured'|'Offline / unreachable'|'Syncing'|'Up to date'|'Failed'|'Conflict requiring attention'|'Local changes pending';
export const emptySync:SyncSettings={endpoint:'',username:'',password:'',automatic:false};
export function validateEndpoint(endpoint:string,appProtocol=location.protocol){
  const u=new URL(endpoint);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname==='/'||u.pathname.endsWith('/'))throw new Error('Enter an HTTP(S) database URL without embedded credentials, query, or trailing slash.');
  if(appProtocol==='https:'&&u.protocol==='http:')throw new Error('HTTPS apps cannot sync to plain HTTP CouchDB. Configure trusted HTTPS on your home server and exact-origin CORS.');
  return u.href;
}
export function remoteDatabase(settings:SyncSettings){
  const endpoint=validateEndpoint(settings.endpoint);
  return new PouchDB(endpoint,{skip_setup:true,auth:{username:settings.username,password:settings.password},fetch:(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(20000)})});
}
export async function testConnection(settings:SyncSettings){const remote=remoteDatabase(settings);try{await remote.info();}finally{await remote.close();}}
export async function synchronize(settings:SyncSettings){
  const remote=remoteDatabase(settings);
  try{
    const result=await db.sync(remote,{live:false,retry:false,filter:doc=>doc._deleted||doc.type==='entry'||doc.type==='example'});
    if(!result.push||!result.pull||result.push.errors.length||result.pull.errors.length||result.push.status==='aborting'||result.pull.status==='aborting')throw new Error('Some records were denied. Check database permissions; changes remain local.');
    return {conflicts:await getConflicts()};
  }finally{await remote.close();}
}
export const connectionHelp='Connection failed. Check that the home computer is on and reachable, credentials and database permissions are correct, HTTPS is trusted, and CouchDB CORS allows this exact app origin. Browser network restrictions may block private-network access. Local use remains available.';
