import {useSettingsController,type SettingsOptions} from '../../controllers/settings/useSettingsController';
import {SettingsPage} from '../../views/pages/settings/SettingsPage';
export function Settings(props:SettingsOptions){const viewModel=useSettingsController(props);return <SettingsPage {...viewModel}/>;}
export type {Conflict} from '../../models/library/LibraryRepository';