import {Button} from '../../atoms/Button/Button';
import {useEffect,useRef} from 'react';
import {labelOf,type LibraryRecord} from '../../../models/library/records';
export function TrashDialog({record,onCancel,onConfirm}:{record:LibraryRecord;onCancel:()=>void;onConfirm:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="modal card stack" aria-labelledby="delete-title" onCancel={e=>{e.preventDefault();onCancel();}}><h3 id="delete-title">Move to trash?</h3><p>“{labelOf(record)}” will be hidden from search. Linked entries, senses, and examples are preserved. You can restore it later.</p><div className="row end"><Button autoFocus onClick={onCancel}>Cancel</Button><Button className="primary" onClick={onConfirm}>Move to trash</Button></div></dialog>;
}