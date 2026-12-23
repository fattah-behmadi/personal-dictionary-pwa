import type {ReactNode} from 'react';
import {BookOpen,Search,Sparkles,BarChart3,RefreshCw,Plus,Check} from 'lucide-react';
import {Button} from '../../atoms/Button/Button';
import {Badge} from '../../atoms/Badge/Badge';
import type {SyncState} from '../../../models/sync/SyncGateway';
const navigation=[{id:'library',label:'Library & search',short:'Library',icon:Search},{id:'assistant',label:'Mistral AI assistant',short:'AI assistant',icon:Sparkles},{id:'reports',label:'Reports & backup',short:'Reports',icon:BarChart3},{id:'settings',label:'Sync & settings',short:'Settings',icon:RefreshCw}];
export interface AppShellProps {children:ReactNode;title:string;selectedNavigation:string;online:boolean;hasSync:boolean;status:SyncState;pending:boolean;conflictCount:number;onCreateEntry:()=>void;onSkipToContent:()=>void;}
export function AppShell({children,title,selectedNavigation,online,hasSync,status,pending,conflictCount,onCreateEntry,onSkipToContent}:AppShellProps){
  return <div className="app-shell"><a className="skip-link" href="#main" onClick={e=>{e.preventDefault();onSkipToContent();}}>Skip to content</a>
    <aside className="sidebar"><a href="#/library" className="brand"><BookOpen size={27}/><div><strong>Personal Lexicon</strong><small>ENGLISH, IN YOUR WORDS</small></div></a><nav aria-label="Main navigation">{navigation.map(n=><a key={n.id} href={`#/${n.id}`} aria-current={selectedNavigation===n.id?'page':undefined}><n.icon size={19}/><span>{n.label}</span>{n.id==='settings'&&conflictCount>0&&<b className="count">{conflictCount}</b>}</a>)}</nav><div className="sidebar-bottom"><div className="local-card"><div className="row"><span className={`dot ${online?'green':''}`}/><strong>{online?'Local library ready':'Working offline'}</strong></div><p>{hasSync?status:'Sync is not configured.'}</p><small>{pending?'Changes since last sync':'All records are on this device'}</small></div><p className="sidebar-foot">A place for every word<br/>you want to keep.</p></div></aside>
    <div className="workspace"><header className="topbar"><div className="row"><BookOpen className="mobile-brand accent" size={23}/><h1>{title}</h1><Badge className="desktop-status"><Check size={12}/>Local-first library</Badge></div><Button variant="primary" onClick={onCreateEntry}><Plus size={17}/><span>Add entry</span></Button></header><main id="main" tabIndex={-1}>{children}</main></div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{navigation.map(n=><a key={n.id} href={`#/${n.id}`} aria-current={selectedNavigation===n.id?'page':undefined}><n.icon size={20}/><span>{n.short}</span></a>)}</nav>
  </div>;
}
