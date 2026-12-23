import type {Conflict} from '../library/LibraryRepository';
export type SyncSettings={endpoint:string;username:string;password:string;automatic:boolean};
export type SyncState='Not configured'|'Offline / unreachable'|'Syncing'|'Up to date'|'Failed'|'Conflict requiring attention'|'Local changes pending';
export const emptySync:SyncSettings={endpoint:'',username:'',password:'',automatic:false};
export function validateEndpoint(endpoint:string,appProtocol:string){
  const u=new URL(endpoint);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname==='/'||u.pathname.endsWith('/'))throw new Error('Enter an HTTP(S) database URL without embedded credentials, query, or trailing slash.');
  if(appProtocol==='https:'&&u.protocol==='http:')throw new Error('HTTPS apps cannot sync to plain HTTP CouchDB. Configure trusted HTTPS on your home server and exact-origin CORS.');
  return u.href;
}
export const connectionHelp='Connection failed. Check that the home computer is on and reachable, credentials and database permissions are correct, HTTPS is trusted, and CouchDB CORS allows this exact app origin. Browser network restrictions may block private-network access. Local use remains available.';
export interface SyncGateway {testConnection(settings:SyncSettings):Promise<void>;synchronize(settings:SyncSettings):Promise<{conflicts:Conflict[]}>;}
