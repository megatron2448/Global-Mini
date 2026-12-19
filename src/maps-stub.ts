export function mountPlaceListMap(el:any,opts:any,onError?:any){ if(el){el.innerHTML='<div style="padding:24px;text-align:center">🗺 '+(opts?.places||[]).map((p:any)=>p.label||p.query||'').join(' · ')+'</div>';} return {destroy(){}}; }
export function mapsDirectionsUrl(p:any){ return 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(p.label||(p.lat+','+p.lng)); }
