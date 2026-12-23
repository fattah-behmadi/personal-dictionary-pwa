import type {Entry} from '../library/records';
export type Message={role:'user'|'assistant';content:string};
export interface AssistantGateway {
  chat(key:string,model:string,messages:Message[],context?:Entry,structured?:boolean):Promise<string>;
  testKey(key:string):Promise<void>;
}
