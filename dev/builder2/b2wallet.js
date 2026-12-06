/* Runner Builder: Nuyen and Karma, quick fixes from any page (2026-12-05; the player: "can you make it so that nyuen can be added
   without have to complete a session? ... a log of resources spent, gained or given ... small, out of the way ... records it as a
   user entry without asking why but should be able to take a note from the player if they choose to add one later").
   A small button at the end of the tab row (runners in play) opens a side panel: add to or take off nuyen on hand, Good Karma and the
   Karma Pool at once, each change logged as "Your entry" with an optional note added later and an Undo. Typing straight into the
   totals boxes (After the session) is logged the same way. The tools never award Karma (R-08): the player types what the GM gives.
   Nuyen entries share the nuyen log (S.nyLog, by:'you'); Karma entries go to S.kLog ({d,t,k:'gk'|'kp',f,df,note,by}). */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(+n||0).toLocaleString('en-US');
const W={open:false,note:null,all:false,msg:''};
const today=()=>{const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const RES=[['ny','Nuyen on hand','nuyen'],['gk','Good Karma','Good Karma'],['kp','Karma Pool','Karma Pool']];
const FIELD={ny:'nuyenNow',gk:'kEarned',kp:'kPoolBonus'};
const on=()=>!!S.established;
function kLog(){if(!Array.isArray(S.kLog)) S.kLog=[]; return S.kLog;}
function nyLog(){if(!Array.isArray(S.nyLog)) S.nyLog=[]; return S.nyLog;}
function now(k){try{return k==='ny'?(+S.nuyenNow||0):k==='gk'?karmaAvail():sheetStats().kpool;}catch(e){return 0;}}
// one change: the total moves now, and the log keeps it as your entry
function apply(k,amt){amt=Math.round(+amt||0); if(!amt) return false; const t=Date.now(), d=today();
  if(k==='ny'){S.nuyenNow=(+S.nuyenNow||0)+amt; nyLog().push({d,t,amt,note:'',by:'you'});}
  else {const f=FIELD[k]; S[f]=(+S[f]||0)+amt; kLog().push({d,t,k,f,df:amt,note:'',by:'you'});}
  return true;}
// the log, newest first: nuyen and Karma together
function entries(){const L=[]; nyLog().forEach((e,i)=>L.push({id:'ny:'+i,k:'ny',e,amt:+e.amt||0,t:+e.t||Date.parse(e.d||'')||0,i}));
  kLog().forEach((e,i)=>L.push({id:'k:'+i,k:e.k,e,amt:e.f==='kSpent'?-(+e.df||0):(+e.df||0),t:+e.t||Date.parse(e.d||'')||0,i}));
  return L.sort((a,b)=>b.t-a.t||b.i-a.i);}
function lab(k){return k==='ny'?'Nuyen':k==='gk'?'Good Karma':k==='kp'?'Karma Pool':k;}
function amtTxt(x){const s=x.amt<0?'−':'+'; return x.k==='ny'?s+fmt(Math.abs(x.amt))+'¥':s+Math.abs(x.amt);}
function btnHTML(){const n=+S.nuyenNow||0; return `<span class="walb-n">${fmt(n)}¥</span><span class="walb-k">Karma ${now('gk')}</span><span class="walb-l">Nuyen and Karma</span>`;}
function panelHTML(){const L=entries(), show=W.all?L:L.slice(0,8);
  return `<div class="b2h"><h3 id="b2walH">Nuyen and Karma</h3><button type="button" class="ghost" data-wal="x">Close</button></div>
   <p class="note">Quick fixes on the fly. Each change goes in the log below as your entry: undo it there, or add a note later.</p>
   ${RES.map(([k,l,w])=>`<div class="walr"><span><b>${l}</b><small>${k==='ny'?fmt(now(k))+'¥':now(k)}${k==='gk'?' to spend':''}</small></span><span class="walc"><button type="button" class="ghost" data-wal="minus" data-k="${k}" aria-label="Take off ${w}">−</button><input type="number" min="0" step="1" inputmode="numeric" data-walamt="${k}" aria-label="${w} to add or take off" placeholder="0"><button type="button" class="ghost" data-wal="plus" data-k="${k}" aria-label="Add ${w}">+</button></span></div>`).join('')}
   <p class="note walmsg" role="status">${esc(W.msg)}</p>
   <h4>Log</h4>${L.length?`<div class="wall">${show.map(x=>{const e=x.e, mine=e.by==='you', editing=W.note===x.id;
     return `<div class="walrow"><div><span class="mono small">${esc(e.d||'')}</span> <b>${lab(x.k)} ${amtTxt(x)}</b><small>${editing?'':esc(e.note||(mine?'Your entry':''))}</small>
       ${editing?`<input type="text" maxlength="80" data-walnote="${x.id}" value="${esc(e.note||'')}" placeholder="What it was for" aria-label="Note for this entry">`:''}</div>
       <span class="walbtn">${editing?`<button type="button" class="ghost" data-wal="notedone" data-i="${x.id}">Done</button>`:`<button type="button" class="ghost" data-wal="note" data-i="${x.id}">${e.note?'Edit note':'Add a note'}</button>`}${mine?`<button type="button" class="ghost" data-wal="undo" data-i="${x.id}" aria-label="Undo this entry">Undo</button>`:''}</span></div>`;}).join('')}</div>
     ${L.length>8?`<button type="button" class="ghost" data-wal="all">${W.all?'Show the newest 8':'Show all '+L.length}</button>`:''}
     <p class="note">Purchases, sales and sessions are undone where they were made (the Marketplace’s History, Build, After the session).</p>`:'<p class="note">Nothing logged yet.</p>'}`;}
function draw(){const b=$('b2wal'); if(b){b.hidden=!on(); b.innerHTML=btnHTML(); b.setAttribute('aria-expanded',W.open?'true':'false');}
  const P=$('b2walp'), sc=$('b2walScrim'); if(!P) return; if(!on()) W.open=false;
  P.hidden=!W.open; if(sc) sc.hidden=!W.open; document.body.classList.toggle('b2walon',W.open); if(!W.open) return;
  const a=document.activeElement, keep=a&&P.contains(a)?(a.dataset.walamt?'[data-walamt="'+a.dataset.walamt+'"]':a.dataset.walnote?'[data-walnote="'+a.dataset.walnote+'"]':a.dataset.wal?'[data-wal="'+a.dataset.wal+'"]'+(a.dataset.k?'[data-k="'+a.dataset.k+'"]':'')+(a.dataset.i?'[data-i="'+a.dataset.i+'"]':''):null):null;
  P.querySelector('.walin').innerHTML=panelHTML(); if(keep){const f=P.querySelector(keep); if(f) f.focus({preventScroll:true});}}
function open(){W.open=true; W.msg=''; draw(); const f=document.querySelector('#b2walp [data-walamt="ny"]'); if(f) f.focus({preventScroll:true});}
function close(){if(!W.open) return; W.open=false; W.note=null; draw(); const b=$('b2wal'); if(b) b.focus({preventScroll:true});}
function act(a,t){
  if(a==='x') return close();
  if(a==='plus'||a==='minus'){const k=t.dataset.k, i=document.querySelector(`#b2walp [data-walamt="${k}"]`), n=Math.abs(Math.round(+(i&&i.value)||0));
    if(!n){W.msg='Type an amount first.'; draw(); if(i) i.focus(); return;}
    apply(k,a==='plus'?n:-n); W.msg=(k==='ny'?`${a==='plus'?'Added':'Took off'} ${fmt(n)}¥.`:k==='gk'?`${a==='plus'?'Added':'Took off'} ${n} Good Karma.`:`${a==='plus'?'Added '+n+' to':'Took '+n+' off'} the Karma Pool.`)+' Logged as your entry.'; render(); const j=document.querySelector(`#b2walp [data-walamt="${k}"]`); if(j){j.value=''; j.focus({preventScroll:true});} return;}
  if(a==='undo'){const [s,ix]=String(t.dataset.i).split(':'), i=+ix;
    if(s==='ny'){const e=nyLog()[i]; if(!e||e.by!=='you') return; S.nuyenNow=(+S.nuyenNow||0)-(+e.amt||0); nyLog().splice(i,1); W.msg='Undone: nuyen '+(e.amt<0?'−':'+')+fmt(Math.abs(e.amt))+'¥.';}
    else {const e=kLog()[i]; if(!e||e.by!=='you') return; S[e.f]=(+S[e.f]||0)-(+e.df||0); kLog().splice(i,1); W.msg='Undone: '+lab(e.k)+' change.';}
    W.note=null; render(); return;}
  if(a==='note'){W.note=t.dataset.i; draw(); const f=document.querySelector(`#b2walp [data-walnote="${W.note}"]`); if(f) f.focus(); return;}
  if(a==='notedone'){W.note=null; render(); return;}
  if(a==='all'){W.all=!W.all; draw(); return;}}
function setNote(id,v){const [s,ix]=String(id).split(':'), L=s==='ny'?nyLog():kLog(), e=L[+ix]; if(e) e.note=String(v||'').trim().slice(0,80);}
// typing straight into a totals box (After the session) is logged too: the change, as your entry
const OLD={};
document.addEventListener('focusin',e=>{const t=e.target; if(t&&['nuyenNow','kEarned','kSpent','kPoolBonus'].includes(t.id)) OLD[t.id]=t.value===''?0:+t.value;},true);
document.addEventListener('change',e=>{const t=e.target; if(!t||!['nuyenNow','kEarned','kSpent','kPoolBonus'].includes(t.id)||!(t.id in OLD)||!on()) return;
  const was=OLD[t.id], nw=t.value===''?0:+t.value, df=Math.round(nw-was); delete OLD[t.id]; if(!df) return; const d=today(), tm=Date.now();
  if(t.id==='nuyenNow') nyLog().push({d,t:tm,amt:df,note:'',by:'you'});
  else kLog().push({d,t:tm,k:t.id==='kPoolBonus'?'kp':'gk',f:t.id,df,note:'',by:'you'});
  OLD[t.id]=nw; if(typeof rerenderSoon==='function') rerenderSoon(t); else render();});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#b2wal,#b2walScrim,#b2walp [data-wal]'); if(!t) return;
  if(t.id==='b2wal') return W.open?close():open(); if(t.id==='b2walScrim') return close(); act(t.dataset.wal,t);});
