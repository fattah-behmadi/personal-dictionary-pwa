import {useEffect,useState} from 'react';
import {useServices} from '../servicesContext';
export function useDeviceController(){
  const {preferences}=useServices();const [apiKey,setApiKeyState]=useState(()=>preferences.readRememberedKey());const [model,setModelState]=useState(()=>preferences.readModel());const [online,setOnline]=useState(navigator.onLine);
  useEffect(()=>{const changed=()=>setOnline(navigator.onLine);window.addEventListener('online',changed);window.addEventListener('offline',changed);return()=>{window.removeEventListener('online',changed);window.removeEventListener('offline',changed);};},[]);
  function setApiKey(key:string,remember:boolean){preferences.saveKey(key,remember);setApiKeyState(key);}
  function setModel(value:string){preferences.saveModel(value);setModelState(value);}
  return {apiKey,setApiKey,model,setModel,online};
}
