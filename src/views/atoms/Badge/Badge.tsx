import type {HTMLAttributes} from 'react';
export function Badge({className='',...props}:HTMLAttributes<HTMLSpanElement>){return <span className={['badge',...className.split(/\s+/).filter(c=>c&&c!=='badge')].join(' ')} {...props}/>;}