document.addEventListener('keydown',e=>{if(!W.open) return; const t=e.target;
  if(e.key==='Escape'){e.preventDefault(); if(W.note){W.note=null; draw(); return;} return close();}
  if(e.key==='Enter'&&t&&t.dataset){if(t.dataset.walnote){e.preventDefault(); setNote(t.dataset.walnote,t.value); W.note=null; render(); return;}
    if(t.dataset.walamt){e.preventDefault(); act('plus',{dataset:{k:t.dataset.walamt}});}}},true);
document.addEventListener('input',e=>{const t=e.target; if(t&&t.dataset&&t.dataset.walnote) setNote(t.dataset.walnote,t.value);});
function mount(){if($('b2wal')) return; const nav=document.querySelector('nav.jump'); if(!nav) return;
  const b=document.createElement('button'); b.type='button'; b.id='b2wal'; b.className='ghost'; b.setAttribute('aria-haspopup','dialog'); b.setAttribute('aria-controls','b2walp'); b.title='Nuyen and Karma: quick fixes and the log'; b.setAttribute('aria-label','Nuyen and Karma: quick fixes and the log'); nav.appendChild(b);
  const sc=document.createElement('div'); sc.id='b2walScrim'; sc.hidden=true; document.body.appendChild(sc);
  const P=document.createElement('aside'); P.id='b2walp'; P.hidden=true; P.setAttribute('role','dialog'); P.setAttribute('aria-labelledby','b2walH'); P.innerHTML='<div class="walin"></div>'; document.body.appendChild(P);}
{const _r=render; render=function(){_r.apply(this,arguments); try{mount(); draw();}catch(err){console.error(err);}};}
window.SR2WAL={open,close,apply,entries,state:W};
})();
