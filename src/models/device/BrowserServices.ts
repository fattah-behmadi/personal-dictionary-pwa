export interface FileGateway {downloadText(content:string,filename:string):void;}
export interface SpeechGateway {
  isSupported():boolean;
  getVoices():SpeechSynthesisVoice[];
  subscribe(onChange:()=>void):()=>void;
  speak(text:string,language:string,voice:SpeechSynthesisVoice,onError:()=>void):void;
}
