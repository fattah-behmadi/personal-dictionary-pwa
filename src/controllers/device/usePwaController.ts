import {useRef} from 'react';
import {useRegisterSW} from 'virtual:pwa-register/react';
export function usePwaController(notify:(message:string)=>void){
  const registration=useRef<ServiceWorkerRegistration|undefined>(undefined);
  const {needRefresh:[updateReady],offlineReady:[offlineReady],updateServiceWorker}=useRegisterSW({onRegisteredSW:(_url,r)=>{registration.current=r;},onRegisterError:()=>notify('Offline app-shell registration failed. Check your browser settings; records still save locally.')});
  async function checkUpdate(){try{if(!registration.current){notify('Software update checks are available in the production PWA build.');return;}await registration.current.update();notify('Software update check completed. Any available update will appear in the update banner.');}catch{notify('Could not check for software updates. Check your internet connection.');}}
  return {updateReady,offlineReady,checkUpdate,installUpdate:()=>void updateServiceWorker(true)};
}
