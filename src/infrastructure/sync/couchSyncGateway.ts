import PouchDB from 'pouchdb-browser';
import {db,getConflicts} from '../persistence/pouchLibraryRepository';
import {validateEndpoint,type SyncSettings,type SyncGateway} from '../../models/sync/SyncGateway';
import type {LibraryDB} from '../persistence/pouchLibraryRepository';
export {validateEndpoint} from '../../models/sync/SyncGateway';
export function remoteDatabase(settings:SyncSettings){
  const endpoint=validateEndpoint(settings.endpoint,location.protocol);
  return new PouchDB(endpoint,{skip_setup:true,auth:{username:settings.username,password:settings.password},fetch:(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(20000)})});
}
export async function testConnection(settings:SyncSettings){const remote=remoteDatabase(settings);try{await remote.info();}finally{await remote.close();}}
export async function synchronize(settings:SyncSettings,database:LibraryDB=db){
  const remote=remoteDatabase(settings);
  try{
    const result=await database.sync(remote,{live:false,retry:false,filter:doc=>doc._deleted||doc.type==='entry'||doc.type==='example'});
    if(!result.push||!result.pull||result.push.errors.length||result.pull.errors.length||result.push.status==='aborting'||result.pull.status==='aborting')throw new Error('Some records were denied. Check database permissions; changes remain local.');
    return {conflicts:await getConflicts(database)};
  }finally{await remote.close();}
}

export function createCouchSyncGateway(database:LibraryDB=db):SyncGateway{return {testConnection,synchronize:settings=>synchronize(settings,database)};}
