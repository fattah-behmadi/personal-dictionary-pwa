import { BarChart3,BookOpen,Check,Plus,RefreshCw,Search,Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import '../../../i18n/index';
import type { SyncState } from '../../../models/sync/SyncGateway';
import { Badge } from '../../atoms/Badge/Badge';
import { Button } from '../../atoms/Button/Button';
import { LanguageSwitcher } from '../../molecules/LanguageSwitcher/LanguageSwitcher';

export interface AppShellProps {children:ReactNode;title:string;selectedNavigation:string;online:boolean;hasSync:boolean;status:SyncState;pending:boolean;conflictCount:number;onCreateEntry:()=>void;onSkipToContent:()=>void;}
export function AppShell({children,title,selectedNavigation,online,hasSync,status,pending,conflictCount,onCreateEntry,onSkipToContent}:AppShellProps){const {t}=useTranslation('common');const navigation=[{id:'library',label:t("librarySearch"),short:t("library"),icon:Search},{id:'assistant',label:t("mistralAiAssistant"),short:t("aiAssistant"),icon:Sparkles},{id:'reports',label:t("reportsBackup"),short:t("reports"),icon:BarChart3},{id:'settings',label:t("syncSettings"),short:t("settings"),icon:RefreshCw}];
  return <div className="app-shell"><a className="skip-link" href="#main" onClick={e=>{e.preventDefault();onSkipToContent();}}>{t("skipToContent")}</a>
    <aside className="sidebar"><a href="#/library" className="brand"><BookOpen size={27}/><div><strong>{t("personalLexicon")}</strong><small>{t("englishInYourWords")}</small></div></a><nav aria-label={t("mainNavigation")}>{navigation.map(n=><a key={n.id} href={`#/${n.id}`} aria-current={selectedNavigation===n.id?'page':undefined}><n.icon size={19}/><span>{n.label}</span>{n.id==='settings'&&conflictCount>0&&<b className="count">{conflictCount}</b>}</a>)}</nav><div className="sidebar-bottom"><div className="local-card"><div className="row"><span className={`dot ${online?'green':''}`}/><strong>{online?t("localLibraryReady"):t("workingOffline")}</strong></div><p>{hasSync?t(`sync.${status}`):t("syncIsNotConfigured")}</p><small>{pending?t("changesSinceLastSync"):t("allRecordsAreOnThisDevice")}</small></div><p className="sidebar-foot">{t("aPlaceForEveryWord")}<br/>{t("youWantToKeep")}</p></div></aside>
    <div className="workspace"><header className="topbar"><div className="row"><BookOpen className="mobile-brand accent" size={23}/><h1>{title}</h1><Badge className="desktop-status"><Check size={12}/>{t("localFirstLibrary")}</Badge></div><div className="topbar-actions"><LanguageSwitcher/><Button variant="primary" onClick={onCreateEntry}><Plus size={17}/><span>{t("addEntry")}</span></Button></div></header><main id="main" tabIndex={-1}>{children}</main></div>
    <nav className="mobile-nav" aria-label={t("mobileNavigation")}>{navigation.map(n=><a key={n.id} href={`#/${n.id}`} aria-current={selectedNavigation===n.id?'page':undefined}><n.icon size={20}/><span>{n.short}</span></a>)}</nav>
  </div>;
}
