import {Button} from '../../atoms/Button/Button';
import {Card} from '../../atoms/Card/Card';
import {Badge} from '../../atoms/Badge/Badge';
import {ArrowRight,Link as LinkIcon} from 'lucide-react';
import {Highlight} from '../../atoms/Highlight/Highlight';
import {labelOf,type LibraryRecord,type Example} from '../../../models/library/records';
export function ExampleCard({record:d,records,onNavigate:navigate,terms=[],reason}:{record:Example;records:LibraryRecord[];onNavigate:(path:string)=>void;terms?:string[];reason?:string}){
function entryLinks(example:Example){return <div className="row wrap small">{example.links.length?<><LinkIcon size={13}/>{example.links.map((l,i)=>{const entry=records.find(d=>d._id===l.entryId);const sense=entry?.type==='entry'?entry.senses.findIndex(s=>s.id===l.senseId):-1;return <Button className="text-button" key={i} onClick={()=>navigate(`/entry/${encodeURIComponent(l.entryId)}`)}>{entry?labelOf(entry):'Missing entry'}{entry?.trashed?' (in trash)':''}{sense>=0?` · sense ${sense+1}`:''}</Button>;})}</>:<span className="muted">Standalone example</span>}</div>;}
return <Card as="article" className="card example stack compact" key={d._id}>{reason&&<span className="match-reason">{reason}</span>}<div className="row spread"><Badge className="badge">{d.register||'example'}</Badge><Button className="subtle small" onClick={()=>navigate(`/entry/${encodeURIComponent(d._id)}`)}>Open <ArrowRight size={14}/></Button></div><p className="sentence"><Highlight text={d.text} terms={terms}/></p>{d.translation&&<p className="translation" dir="auto"><Highlight text={d.translation} terms={terms}/></p>}{entryLinks(d)}{!d.verified&&<span className="warning small">{d.aiGenerated?'AI-generated · ':''}Unverified</span>}</Card>;
}