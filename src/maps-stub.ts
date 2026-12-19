// Still a demo placeholder. Never insert untrusted labels as HTML.
export function mountPlaceListMap(el:any,opts:any,onError?:any){
  if(el){
    const div=document.createElement('div');
    div.style.cssText='padding:24px;text-align:center';
    div.textContent='🗺 '+(opts?.places||[]).map((p:any)=>p.label||p.query||'').join(' · ');
    el.replaceChildren(div);
  }
  return {destroy(){el?.replaceChildren();}};
}
export function mapsDirectionsUrl(p:any){return 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(p.label||(p.lat+','+p.lng));}
