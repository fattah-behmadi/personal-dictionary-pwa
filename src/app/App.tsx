import {useState} from 'react';
import {ServicesProvider,type AppServices} from '../controllers/servicesContext';
import {useAppController} from '../controllers/app/useAppController';
import {createAppServices} from './createAppServices';
import {AppView} from './AppView';
function ControlledApplication(){const controller=useAppController();return <AppView {...controller}/>;}
export default function App({services}:{services?:AppServices}){
  const [resolvedServices]=useState(()=>services||createAppServices());
  return <ServicesProvider services={resolvedServices}><ControlledApplication/></ServicesProvider>;
}
