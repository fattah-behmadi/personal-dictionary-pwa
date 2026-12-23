import {createContext,useContext,type ReactNode} from 'react';
import type {LibraryRepository} from '../models/library/LibraryRepository';
import type {SyncGateway} from '../models/sync/SyncGateway';
import type {AssistantGateway} from '../models/assistant/AssistantGateway';
import type {DevicePreferences} from '../models/device/DevicePreferences';
import type {FileGateway,SpeechGateway} from '../models/device/BrowserServices';
export interface AppServices {repository:LibraryRepository;sync:SyncGateway;assistant:AssistantGateway;preferences:DevicePreferences;files:FileGateway;speech:SpeechGateway;}
const ServicesContext=createContext<AppServices|null>(null);
export function ServicesProvider({services,children}:{services:AppServices;children:ReactNode}){return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;}
export function useServices(){const services=useContext(ServicesContext);if(!services)throw new Error('Controllers must be rendered inside ServicesProvider.');return services;}
