import type {HTMLAttributes} from 'react';
export type CardProps=HTMLAttributes<HTMLElement> & {as?:'div'|'article'|'section'};
export function Card({as:Element='section',className='',...props}:CardProps){
  return <Element className={['card',...className.split(/\s+/).filter(c=>c&&c!=='card')].join(' ')} {...props}/>;
}
