import { useEffect,useRef } from 'react';
import { useTranslation } from 'react-i18next';
import '../../../i18n/index';
import { labelOf,type LibraryRecord } from '../../../models/library/records';
import { Button } from '../../atoms/Button/Button';
export function TrashDialog({record,onCancel,onConfirm}:{record:LibraryRecord;onCancel:()=>void;onConfirm:()=>void}){const {t}=useTranslation('common');
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="modal card stack" aria-labelledby="delete-title" onCancel={e=>{e.preventDefault();onCancel();}}><h3 id="delete-title">{t("moveToTrashTitle")}</h3><p>{t("trashDescription",{label:labelOf(record)})}</p><div className="row end"><Button autoFocus onClick={onCancel}>{t("cancel")}</Button><Button className="primary" onClick={onConfirm}>{t("moveToTrash")}</Button></div></dialog>;
}