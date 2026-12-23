export function Highlight({text,terms}:{text:string;terms:string[]}){
  if(!terms.length)return <>{text}</>;
  const escaped=[...terms].sort((a,b)=>b.length-a.length).filter(t=>t.trim()).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  if(!escaped.length)return <>{text}</>;
  const re=new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${escaped.join('|')})(?![\\p{L}\\p{M}\\p{N}])`,'giu');
  const pieces:React.ReactNode[]=[];let cursor=0;for(const m of text.matchAll(re)){pieces.push(text.slice(cursor,m.index),<mark key={m.index}>{m[0]}</mark>);cursor=m.index!+m[0].length;}pieces.push(text.slice(cursor));return <>{pieces}</>;
}