import {useEffect,useState} from 'react';
import {Volume2} from 'lucide-react';
import type {Entry} from '../../models/library/records';

import {useServices} from '../servicesContext';
export type PronunciationOptions={entry:Entry;notify:(m:string)=>void};
export function usePronunciationController(options:PronunciationOptions){
const {entry,notify}=options;
const {speech}=useServices();
const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]);
const [region,setRegion]=useState('en-GB');
const [voice,setVoice]=useState('');
const supported=speech.isSupported();
useEffect(()=>{if(!supported)return;const load=()=>setVoices(speech.getVoices());load();return speech.subscribe(load);},[supported,speech]);
const available=voices.filter(v=>v.lang.toLowerCase()===region.toLowerCase());
const selected=available.find(v=>v.voiceURI===voice)||available[0];
const offline=navigator.onLine===false;
function speak(){if(!supported||!selected)return;if(offline&&!selected.localService){notify('This voice requires internet. Select a local voice or reconnect.');return;}speech.speak(entry.term,region,selected,()=>notify('Pronunciation is unavailable from this voice. Try another voice.'));}

return {entry,notify,region,setRegion,voice,setVoice,supported,available,selected,offline,speak};
}
export type PronunciationViewModel=ReturnType<typeof usePronunciationController>;
