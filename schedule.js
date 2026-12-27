'use strict';
(() => {
  const get=id=>document.getElementById(id);
  const month=get('month'), zone=get('zone'), list=get('schedule'), more=get('more');
  const east='America/New_York';
  const local=Intl.DateTimeFormat().resolvedOptions().timeZone||east;
  const clock=()=>zone.value==='local'?local:east;
  const fmt=fields=>new Intl.DateTimeFormat('en-US',{timeZone:clock(),...fields});
  const official='https://stringfestanalytics.com/events/';
  const isListing=url=>typeof url==='string'&&/^https:\/\/www\.eventbrite\.com\/e\/[a-z0-9-]+-\d+$/i.test(url);
  const idOf=url=>url.split('-').pop();
  function prepare(rows) {
    const now=Date.now();
    return rows.filter(r=>isListing(r.url)&&typeof r.title==='string'&&r.title.trim()&&Date.parse(r.date)>now&&Date.parse(r.deadline)>now)
               .sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  }
  let dates=prepare(JSON.parse(get('upcoming').textContent)),limit=5;
  function paint() {
    const oldMonth=month.value, group=fmt({month:'long',year:'numeric'});
    const options=[...new Set(dates.map(r=>group.format(new Date(r.date))))];
    month.replaceChildren(new Option('All months',''),...options.map(label=>new Option(label,label)));
    month.value=options.includes(oldMonth)?oldMonth:'';
    const selected=dates.filter(r=>!month.value||month.value===group.format(new Date(r.date)));
    const d=fmt({month:'short',day:'numeric'}), t=fmt({hour:'numeric',minute:'2-digit',timeZoneName:'short'});
    const frag=document.createDocumentFragment();
    let heading;
    for (const event of selected.slice(0,limit)) {
      const start=new Date(event.date);
      const key=group.format(start);
      if(heading!==key){
        heading=key;
        const h=document.createElement('h3'); h.textContent=key;
        h.style.cssText='font:bold 16px Georgia,serif;margin:10px 0 6px';frag.append(h);
      }
      const row=document.createElement('div'),date=document.createElement('b'),time=document.createElement('time'),link=document.createElement('a');
      row.className='slot';date.textContent=d.format(start);
      time.dateTime=event.date;time.textContent=t.format(start);
      link.href=event.url;link.textContent=event.title;
      row.append(date,time,link);frag.append(row);
    }
    if(!selected.length){
      const p=document.createElement('p'),link=document.createElement('a');
      link.href=official;link.textContent='Check the full schedule for new dates.';
      p.append(link);frag.append(p);
    }
    list.replaceChildren(frag);
    more.hidden=limit>=selected.length;
    more.textContent=more.hidden?'Show more dates':'Show more dates ('+(selected.length-limit)+')';
    get('filters').hidden=!dates.length;
    get('filters').querySelector('label').hidden=options.length<=1;
  }
  month.onchange=zone.onchange=()=>{limit=5;paint()};
  more.onclick=()=>{limit+=5;paint()};
  paint();
  // Work with the same public event cards and the short listing used by Stringfest.
  // Never import WordPress scripts, embeds or markup into the live document.
  function upcoming(html) {
    const tpl=document.createElement('template');
    tpl.innerHTML=html;
    const cards=tpl.content.querySelectorAll('article.sf-event');
    const map=new Map();
    for(const card of cards) {
      const url=(card.querySelector('a.sf-register')?.getAttribute('href')||'').split('?')[0];
      if(!isListing(url))continue;
      const date=card.querySelector('time')?.dateTime;
      const closed=/closed|sold out|cancel/i.test(card.querySelector('.sf-status')?.textContent||'');
      map.set(idOf(url),{date,url,deadline:closed?'':card.dataset.deadline||date,title:card.querySelector('h2')?.textContent.trim()});
    }
    const match=html.match(/['"]sf-public-teasers['"]\)\s*,\s*rows\s*=\s*(\[\[.+?\]\])/s);
    if(match)try {
      for(const [date,title,url] of JSON.parse(match[1])){
        if(isListing(url)&&!map.has(idOf(url)))map.set(idOf(url),{date,title,url,deadline:date});
      }
    } catch { /* The full event cards still work if the short listing changes. */ }
    return map.size||tpl.content.querySelector('.sf-event-list')||/rows\s*=\s*\[\s*\]/.test(html)?prepare([...map.values()]):null;
  }
  const sync=get('sync'),button=get('refresh');
  let busy=false,live=false,last=0;
  const saved=JSON.parse(get('upcoming').textContent);
  function fallback() {
    if(!live)dates=prepare(saved);
    sync.textContent=live?'Refresh unavailable. Showing the last calendar check.':'Showing saved dates. Check the full schedule for changes.';
  }
  async function update() {
    if(busy)return;
    busy=true;button.disabled=true;last=Date.now();
    sync.textContent='Checking Stringfest...';
    try {
      const r=await fetch('https://stringfestanalytics.com/wp-json/wp/v2/pages/16609?_fields=content.rendered',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
      if(!r.ok)throw Error();
      const fresh=upcoming((await r.json()).content.rendered);
      if(!fresh)throw Error();
      dates=fresh;live=true;last=Date.now();
      sync.textContent='Checked Stringfest at '+new Date(last).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZoneName:'short'})+'.';
    }catch{fallback()}
    finally{
      busy=false;button.disabled=false;
      dates=prepare(dates);paint();
    }
  }
  button.hidden=false;button.onclick=update;
  update();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
  window.addEventListener('pageshow',e=>{if(e.persisted)update()});
  setInterval(()=>{
    const active=prepare(dates);if(active.length!==dates.length){dates=active;paint()}
    if(!document.hidden&&Date.now()-last>=15*60000)update();
  },60000);
})();
