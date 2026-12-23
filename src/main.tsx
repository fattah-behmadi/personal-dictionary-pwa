import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-500.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/vazirmatn/arabic-700.css';
import { Component,StrictMode,type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { i18n } from './i18n';
import './views/styles/index.css';
const t=i18n.getFixedT(null,'common');
class Boundary extends Component<{children:ReactNode},{error:boolean}>{
  state={error:false};
  static getDerivedStateFromError(){return {error:true};}
  render(){return this.state.error?<main className="empty"><h1>{t("lexiconCouldNotOpen")}</h1><p>{t("checkThatBrowserStorageIsEnabledAndThereIsFree")}</p><button onClick={()=>location.reload()}>{t("reloadApp")}</button></main>:this.props.children;}
}
createRoot(document.getElementById('root')!).render(<StrictMode><Boundary><App/></Boundary></StrictMode>);
