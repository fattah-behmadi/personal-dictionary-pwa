import {useMemo,useState} from 'react';
import {LibrarySearch} from '../../models/library/LibrarySearch';
import type {LibraryRecord} from '../../models/library/records';
export function useLibrarySearch(records:LibraryRecord[]){
  const [query,setQuery]=useState('');const [filter,setFilter]=useState('all');const [tag,setTag]=useState('');const [pos,setPos]=useState('');
  const index=useMemo(()=>new LibrarySearch(records),[records]);
  const results=useMemo(()=>index.search(query,filter).filter(({doc})=>(!tag||doc.tags.includes(tag))&&(!pos||(doc.type==='entry'&&doc.senses.some(s=>s.pos===pos)))),[index,query,filter,tag,pos]);
  function clearFilters(){setQuery('');setFilter('all');setTag('');setPos('');}
  return {query,setQuery,filter,setFilter,tag,setTag,pos,setPos,results,clearFilters};
}
