import {X} from 'lucide-react';
import {Button,IconButton} from '../../atoms/Button/Button';
export function Toast({message,onDismiss,onUndo}:{message:string;onDismiss:()=>void;onUndo?:()=>void}){
 return <div className="toast" role="status"><span>{message}</span>{onUndo&&<Button onClick={onUndo}>Undo</Button>}<IconButton aria-label="Dismiss message" onClick={onDismiss}><X size={17}/></IconButton></div>;
}
