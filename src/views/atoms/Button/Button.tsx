import type {ButtonHTMLAttributes} from 'react';

export type ButtonProps=ButtonHTMLAttributes<HTMLButtonElement> & {variant?:'default'|'primary'|'subtle'|'danger'};
/** Native semantics, including refs, keyboard behavior and disabled state. */
export function Button({type='button',variant='default',className='',...props}:ButtonProps){
  return <button type={type} className={[variant==='default'?'':variant,className].filter(Boolean).join(' ')} {...props}/>;
}
export function IconButton({'aria-label':label,className='',...props}:ButtonProps & {'aria-label':string}){
  return <Button aria-label={label} className={`icon-button ${className}`} {...props}/>;
}
