/* Runner Builder: Sheet check (2026-12-20; mission job "Check"; the player approved the mockup "Sheet check mockup",
   https://claude.ai/artifact/Ndh1DZFhwDJ8au6Vqy8LFP). A chip beside Nuyen and Karma (runners in play) counts things on the sheet
   that look like a mistake; its panel lists each one with what is wrong, why, a fix, and "It's fine as it is".
   Four checks, each one met on a real sheet: options owned but fitted to nothing, two security helmets, gun parts planned and
   already owned, and Workshop charges that were then paid again in the Marketplace.
   Decided on the mockup: the chip stands out (caution triangle) while there is something to look at, turns into a quiet
   "all clear" pill while the done list has entries, and goes away once that list is cleared (clearing asks first). A money fix is
   offered only when the charges match the planned parts one for one and a later Marketplace entry names every part; anything less
   clear only points at the log lines. Nothing changes until a button is pressed.
   Saved with the runner: S.chk = {fine:{<signature>:1}, done:[{sig,line,k:'fix'|'fine',d}]}. Undo data for a fix is kept for this
   visit only (a snapshot of the gear, nuyen and log), and is used only while nothing else has changed since the fix. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(+n||0).toLocaleString('en-US');
const C={open:false,msg:'',confirm:false,logs:{}};
const UNDO={};
const on=()=>!!S.established;
const today=()=>{const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const nameOf=k=>((GEARDB[k]||{}).n||String(k).replace(/^[a-z]+:/,'')).replace(/^Helmet option: /,'');
const words=n=>['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n]||String(n);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function store(){if(!S.chk||typeof S.chk!=='object') S.chk={}; if(!S.chk.fine||typeof S.chk.fine!=='object') S.chk.fine={}; if(!Array.isArray(S.chk.done)) S.chk.done=[]; return S.chk;}
const kindOf=g=>g&&typeof HB!=='undefined'?HB.kind(g.key):null;
const isLoose=x=>!x.hb&&!x.build&&!x.vb&&!x.gid;

// 1. security armor and helmet options that are in the gear but fitted to nothing
function looseOptions(){const out=[]; if(typeof HB==='undefined'||typeof HBENV==='undefined') return out;
  const helmets=[], suits=[];
  S.gear.forEach((g,i)=>{const k=kindOf(g); if(k==='helmet') helmets.push(i); else if(k==='secarmor') suits.push(i);});
  if(!helmets.length&&!suits.length) return out;
  const fitted=id=>S.gear.some(g=>g.hb&&(g.hb.opts||[]).some(o=>o.id===id));
  // several of the same option are spares to hand out (four tracking signals for the team), not something left unfitted by mistake
  const count=k=>S.gear.reduce((a,x)=>a+(x.key===k&&isLoose(x)?(+x.qty||1):0),0);
  S.gear.forEach(x=>{if(!isLoose(x)||fitted(x.key)||out.some(p=>p.key===x.key)||count(x.key)>1) return;
    const head=HB.HELMET_ONLY.has(x.key);
    const hosts=head?(helmets.length?helmets:suits.filter(i=>(S.gear[i].hb||{}).helmet!==false)):suits;
    const ix=hosts.find(i=>{const g=S.gear[i]; return HB.addable(g.key,g.hb,HBENV).yes.some(y=>y.it.id===x.key);});
    if(ix!=null) out.push({key:x.key,ix,host:nameOf(S.gear[ix].key)});});
  return out;}
function fitOption(p){const g=S.gear[p.ix]; if(!g) return false; if(!g.hb) g.hb=HB.defaults(g.key);
  const y=HB.addable(g.key,g.hb,HBENV).yes.find(v=>v.it.id===p.key); if(!y) return false;
  g.hb.opts=(g.hb.opts||[]).concat([{id:p.key,r:y.r}]); hbOwnSync(g,p.ix,p.key,false,null); return true;}

// 2. a separate Security Helmet and a suit with its own helmet ticked
function twoHelmets(){if(typeof HB==='undefined') return [];
  if(!S.gear.some(g=>kindOf(g)==='helmet')) return [];
  return S.gear.map((g,i)=>[g,i]).filter(([g])=>kindOf(g)==='secarmor'&&(g.hb||HB.defaults(g.key)).helmet!==false).map(([g,i])=>({ix:i,key:g.key}));}

// 3. gun parts a gun lists as planned that are loose in the gear
function plannedOwned(){const out=[], left={}; if(typeof GB==='undefined') return out;
  const have=k=>{if(!(k in left)) left[k]=S.gear.reduce((a,x)=>a+(x.key===k&&isLoose(x)?(+x.qty||1):0),0); return left[k];};
  S.gear.forEach((g,gi)=>{if(!g.plan||!WSTAT[g.key]) return; const o=gunObj(g); if(!o||!GB.canBuild(o)) return;
    Object.keys(g.plan).forEach(slot=>{const k=g.plan[slot]; if(!k||(g.build||{})[slot]===k||have(k)<1) return;
      if(!GB.accFor(o,slot).out.some(a=>a.k===k)) return;
      left[k]--; out.push({gi,slot,key:k,gun:nameOf(g.key)});});});
  return out;}
function fitPart(p){const g=S.gear[p.gi]; if(!g||!window.SR2IP||!SR2IP.gbSet) return false; SR2IP.gbSet(g,p.slot,p.key,'gear'); return true;}

// 4. Workshop charges on a gun whose parts were then bought again in the Marketplace
// can every charge be explained by one part? A part's charge is its price on that gun, less the price of a part it replaced on
// the same mount (the Workshop charges the difference). Each part takes one charge; five parts at most, so trying each order is cheap.
function chargesMatch(amts,parts,o){if(amts.length!==parts.length) return false;
  const can=parts.map(([slot,k])=>{const p=GB.accPrice(o,k), set=new Set([p]); GB.accFor(o,slot).out.forEach(a=>{if(a.k!==k) set.add(p-GB.accPrice(o,a.k));}); return set;});
  const used=amts.map(()=>false);
  const go=i=>i===can.length||amts.some((a,j)=>{if(used[j]||!can[i].has(a)) return false; used[j]=true; const r=go(i+1); used[j]=false; return r;});
  return go(0);}
function paidTwice(){const out=[]; if(typeof GB==='undefined'||!Array.isArray(S.nyLog)) return out;
  S.gear.forEach((g,gi)=>{if(!WSTAT[g.key]) return; const o=gunObj(g); if(!o) return; const gun=nameOf(g.key);
    const U=S.nyLog.map((e,i)=>[e,i]).filter(([e])=>+e.amt<0&&!e.chk&&String(e.note||'').indexOf('Bought '+gun+' (upgrade)')===0);
    if(!U.length) return;
    const pairs=Object.entries(g.plan||{}).concat(Object.keys(g.buildOwn||{}).map(s=>[s,(g.build||{})[s]])).filter(([,k])=>k), parts=pairs.map(([,k])=>k);
    if(!parts.length) return;
    const last=Math.max.apply(null,U.map(u=>u[1]));
    const names=parts.map(k=>GB.accName(k));
    const again=S.nyLog.map((e,i)=>[e,i]).filter(([e,i])=>i>last&&+e.amt<0&&/^Marketplace:/.test(String(e.note||''))&&names.every(n=>String(e.note).indexOf(n)>=0));
    if(!again.length) return;
    const sum=U.reduce((a,[e])=>a-(+e.amt||0),0);
    const exact=chargesMatch(U.map(([e])=>-(+e.amt||0)),pairs,o)&&(+g.paid||0)>=sum;
    out.push({gi,gun,sum,exact,lines:U.map(u=>u[1]),again:again[0][1],names,prices:parts.map(k=>GB.accPrice(o,k)),paid:+g.paid||0});});
  return out;}

// every finding, in the shape the panel draws: {sig,tag,bad,title,what,why,fixLabel,parts,fix,show,lines}
function findings(){const F=[];
  const lo=looseOptions();
  if(lo.length){const hosts=[...new Set(lo.map(p=>p.host))];
    F.push({sig:'loose:'+lo.map(p=>p.key).sort().join('|'),tag:'Owned, not fitted',
      title:`${words(lo.length)} armor option${lo.length>1?'s are':' is'} loose in your gear`,
      what:`${list(lo.map(p=>nameOf(p.key)))} ${lo.length>1?'are':'is'} in your gear but fitted to nothing. ${lo.length>1?'They go':'It goes'} on your ${list(hosts)}.`,
      why:'Fitting costs nothing: you already paid for '+(lo.length>1?'them':'it')+'.',
      parts:lo.map(p=>({label:nameOf(p.key)+' → '+p.host,run:()=>fitOption(p)})),
      all:()=>{let n=0, guard=20; while(guard-->0){const L=looseOptions(); if(!L.length||!fitOption(L[0])) break; n++;} return n;},
      fixLabel:lo.length>1?`Fit all ${words(lo.length).toLowerCase()}`:'Fit it',done:n=>`Fitted ${n} armor option${n===1?'':'s'}: ${list(lo.map(p=>nameOf(p.key)))}`,
      show:{label:'Open the '+lo[0].host,ix:lo[0].ix}});}
  const th=twoHelmets();
  if(th.length){const suit=list(th.map(t=>nameOf(t.key)));
    F.push({sig:'twohelm:'+th.map(t=>t.key).sort().join('|'),tag:'Two of the same',title:th.length>1?'More security helmets than one head':'Two security helmets',
      what:`You own a separate Security Helmet, and your ${suit} also ha${th.length>1?'ve their':'s its'} own helmet ticked (250¥ each). Only one can be worn.`,
      why:'Head options go on the separate helmet (rules decision M-46). Unticking takes the spare off the sheet; no nuyen moves.',
      all:()=>{let n=0; twoHelmets().forEach(t=>{const g=S.gear[t.ix]; if(!g.hb) g.hb=HB.defaults(g.key); g.hb.helmet=false; n++;}); return n;},
      fixLabel:th.length>1?'Untick the suits’ helmets':'Untick the suit’s helmet',done:()=>`Unticked the helmet on ${suit}`,
      show:{label:'Open the suit',ix:th[0].ix}});}
  const po=plannedOwned();
  if(po.length){const guns=[...new Set(po.map(p=>p.gun))];
    F.push({sig:'planned:'+po.map(p=>p.gun+'/'+p.slot+'/'+p.key).sort().join('|'),tag:'Owned, not fitted',
      title:`${words(po.length)} gun part${po.length>1?'s are':' is'} planned and already owned`,
      what:guns.map(n=>`The ${n} lists ${list(po.filter(p=>p.gun===n).map(p=>GB.accName(p.key)))} as planned.`).join(' ')+` ${po.length>1?'All of them are':'It is'} loose in your gear.`,
      why:'Fitting a part you own costs nothing. A part already on that mount comes off.',
      parts:po.map(p=>({label:GB.accName(p.key)+' → '+p.gun,run:()=>fitPart(p)})),
      all:()=>{let n=0, guard=30; while(guard-->0){const L=plannedOwned(); if(!L.length||!fitPart(L[0])) break; n++;} return n;},
      fixLabel:po.length>1?`Fit all ${words(po.length).toLowerCase()}`:'Fit it',done:n=>`Fitted ${n} gun part${n===1?'':'s'} to the ${list(guns)}`,
      show:{label:'Open the '+po[0].gun,ix:po[0].gi}});}
  paidTwice().forEach(p=>{const d=(S.nyLog[p.lines[0]]||{}).d||'';
    const f={sig:'paid2:'+p.gun+':'+p.sum+':'+d,tag:'Looks paid twice',bad:true,title:`${fmt(p.sum)}¥ on the ${p.gun} may have been charged twice`,
      what:`${d?'On '+d+' the':'The'} log has ${words(p.lines.length).toLowerCase()} upgrade charge${p.lines.length>1?'s':''} on the ${p.gun}, ${fmt(p.sum)}¥ in all. ${p.names.length>1?'The same parts were':'The same part was'} then bought in the Marketplace: ${list(p.names)}.`,
      why:p.exact?'An older fault charged for a Workshop pick and then listed it to be bought as well (fixed in version 8d68718). The charges match the parts one for one.'
        :'The charges do not match the parts one for one, so this is only pointed out. Check the log lines and correct it with Nuyen and Karma if it is wrong.',
      lines:p.lines.concat([p.again])};
    if(p.exact){f.fixLabel=`Put ${fmt(p.sum)}¥ back`; f.done=()=>`Put ${fmt(p.sum)}¥ back for the ${p.gun} (logged as a Sheet check correction)`;
      f.all=()=>{const g=S.gear[p.gi]; if(!g) return 0; p.lines.forEach(i=>{if(S.nyLog[i]) S.nyLog[i].chk=1;});
        S.nuyenNow=(+S.nuyenNow||0)+p.sum; g.paid=(+g.paid||0)-p.sum; if(!g.paid) delete g.paid;
        S.nyLog.push({d:today(),t:Date.now(),amt:p.sum,note:`Sheet check: put back the Workshop charges for ${p.gun} parts that were bought again in the Marketplace`,by:'check'}); return 1;};}
    F.push(f);});
  const fine=store().fine;
  return F.filter(f=>!fine[f.sig]);}

const snap=()=>JSON.stringify({gear:S.gear,ny:S.nuyenNow,log:S.nyLog||[]});
function quiet(){if(typeof PAYARM!=='undefined') PAYARM=false;}
function record(f,k,line){store().done.push({sig:f.sig,k,line,d:today()});}
function doFix(f,one){const before=snap(); quiet(); const n=one?(one.run()?1:0):f.all();
  if(!n){C.msg='That could not be done here. Open the item and change it there.'; return render();}
  const line=one?'Fitted '+one.label.replace(' → ',' to the '):f.done(n);
  const sig=f.sig+(one?'#'+one.label:''); record({sig},'fix',line); render(); UNDO[sig]={before,after:snap()}; C.msg=line+'.'; draw();}
function markFine(f){store().fine[f.sig]=1; record(f,'fine','Marked fine: '+f.title); C.msg=''; render();}
function undo(i){const st=store(), d=st.done[i]; if(!d) return;
  if(d.k==='fine'){delete st.fine[d.sig]; st.done.splice(i,1); C.msg='Back on the list.'; return render();}
  const u=UNDO[d.sig];
  if(!u||snap()!==u.after){C.msg='The sheet has changed since that fix, so it can’t be undone here. Change it in the Builder.'; return draw();}
  const b=JSON.parse(u.before); quiet(); S.gear=b.gear; S.nuyenNow=b.ny; S.nyLog=b.log; delete UNDO[d.sig]; st.done.splice(i,1); C.msg='Undone.'; render();}
function canUndo(d){return d.k==='fine'||!!(UNDO[d.sig]&&snap()===UNDO[d.sig].after);}

const TRI='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3z"></path><path d="M12 10v4"></path><path d="M12 17h.01"></path></svg>';
function logLine(i){const e=(S.nyLog||[])[i]; if(!e) return ''; return `<li><span class="mono small">${esc(e.d||'')}</span> <b>${+e.amt<0?'−':'+'}${fmt(Math.abs(+e.amt||0))}¥</b> ${esc(e.note||'')}</li>`;}
function cardHTML(f,i){const showLog=f.lines&&C.logs[f.sig];
  return `<section class="chkc${f.bad?' bad':''}" aria-label="${esc(f.title)}">
    <div class="chkt"><span class="chktag">${esc(f.tag)}</span><h4>${esc(f.title)}</h4></div>
    <p>${esc(f.what)}</p><p class="note">${esc(f.why)}</p>
    ${f.parts&&f.parts.length>1?`<ul class="chkparts">${f.parts.map((p,j)=>`<li><span>${esc(p.label)}</span><button type="button" class="ghost" data-chk="one" data-i="${i}" data-j="${j}">Fit</button></li>`).join('')}</ul>`:''}
    ${showLog?`<ul class="chklog">${f.lines.map(logLine).join('')}</ul>`:''}
    <div class="chkb">${f.all?`<button type="button" class="primary" data-chk="fix" data-i="${i}">${esc(f.fixLabel)}</button>`:''}
      ${f.lines?`<button type="button" class="ghost" data-chk="logs" data-i="${i}" aria-expanded="${showLog?'true':'false'}">${showLog?'Hide the log lines':'Show the log lines'}</button>`:''}
      ${f.show?`<button type="button" class="ghost" data-chk="show" data-i="${i}">${esc(f.show.label)}</button>`:''}
      <button type="button" class="ghost" data-chk="fine" data-i="${i}">It’s fine as it is</button></div></section>`;}
function panelHTML(F){const st=store(), D=st.done, nf=D.filter(d=>d.k==='fine').length;
  return `<div class="b2h"><h3 id="b2chkH">Sheet check</h3><button type="button" class="ghost" data-chk="x">Close</button></div>
   <p class="note">${F.length} to look at${nf?` · ${nf} marked fine`:''}. Things on this sheet that look like a mistake. Nothing changes until you press a button.</p>
   <p class="note chkmsg" role="status">${esc(C.msg)}</p>
   ${F.map(cardHTML).join('')}
   ${F.length?'':'<p class="chkok">Nothing left to look at on this sheet.</p>'}
   ${D.length?`<div class="chkdh"><h4>Done or marked fine</h4><button type="button" class="ghost" data-chk="clear" aria-expanded="${C.confirm?'true':'false'}">Clear this list</button></div>
     <p class="note">Clearing keeps every fix and keeps what you marked fine quiet. It only removes them from this list, along with their Undo.</p>
     ${C.confirm?`<div class="chkask" role="alertdialog" aria-labelledby="chkAskH"><h4 id="chkAskH">Are you sure you want to clear these?</h4><p>They will go away from Sheet check and can no longer be undone or changed here. You can still change any of it yourself in the Builder.</p>
       <div class="chkb"><button type="button" class="primary" data-chk="clearyes">Yes, clear them</button><button type="button" class="ghost" data-chk="clearno">Keep the list</button></div></div>`:''}
     ${D.map((d,i)=>`<div class="chkd"><span>${esc(d.line)}</span>${canUndo(d)?`<button type="button" class="ghost" data-chk="undo" data-i="${i}">Undo</button>`:''}</div>`).join('')}`:''}
   <h4>What it looks at</h4>
   <p class="note">Armor options and gun parts you own that are fitted to nothing · two security helmets where one is enough · Workshop charges in the nuyen log that match a later Marketplace purchase.</p>`;}
let LAST=[];
function draw(){const b=$('b2chk'), P=$('b2chkp'), sc=$('b2chkScrim'); if(!b||!P) return;
  let F=[]; if(on()){try{F=findings();}catch(err){console.error(err); F=[];}} LAST=F;
  const D=on()?store().done:[], show=on()&&(F.length>0||D.length>0);
  if(!show) C.open=false;
  b.hidden=!show; b.className='ghost'+(F.length?' hot':''); b.setAttribute('aria-expanded',C.open?'true':'false');
  b.innerHTML=F.length?`${TRI}<span class="chkl">Sheet check · </span><span class="chkn">${F.length}</span>`:'<span>Sheet check · all clear</span>';
  b.setAttribute('aria-label',F.length?`Sheet check: ${F.length} to look at`:'Sheet check: all clear');
  P.hidden=!C.open; if(sc) sc.hidden=!C.open; document.body.classList.toggle('b2chkon',C.open); if(!C.open) return;
  const a=document.activeElement, keep=a&&P.contains(a)&&a.dataset.chk?`[data-chk="${a.dataset.chk}"]`+(a.dataset.i?`[data-i="${a.dataset.i}"]`:'')+(a.dataset.j?`[data-j="${a.dataset.j}"]`:''):null;
  P.querySelector('.chkin').innerHTML=panelHTML(F);
  const f=(keep&&P.querySelector(keep))||P.querySelector('[data-chk="x"]'); if(f&&(!a||!P.contains(a)||keep)) f.focus({preventScroll:true});}
function open(){C.open=true; C.msg=''; C.confirm=false; draw(); const x=document.querySelector('#b2chkp [data-chk="x"]'); if(x) x.focus({preventScroll:true});}
function close(){if(!C.open) return; C.open=false; C.confirm=false; draw(); const b=$('b2chk'); if(b&&!b.hidden) b.focus({preventScroll:true});}
function act(a,t){const f=LAST[+t.dataset.i];
  if(a==='x') return close();
  if(a==='fix'&&f&&f.all) return doFix(f);
  if(a==='one'&&f&&f.parts) return doFix(f,f.parts[+t.dataset.j]);
  if(a==='fine'&&f) return markFine(f);
  if(a==='logs'&&f){C.logs[f.sig]=!C.logs[f.sig]; return draw();}
  if(a==='show'&&f&&f.show){const ix=f.show.ix; close(); if(window.SR2B2&&SR2B2.setTab) SR2B2.setTab('work'); if(window.SR2WK&&SR2WK.open) SR2WK.open(ix); return;}
  if(a==='undo') return undo(+t.dataset.i);
  if(a==='clear'){C.confirm=true; draw(); const y=document.querySelector('#b2chkp [data-chk="clearno"]'); if(y) y.focus({preventScroll:true}); return;}
  if(a==='clearno'){C.confirm=false; return draw();}
  if(a==='clearyes'){store().done=[]; Object.keys(UNDO).forEach(k=>delete UNDO[k]); C.confirm=false; C.msg='List cleared.'; return render();}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#b2chk,#b2chkScrim,#b2chkp [data-chk]'); if(!t) return;
  if(t.id==='b2chk') return C.open?close():open(); if(t.id==='b2chkScrim') return close(); act(t.dataset.chk,t);});
document.addEventListener('keydown',e=>{if(!C.open||e.key!=='Escape') return; e.preventDefault(); if(C.confirm){C.confirm=false; return draw();} close();},true);
function mount(){if($('b2chk')) return; const nav=document.querySelector('nav.jump'); if(!nav) return;
  const b=document.createElement('button'); b.type='button'; b.id='b2chk'; b.className='ghost'; b.hidden=true; b.setAttribute('aria-haspopup','dialog'); b.setAttribute('aria-controls','b2chkp'); nav.appendChild(b);
  const sc=document.createElement('div'); sc.id='b2chkScrim'; sc.hidden=true; document.body.appendChild(sc);
  const P=document.createElement('aside'); P.id='b2chkp'; P.hidden=true; P.setAttribute('role','dialog'); P.setAttribute('aria-labelledby','b2chkH'); P.innerHTML='<div class="chkin"></div>'; document.body.appendChild(P);}
{const _r=render; render=function(){_r.apply(this,arguments); try{mount(); draw();}catch(err){console.error(err);}};}
window.SR2CHK={open,close,findings,paidTwice,state:C};
})();
