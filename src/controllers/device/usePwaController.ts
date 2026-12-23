import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';
import '../../i18n/index';
export function usePwaController(notify:(message:string)=>void){const {t}=useTranslation('common');
  const registration=useRef<ServiceWorkerRegistration|undefined>(undefined);
  const {needRefresh:[updateReady],offlineReady:[offlineReady],updateServiceWorker}=useRegisterSW({onRegisteredSW:(_url,r)=>{registration.current=r;},onRegisterError:()=>notify(t("offlineAppShellRegistrationFailedCheckYourBrowserSettingsRecords"))});
  async function checkUpdate(){try{if(!registration.current){notify(t("softwareUpdateChecksAreAvailableInTheProductionPwaBuild"));return;}await registration.current.update();notify(t("softwareUpdateCheckCompletedAnyAvailableUpdateWillAppearIn"));}catch{notify(t("couldNotCheckForSoftwareUpdatesCheckYourInternetConnection"));}}
  return {updateReady,offlineReady,checkUpdate,installUpdate:()=>void updateServiceWorker(true)};
}
