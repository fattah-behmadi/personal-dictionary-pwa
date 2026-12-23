import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import '../../../i18n/index';
import { translateMessage } from '../../../i18n/messages';
import { Button,IconButton } from '../../atoms/Button/Button';
export function Toast({message,onDismiss,onUndo}:{message:string;onDismiss:()=>void;onUndo?:()=>void}){const {t}=useTranslation('common');
 return <div className="toast" role="status"><span>{translateMessage(message)}</span>{onUndo&&<Button onClick={onUndo}>{t("undo")}</Button>}<IconButton aria-label={t("dismissMessage")} onClick={onDismiss}><X size={17}/></IconButton></div>;
}
