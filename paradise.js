'use strict';
const $=id=>document.getElementById(id);
$('pause').hidden=false;
const pause=$('pause'),trail=$('trail');
function quiet(on){document.body.classList.toggle('quiet',on);pause.textContent=on?'Resume motion':'Pause motion';pause.setAttribute('aria-pressed',String(on));trail.replaceChildren()}
let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
try { const pref=sessionStorage.getItem('paradiseMotion'); if(pref)reduced=pref==='pause' } catch {}
quiet(reduced);
pause.onclick=()=>{
  const off=!document.body.classList.contains('quiet');
  quiet(off);
  try {sessionStorage.setItem('paradiseMotion',off?'pause':'play')} catch {}
};
window.addEventListener('pageshow',e=>{
  if(e.persisted)try{const p=sessionStorage.getItem('paradiseMotion'); if(p)quiet(p==='pause')}catch{}
});
const sayings=['I ♥ EXCEL!','=SUM(FUN)','CTRL + S!'];let points=[],last=0,next=0;
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||document.body.classList.contains('quiet')||performance.now()-last<12)return;
 last=performance.now();const words=sayings[Math.floor(last/6500)%sayings.length];
 points.unshift([e.clientX,e.clientY]);points.length=Math.min(40,points.length);
 if(trail.textContent!==words){trail.replaceChildren();for(const letter of words){const c=document.createElement('span');c.textContent=letter;trail.append(c)}}
 const dir=e.clientX>innerWidth/2?-1:1;
 Array.from(trail.children).forEach((c,i)=>{const j=dir===1?i:words.length-i-1,p=points[Math.min(j*2,points.length-1)],x=e.clientX*.66+p[0]*.34+dir*(16+j*13),y=e.clientY*.62+p[1]*.38+Math.sin(j*.7+last/160)*6+(e.clientY>innerHeight-70?-40:19);c.style.transform='translate('+x+'px,'+y+'px)';c.style.opacity=1});
 clearTimeout(next);next=setTimeout(()=>{for(const c of trail.children)c.style.opacity=0;points=[]},850);
});
document.documentElement.addEventListener('mouseleave',()=>trail.replaceChildren());
if ($('subject')) {
  const subject=$('subject');
  const entries=[...document.querySelectorAll('.route')];
  const showRoute=()=>entries.forEach((entry,i)=>{entry.hidden=i!==subject.selectedIndex});
  subject.hidden=subject.labels[0].hidden=false;
  subject.addEventListener('change',showRoute);
  window.addEventListener('pageshow',showRoute);
  showRoute();
}
