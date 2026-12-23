import { i18n } from '../../i18n/index';
const t=i18n.getFixedT(null,'common');
export function errorText(error:unknown){
  if(error&&typeof error==='object'&&'status' in error&&error.status===409)return t("thisRecordChangedInAnotherTabOrDeviceReopenIt");
  return error instanceof Error?error.message:t("operationFailedYourSavedLibraryRemainsOnThisDevice");
}
