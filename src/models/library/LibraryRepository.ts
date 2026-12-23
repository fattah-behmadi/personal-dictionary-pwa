import type {LibraryRecord} from './records';
export interface Conflict {id:string;versions:LibraryRecord[];}
export interface LibrarySnapshot {records:LibraryRecord[];invalid:number;}
/** Controllers depend on this port, never on a PouchDB instance. */
export interface LibraryRepository {
  readLibrary():Promise<LibrarySnapshot>;
  saveRecord(record:LibraryRecord):Promise<LibraryRecord>;
  saveBatch(records:LibraryRecord[]):Promise<void>;
  getConflicts():Promise<Conflict[]>;
  resolveConflict(id:string,chosen:LibraryRecord,revisions:string[]):Promise<LibraryRecord>;
  subscribe(onChange:()=>void,onError:()=>void):()=>void;
}
