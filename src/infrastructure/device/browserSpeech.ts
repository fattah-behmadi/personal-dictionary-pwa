import type {SpeechGateway} from '../../models/device/BrowserServices';
export const browserSpeech:SpeechGateway={
  isSupported:()=> 'speechSynthesis' in window,
  getVoices:()=> 'speechSynthesis' in window?speechSynthesis.getVoices():[],
  subscribe(onChange){if(!('speechSynthesis' in window))return()=>{};speechSynthesis.addEventListener('voiceschanged',onChange);return()=>speechSynthesis.removeEventListener('voiceschanged',onChange);},
  speak(text,language,voice,onError){const utterance=new SpeechSynthesisUtterance(text);utterance.lang=language;utterance.voice=voice;utterance.onerror=onError;speechSynthesis.cancel();speechSynthesis.speak(utterance);},
};
