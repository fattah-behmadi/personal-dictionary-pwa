import {Component,StrictMode,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import App from './App';
import './styles.css';
import './dialog.css';
class Boundary extends Component<{children:ReactNode},{error:boolean}>{
  state={error:false};
  static getDerivedStateFromError(){return {error:true};}
  render(){return this.state.error?<main className="empty"><h1>Lexicon could not open</h1><p>Check that browser storage is enabled and there is free space, then reload. Your existing database has not been erased.</p><button onClick={()=>location.reload()}>Reload app</button></main>:this.props.children;}
}
createRoot(document.getElementById('root')!).render(<StrictMode><Boundary><App/></Boundary></StrictMode>);
