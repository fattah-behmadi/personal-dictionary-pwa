import {Button} from '../../atoms/Button/Button';
import {Card} from '../../atoms/Card/Card';
import {Badge} from '../../atoms/Badge/Badge';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useRegisterSW} from 'virtual:pwa-register/react';
import {BookOpen,Search,Sparkles,BarChart3,RefreshCw,Plus,ArrowLeft,ArrowRight,Pencil,Trash2,Check,Link as LinkIcon,Upload,CloudOff,X,RotateCcw} from 'lucide-react';
import {newRecord,labelOf,type LibraryRecord,type Entry,type Example,kinds} from '../../../models/library/records';
import {LibrarySearch} from '../../../models/library/LibrarySearch';
import {Field} from '../../molecules/FormField/FormField';
import type {ReactNode} from 'react';
import type {AppViewModel} from '../../../controllers/app/useAppController';
export type TrashPageProps=Pick<AppViewModel,'records'|'filter'|'navigate'|'page'|'trash'>;
export function TrashPage({records,filter,navigate,page,trash}:TrashPageProps){return <div className="stack"><Button className="subtle" onClick={()=>navigate('/library')}><ArrowLeft size={16}/>Back to library</Button><div className="page-intro"><p className="eyebrow">NOT LOST, JUST SET ASIDE</p><h2>Your trash</h2><p className="muted">Deleted records retain their IDs and relationships. Restore an entry and its examples separately as needed.</p></div>{records.filter(d=>d.trashed).map(d=><Card as="div" className="card row spread" key={d._id}><div><Badge className="badge">{d.type==='entry'?d.kind:'example'}</Badge><h3>{labelOf(d)}</h3></div><Button onClick={()=>void trash(d,true)}><RotateCcw size={16}/>Restore</Button></Card>)}{!records.some(d=>d.trashed)&&<div className="empty"><Trash2 size={30}/><h3>Nothing in trash</h3></div>}</div>;}
