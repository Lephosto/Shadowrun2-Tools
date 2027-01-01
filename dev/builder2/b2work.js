/* Runner Builder: the Workshop tab (2026-12-04; rulings T-26; doc "Runner Builder: what each page is for").
   It changes things the runner owns: fit, swap and remove parts on guns, armor, decks, drones and vehicles, implants with options and
   the cyber body. Each build-out is the item panel's own Build section, shown here at full width (the shop's workshop layout).
   Parts filter: On hand (parts the runner owns, fitted at no cost) or On hand + Marketplace (the full catalogue).
   Money only moves in the Marketplace: a new runner pays list price from Resources as parts are fitted (core p. 46), as before; for a
   runner in play, work that needs parts or options they don't own is planned here and goes on the Marketplace list when the host is
   closed (street price and availability there, core p. 184-185); it goes on the host when it's bought. Parts on hand fit at once. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(+n||0).toLocaleString('en-US');
const WK={gi:null,snap:null,msg:'',f:'hand'}; try{WK.f=localStorage.getItem('sr2-wk-f')==='all'?'all':'hand';}catch(e){}
const inPlay=()=>!!S.established&&!S.entering;
const GROUPS=[['gun','Weapons'],['arm','Armor'],['deck','Cyberdecks'],['veh','Drones and vehicles'],['hb','Implants with options'],['cb','The cyber body']];
const kind=g=>window.SR2IP&&SR2IP.kindOf?SR2IP.kindOf(g):null;
const nm=g=>(g&&(g.vname||(GEARDB[g.key]||{}).n||g.name))||'item';
function hosts(){return S.gear.map((g,i)=>[g,i,kind(g)]).filter(x=>x[2]);}
function cart(){return window.SR2MK&&SR2MK.mk?SR2MK.mk().cart:[];}
function planned(gi){const g=S.gear[gi]; if(!g) return []; return cart().filter(c=>c&&c.it&&((c.it.up&&+c.it.up.gi===gi&&c.it.key===g.key)||(c.it.want&&+c.it.want.gi===gi)));}
function onIt(g,k){if(k==='gun'){const b=g.build||{}; const L=Object.keys(b).filter(s=>s!=='ammo'&&b[s]&&typeof GB!=='undefined'&&GB.ACC[b[s]]).map(s=>GB.accName(b[s])); return L.length?L.join(', '):'no add-ons';}
  if(k==='veh'){const n=((g.vb||{}).mods||[]).length; return n?n+' modification'+(n>1?'s':''):'as it came';}
  if(k==='arm') return [g.gel?'gel packs':'',g.camo?g.camo+' pattern':''].filter(Boolean).join(', ')||'plain';
  if(k==='deck') return 'memory, add-ons and programs'; if(k==='cb') return 'one row per body part'; return 'options';}
// the filter drives the build-outs' own Mine only / Everything that fits
function applyView(){if(window.SR2IP&&SR2IP.setView) SR2IP.setView(WK.f==='hand'?'mine':'all');}
function html(){const H=hosts(), cre=!S.established, play=inPlay();
  const how=cre?'Parts on hand fit at no cost. Parts from the Marketplace are bought at list price from Resources as you fit them (core p. 46).'
    :play?'Parts on hand fit at once, at no cost. New parts and work you pick here go on the Marketplace list when you close the item, to be found and bought there at street price (core p. 184–185); they go on when bought.'
    :'While entering a runner, parts go on as on the sheet, with nothing charged.';
  const chips=`<div class="vseg wkf" role="group" aria-label="Parts to show">${[['hand','On hand'],['all','On hand + Marketplace']].map(([v,l])=>`<button type="button" class="ghost" data-wkf="${v}" aria-pressed="${WK.f===v}">${l}</button>`).join('')}</div>`;
  const top=`<section class="b2pan wktop"><div class="b2h"><h3>Workshop</h3>${chips}</div><p class="note">${esc(how)}</p>${WK.msg?`<p class="note wkmsg" role="status">${esc(WK.msg)}</p>`:''}<p class="note wktry">${(()=>{const on=window.SR2B2&&SR2B2.practicing&&SR2B2.practicing(); return on?'Practice session: what you change here is undone when you end practice, unless you keep it.':'Not sure yet? <button type="button" class="ghost" data-b2a="prac">Try it first</button> starts a practice session: change things, roll with them on Game night, then end practice to put the runner back.';})()}</p></section>`;
  if(WK.gi!=null&&S.gear[WK.gi]){const g=S.gear[WK.gi], k=kind(g), P=planned(WK.gi);
    return top+`<section class="b2pan wkon"><div class="wkbar"><button type="button" class="ghost" data-wk="back">‹ Everything you own</button><span>Working on <b>${esc(nm(g))}</b>${g.at?` <small>kept: ${esc(g.at)}</small>`:''}</span></div>
     ${P.length?`<p class="note wkplan">Planned, on the Marketplace list: ${esc(P.map(c=>c.it.want?(GEARDB[c.it.key]||{}).n||c.it.key:'new work').join(', '))}.</p>`:''}
     ${play&&k==='cb'?'<p class="note">Implant work on a runner in play is the GM’s call (surgery and its cost); the rows change the sheet at once.</p>':''}
     <div id="wkWork"></div></section>`;}
  if(!H.length) return top+`<section class="b2pan"><p class="note">Nothing here takes parts yet: guns with add-on mounts, armor with options, cyberdecks, drones and vehicles, and implants with options show up here once the runner owns them.</p></section>`;
  return top+`<div class="wkgrid">${GROUPS.map(([gk,gl])=>{const L=H.filter(x=>x[2]===gk); if(!L.length) return ''; return `<section class="b2pan wkgrp"><div class="b2h"><h3>${esc(gl)}</h3><span class="note">${L.length}</span></div>${L.map(([g,i])=>{const P=planned(i); return `<div class="wkrow"><div><b>${esc(nm(g))}</b><small>${esc(onIt(g,gk))}${g.at?' · kept: '+esc(g.at):''}</small>${P.length?`<span class="b2tag wkpl">Planned work on the Marketplace list</span>`:''}</div><button type="button" class="ghost" data-wkopen="${i}" aria-label="Work on ${esc(nm(g))}">Work on it</button></div>`;}).join('')}</section>`;}).join('')}</div>`;}
// the item panel, moved in at full width (as the shop does with its workshop)
function panelIn(){const P=$('b2item'), w=$('wkWork'); if(P&&w&&P.parentElement!==w){w.appendChild(P); P.classList.add('ip-inline'); document.body.classList.add('b2wkwork');} if(P) P.hidden=false;}
function panelOut(){const P=$('b2item'); document.body.classList.remove('b2wkwork'); if(P&&P.parentElement&&P.parentElement.id==='wkWork'){document.body.appendChild(P); P.classList.remove('ip-inline');} if(window.SR2IP&&SR2IP.state&&SR2IP.state.open) SR2IP.close();}
function snapOf(){return JSON.stringify(S.gear);}
// a runner in play: what was picked here and isn't on hand goes on the Marketplace list; the host goes back to how it was for that part
function settle(){const gi=WK.gi, snap=WK.snap; WK.snap=null; delete S.wkVisit; if(gi==null||!snap||!inPlay()||!window.SR2MK) return 0; const before=JSON.parse(snap), g=S.gear[gi], b=before[gi]; if(!g||!b||g.key!==b.key) return 0;
  const add=[], host=nm(g); let n=0; const val0=(+g.cost||0)*(+g.qty||1), paid0=+b.paid||0;
  // guns: parts from the shop (not from your gear) become wanted lines; the mount goes back to what it held
  if(g.build&&typeof GB!=='undefined'){const own=g.buildOwn||{}, ob=b.build||{}, oo=b.buildOwn||{};
    Object.keys(Object.assign({},ob,g.build)).forEach(s=>{if(s==='ammo') return; const k=g.build[s]; if(!k||k===ob[s]||own[s]||!GB.ACC[k]) return;
      if(ob[s]){g.build[s]=ob[s]; if(oo[s]){g.buildOwn=g.buildOwn||{}; g.buildOwn[s]=true;}} else delete g.build[s];
      g.plan=g.plan||{}; g.plan[s]=k; add.push({key:k,qty:1,want:{gi,slot:s,host}}); n++;});}
  // vehicles (Rigger 2 design), options checklists and gel packs: one job line priced at the difference; the host goes back until it's bought
  const field=['vb','hb'].find(f=>JSON.stringify(g[f]||null)!==JSON.stringify(b[f]||null)), gelUp=!!g.gel&&!b.gel;
  if(field||gelUp){let was=(+b.cost||0)*(+b.qty||1); const now=(+g.cost||0)*(+g.qty||1);
    // options fitted here from the runner's own gear are already paid for: they stay on, and only the rest is a job to buy
    let keepHb=null; if(field==='hb'&&typeof HB!=='undefined'&&typeof HBENV!=='undefined'){const had=new Set(((b.hb&&b.hb.opts)||[]).map(o=>o.id)), mine=((g.hb&&g.hb.opts)||[]).filter(o=>o.own&&!had.has(o.id));
      if(mine.length){keepHb=JSON.parse(JSON.stringify(b.hb||HB.defaults(g.key))); keepHb.opts=(keepHb.opts||[]).concat(JSON.parse(JSON.stringify(mine))); was=HB.calc(g.key,keepHb,HBENV).total*(+g.qty||1);}}
    if(now>was){const x={key:g.key,up:{gi,who:S.name||''},want:{gi,host}}; if(field) x[field]=JSON.parse(JSON.stringify(g[field])); if(gelUp) x.gel=true;
      if(field) g[field]=keepHb?keepHb:b[field]?JSON.parse(JSON.stringify(b[field])):undefined; if(gelUp) delete g.gel; if(g[field]===undefined) delete g[field];
      cart().filter(c=>c.it&&c.it.up&&+c.it.up.gi===gi).forEach(c=>{c.skipMe=true;}); SR2MK.mk().cart=cart().filter(c=>!c.skipMe); add.push(x); n++;}}
  // cyberdeck memory and add-ons are their own gear lines: new ones go to the list too
  const cnt=L=>{const m={}; L.forEach(x=>{if(x&&/^deck:/.test(x.key||'')) m[x.key]=(m[x.key]||0)+(+x.qty||1);}); return m;}, c0=cnt(before), c1=cnt(S.gear);
  Object.keys(c1).forEach(k=>{const d=c1[k]-(c0[k]||0); if(d<=0||GEARDB[k]&&GEARDB[k].cat==='deck'&&!/Extra|Response|Hitcher|Vidscreen/.test(k)) return;
    let left=d; for(let i=S.gear.length-1;i>=0&&left>0;i--){const x=S.gear[i]; if(x.key!==k) continue; const q=+x.qty||1; if(q<=left){S.gear.splice(i,1); left-=q;} else {x.qty=q-left; left=0;}}
    add.push({key:k,qty:d,want:{gi,host}}); n++;});
  // Pay as you go may have charged for a pick as it was made. What went back to wait for the Marketplace is not bought yet, so that charge is returned.
  if(add.length&&typeof syncGear==='function'){syncGear(); const back=Math.min(val0-(+g.cost||0)*(+g.qty||1),(+g.paid||0)-paid0);
    if(back>0&&S.nuyenNow!==''&&S.nuyenNow!=null){const d=new Date(), ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      S.nuyenNow=(+S.nuyenNow||0)+back; g.paid=(+g.paid||0)-back; if(!g.paid) delete g.paid; S.nyLog=S.nyLog||[]; S.nyLog.push({d:ds,amt:back,note:'Workshop: charge for '+host+' returned; the work waits on the Marketplace list'});}
    if(typeof PAYARM!=='undefined') PAYARM=false;}
  if(add.length){SR2MK.addItems(add,'Workshop: '+host); WK.msg=`${host}: ${n===1?'one change goes':n+' changes go'} on the Marketplace list. Buy ${n===1?'it':'them'} there; parts you buy come to you on hand, work on a vehicle or implant goes on when bought.`; render();}
  return n;}
function open(gi){if(WK.gi!=null&&WK.gi!==gi) settle(); WK.gi=gi; WK.snap=snapOf(); WK.sid=S.id; if(inPlay()) S.wkVisit={gi,snap:WK.snap}; WK.msg=''; applyView(); draw(); if(window.SR2IP){SR2IP.open(gi,'build');} panelIn(); const t=document.querySelector('#wkWork [data-ipsec][aria-selected="true"]')||document.querySelector('#b2work [data-wk="back"]'); if(t) t.focus({preventScroll:true});}
function back(){settle(); const gi=WK.gi; WK.gi=null; panelOut(); draw(); const b=document.querySelector(`#b2work [data-wkopen="${gi}"]`); if(b) b.focus({preventScroll:true});}
function draw(){const R=$('b2work'); if(!R||!document.body.classList.contains('b2wk')) return; if(WK.gi!=null&&!S.gear[WK.gi]){WK.gi=null; WK.snap=null;}
  const P=$('b2item'), keepP=P&&P.parentElement&&P.parentElement.id==='wkWork'; if(keepP) document.body.appendChild(P);
  R.innerHTML=html(); if(WK.gi!=null){panelIn(); if(window.SR2IP&&!(SR2IP.state&&SR2IP.state.open&&SR2IP.state.gi===WK.gi)) SR2IP.open(WK.gi,'build'); panelIn();} else if(keepP) panelOut();}
// leaving the tab settles the open item first
function leave(){if(WK.gi!=null){settle(); WK.gi=null; panelOut();}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#b2work [data-wkf],#b2work [data-wkopen],#b2work [data-wk]'); if(!t) return;
  if(t.dataset.wkf){WK.f=t.dataset.wkf==='all'?'all':'hand'; try{localStorage.setItem('sr2-wk-f',WK.f);}catch(x){} applyView(); draw(); const f=document.querySelector(`#b2work [data-wkf="${WK.f}"]`); if(f) f.focus({preventScroll:true}); return;}
  if(t.dataset.wkopen!=null) return open(+t.dataset.wkopen);
  if(t.dataset.wk==='back') return back();});
// the panel's own Close and Escape go back to the list here
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('b2wk')&&WK.gi!=null&&!e.defaultPrevented){const a=document.activeElement; if(a&&a.closest&&a.closest('details[open], [role=alertdialog]')) return; back();}});
// A visit is remembered on the runner (S.wkVisit) while an item is open. If the page was reloaded, or another runner shown, before the
// item was closed, the visit is settled the next time this runner is drawn: what was picked goes to the Marketplace list and its charge
// comes back, exactly as Everything you own would have done. Until 2027-01-01 such a pick stayed fitted and charged (T-33).
let REC=false;
function recover(){if(REC||!inPlay()||!window.SR2MK) return; if(WK.gi!=null&&WK.sid&&WK.sid!==S.id){WK.gi=null; WK.snap=null;}
  const v=S.wkVisit; if(!v||WK.gi!=null) return; REC=true;
  try{WK.gi=+v.gi; WK.snap=v.snap; WK.sid=S.id; settle();}catch(err){console.error(err);}finally{WK.gi=null; WK.snap=null; delete S.wkVisit; REC=false;}}
{const _r=render; render=function(){try{recover();}catch(err){console.error(err);} _r.apply(this,arguments); try{draw();}catch(err){console.error(err);}};}
// T-33: is every gear line in `risen` (lines whose list value just went up) a pick that settle() will move to the Marketplace list?
// Those are charged for now and the charge returned when the item is closed, so they are not refused for lack of nuyen: a gun's shop
// parts, a vehicle's design or an options checklist, gel packs, and new deck add-on lines. Anything else here is a real purchase.
function bound(risen){const gi=WK.gi, snap=WK.snap; if(gi==null||!snap||!inPlay()||!window.SR2MK||!risen||!risen.length) return false;
  let before; try{before=JSON.parse(snap);}catch(e){return false;} const g=S.gear[gi], b=before[gi]; if(!g||!b||g.key!==b.key) return false;
  const J=x=>JSON.stringify(x||null), had={}; before.forEach(x=>{if(x&&/^deck:/.test(x.key||'')) had[x.key]=(had[x.key]||0)+(+x.qty||1);});
  return risen.every(x=>{
    if(x===g) return (J(g.build)!==J(b.build)||J(g.vb)!==J(b.vb)||J(g.hb)!==J(b.hb)||(!!g.gel&&!b.gel))&&(+g.qty||1)===(+b.qty||1)&&J(g.r)===J(b.r)&&J(g.grade)===J(b.grade);
    const k=x.key||''; if(!/^deck:/.test(k)||(GEARDB[k]&&GEARDB[k].cat==='deck'&&!/Extra|Response|Hitcher|Vidscreen/.test(k))) return false;
    let now=0; S.gear.forEach(y=>{if(y.key===k) now+=(+y.qty||1);}); return now>(had[k]||0);});}
window.SR2WK={draw,open,back,leave,settle,bound,recover,state:WK};
try{if(S&&S.wkVisit) render();}catch(err){console.error(err);}
})();
