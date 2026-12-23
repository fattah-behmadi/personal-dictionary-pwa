import {useCallback,useEffect,useState} from 'react';
export function useNavigationController(){
  const [route,setRoute]=useState(()=>location.hash.slice(1)||'/library');
  useEffect(()=>{const changed=()=>setRoute(location.hash.slice(1)||'/library');window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed);},[]);
  const navigate=useCallback((path:string)=>{location.hash=path;setRoute(path);window.scrollTo(0,0);},[]);
  let recordId='';try{recordId=decodeURIComponent(route.split('/')[2]||'');}catch{/* Invalid hand-edited URLs render record-not-found. */}
  function focusContent(){document.getElementById('main')?.focus();}
  return {route,navigate,page:route.split('/')[1]||'library',recordId,focusContent};
}
