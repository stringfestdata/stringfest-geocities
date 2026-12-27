(() => {
  const form=$('sign'), book=$('guestbook'), endpoint=form.action;
  const status=$('bookStatus'), privacy=$('privacy'), fields=$('write');
  const local=location.hostname!=='geocities.stringfestanalytics.com';
  const seen='paradise-guestbook-seen';
  let page=1,request=0,key='',sending=false,ready=false;
  const noteElement=({name,note,date})=>{
    const el=document.createElement('p'),author=document.createElement('b');
    el.className='entry'; author.textContent=name; el.append(author);
    if(date&&Number.isFinite(Date.parse(date))){
      const when=document.createElement('time'); when.dateTime=date;
      when.textContent=new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
      el.append(when);
    }
    el.append(document.createElement('br'),document.createTextNode(note));
    return el;
  };
  // Browser-only entries from the original page are never uploaded.
  try{
    const past=JSON.parse(localStorage.getItem('stringfest_guestbook_1')||'[]');
    if(Array.isArray(past))for(const pair of past.slice(-8)) {
      if(!Array.isArray(pair)||pair.length!==2||!pair.every(x=>typeof x==='string'))continue;
      $('oldEntries').prepend(noteElement({name:pair[0],note:pair[1]}));
      $('privateBook').hidden=false;
    }
  }catch{}
  function receipt() {
    if(page!==1||!key)return;
    let fresh=true;
    try{
      fresh=localStorage.getItem(seen)!==key;
      if(book.open)localStorage.setItem(seen,key);
    }catch{}
    const flag=fresh&&!book.open;
    $('newMail').hidden=!flag;book.classList.toggle('unread',flag);
  }
  async function check(which=1){
    const ticket=++request;
    $('reloadBook').disabled=true;
    status.textContent='Checking the mailbox...';
    try{
      const response=await fetch(endpoint+'?page='+which,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(ticket!==request)return;
      if(!Array.isArray(data.entries)||typeof data.more!=='boolean')throw Error();
      const entries=data.entries.filter(x=>typeof x?.name==='string'&&typeof x?.note==='string');
      if(!entries.length&&which>1){return check(1)}
      page=which;
      $('entries').replaceChildren(...entries.map(noteElement));
      if(page===1){
        key=entries.length?entries[0].date+'|'+entries.length:'';
        if(!key){$('newMail').hidden=true;book.classList.remove('unread')}
      }
      receipt();
      $('older').hidden=!data.more;$('newer').hidden=page===1;
      status.textContent=entries.length?(data.more||page>1?'Page '+page:''):'No signatures yet. Be the first to sign!';
      ready=!local;
      if(local)privacy.textContent='Open the live guestbook to sign.';
    }catch{
      if(ticket!==request)return;
      status.textContent='The mailbox is offline. Try Check mail again in a minute.';
      ready=false;
    }finally{
      if(ticket===request){$('reloadBook').disabled=false;fields.disabled=sending||!ready}
    }
  }
  $('newer').onclick=()=>check(page-1);
  $('older').onclick=()=>check(page+1);
  $('reloadBook').onclick=()=>check(1);
  book.addEventListener('toggle',()=>{if(book.open){receipt();check(1)}});
  if(location.hash==='#guestbook')book.open=true;
  window.addEventListener('hashchange',()=>{if(location.hash==='#guestbook')book.open=true});
  const problem={plain:'Please remove links, contact information or angle brackets.',wait:'A note may already be waiting. Please try again later.',length:'Check your screen name and enter a message up to 240 characters.',fields:'Enter a screen name and message, then check the sharing box.'};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(sending||!ready||local)return;
    const body=new URLSearchParams(new FormData(form));
    for(const k of ['name','note'])body.set(k,body.get(k).trim());
    if(!body.get('name')||!body.get('note')){privacy.textContent=problem.fields;return}
    sending=true;fields.disabled=true;privacy.textContent='Sending your note to George...';
    try{
      const r=await fetch(endpoint,{method:'POST',body,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});
      const result=await r.json();
      if(r.status===201&&result.status==='pending'){
        form.reset();privacy.textContent='Thanks for signing! Your note is waiting for George to review.';
      }else privacy.textContent=problem[result.error]||'Your note could not be saved. Please try again later.';
    }catch{privacy.textContent='Delivery could not be confirmed. Your text is still here.'}
    finally{sending=false;fields.disabled=!ready}
  };
  if(!book.open)check();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sending&&page===1)check()});
  setInterval(()=>{if(!document.hidden&&!sending&&page===1)check()},300000);
})();

