import { ArrowLeft,RotateCcw,Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppViewModel } from '../../../controllers/app/useAppController';
import '../../../i18n/index';
import { labelOf } from '../../../models/library/records';
import { Badge } from '../../atoms/Badge/Badge';
import { Button } from '../../atoms/Button/Button';
import { Card } from '../../atoms/Card/Card';
export type TrashPageProps=Pick<AppViewModel,'records'|'filter'|'navigate'|'page'|'trash'>;
export function TrashPage({records,navigate,trash}:TrashPageProps){const {t}=useTranslation('trash');return <div className="stack"><Button className="subtle" onClick={()=>navigate('/library')}><ArrowLeft size={16}/>{t("backToLibrary")}</Button><div className="page-intro"><p className="eyebrow">{t("notLostJustSetAside")}</p><h2>{t("yourTrash")}</h2><p className="muted">{t("deletedRecordsRetainTheirIdsAndRelationshipsRestoreAnEntry")}</p></div>{records.filter(d=>d.trashed).map(d=><Card as="div" className="card row spread" key={d._id}><div><Badge className="badge">{t(`types.${d.type==='entry'?d.kind:'example'}`,{ns:'common'})}</Badge><h3>{labelOf(d)}</h3></div><Button onClick={()=>void trash(d,true)}><RotateCcw size={16}/>{t("restore")}</Button></Card>)}{!records.some(d=>d.trashed)&&<div className="empty"><Trash2 size={30}/><h3>{t("nothingInTrash")}</h3></div>}</div>;}
