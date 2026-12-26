/* Runner Builder, redesign Phase 4 (2026-11-23): the Build tab in steps, and the Runner tab once a runner is established.
   4a: a steps window on laptops (it tucks away), one step at a time on phones and tablets, the Between runs tabs,
       one-line gear rows (the name opens the details) and the cyberdeck as one row.
   2026-12-03 (the player): every runner uses the same ten steps. Step 1 asks what you're making: a new runner (creation
       rules) or an existing one (from a sheet, or already played). An existing runner is typed in from its sheet with nothing
       charged, then Finish entering puts it in play: the rules, priorities, race and magic lock (a GM correction opens them,
       logged with the GM's note), and Good Karma is spent in Progression (2026-12-04). The Runner tab is gone.
   Nothing here changes how a runner is built: it shows, orders and locks the Builder's own sections (they carry
   data-step) and reads the Checklist lines (they carry the step they belong to). The GM correction log is the one
   thing it writes to the runner (S.gmFix). */
(function(){
'use strict';
const STEPS=[['rules','Rules'],['prio','Priorities'],['id','Identity and race'],['attr','Attributes'],['magic','Spells and powers'],
  ['skills','Skills'],['gear','Gear'],['weap','Equipped'],['contacts','Contacts'],['between','Between runs']];
// the old Runner tab's sections, for links and checks that still name them: where each one lives now
const OLDRUN={over:'attr',karma:'between',gear:'gear',contacts:'contacts',save:'between',built:'rules'};
const BRT=['karma','money','stash','save'];
const KEY='sr2-b2steps';
const Q={tuck:null,cur:'rules',brt:'karma',deck:false,work:null,left:[],shut:[],sid:null};
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}'); if(o&&typeof o==='object') Object.assign(Q,o);}catch(e){}
if(!STEPS.some(s=>s[0]===Q.cur)) Q.cur='rules';
if(!BRT.includes(Q.brt)) Q.brt='karma';
if(!Array.isArray(Q.left)) Q.left=[];
if(!Array.isArray(Q.shut)) Q.shut=[];
function keepQ(){try{localStorage.setItem(KEY,JSON.stringify(Q));}catch(e){}}
const $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const H=s=>esc(String(s));
const mqWide=window.matchMedia('(min-width:56.3125em)');
const wide=()=>mqWide.matches;
const onBuild=()=>{const c=document.body.classList; return !c.contains('b2gn')&&!c.contains('b2af')&&!c.contains('b2mk')&&!c.contains('b2pg')&&!c.contains('b2wk');};
const reduced=()=>window.matchMedia('(prefers-reduced-motion:reduce)').matches;
const cssPx=n=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n))||0;
const runner=()=>!!S.established;
// a runner still being made: not established and nothing played yet (no Karma, nuyen log, raises or damage). Step 10 is then
// Save and finish, with Stash and Save and share only (walkthrough item 18). A sheet with play history keeps the Between runs tabs.
const played=()=>+S.kEarned>0||+S.kSpent>0||+S.kPoolBonus>0||(S.nyLog||[]).length>0||(S.adv||[]).length>0||+S.phys>0||+S.stun>0;
const creating=()=>!runner()&&!played();
const entering=()=>runner()&&!!S.entering;
const inPlay=()=>runner()&&!S.entering;
const list=()=>STEPS;
const nm=k=>(list().find(s=>s[0]===k)||['',''])[1];
const cur=()=>Q.cur;
function setQ(k){Q.cur=k;}
const idx=k=>list().findIndex(s=>s[0]===k);
const word=()=>'Step';
function secs(k){return $$(`.layout .col>section.card[data-step="${k}"]`);}
function skipped(k){const L=secs(k); return !L.length||L.every(x=>x.hidden);}
function lines(k){const L=$$('#issues li[data-step]').filter(x=>!x.classList.contains('ok')&&!x.classList.contains('info'));
  // a line that names a second step (data-also) counts for both, so both stay open and marked (the player, 2026-11-25)
  const steps=x=>[x.dataset.step,...(x.dataset.also||'').split(' ').filter(Boolean)];
  return L.filter(x=>steps(x).includes(k));}
// a step the player hasn't touched yet shows an empty dot, not a tick (only Checklist problems mark it)
function touched(k){try{const g=S.gear||[], W=x=>typeof WSTAT!=='undefined'&&WSTAT[x.key]||typeof MSTAT!=='undefined'&&MSTAT[x.key]||typeof ASTAT!=='undefined'&&ASTAT[x.key];
  return {prio:()=>Object.values(S.prio||{}).some(Boolean),id:()=>!!(S.name||S.handle||S.concept),attr:()=>Object.values(S.attrs||{}).some(v=>+v>1),magic:()=>(S.powers||[]).length>0,
    skills:()=>(S.skills||[]).length>0,gear:()=>g.length>0,weap:()=>g.some(W),contacts:()=>(S.contacts||[]).some(c=>c&&c.name),between:()=>!!S.established||+S.kEarned>0||(S.nyLog||[]).length>0}[k]?.()??true;}catch(e){return true;}}
// Rules has its defaults from the start, so it shows no dot while a runner is made; once the build is finished the rules are
// locked and it shows done like the other steps (crew test 5, 2026-12-06)
function mark(k){if(skipped(k)) return 'skip'; if(k==='rules'&&!runner()) return 'none'; const L=lines(k); return L.some(x=>x.classList.contains('bad'))?'bad':L.length?'warn':touched(k)?'ok':'none';}
const MK={ok:['✓','Done'],warn:['!','Check this'],bad:['×','Problem'],skip:['–','Not used'],none:['','']};
function mkHTML(k,m){const [g,t]=MK[m]; if(!g) return ''; const n=lines(k).length;
  return `<span class="b2st-mk mk-${m}" aria-hidden="true">${g}</span><span class="b2vh">${t}${m==='warn'||m==='bad'?`, ${n} on the Checklist`:''}</span>`;}
function nextFrom(k,d){const L=list(); let i=idx(k)+d; while(i>=0&&i<L.length){if(!skipped(L[i][0])) return L[i][0]; i+=d;} return null;}
function tucked(){return Q.tuck==null?window.innerWidth<1200:!!Q.tuck;}
function kaHTML(){const ka=typeof karmaAvail==='function'?karmaAvail():0; return ka>0?`<p class="b2st-karma">${ka} Good Karma to spend</p>`:'';}
function listHTML(){const c=cur(); return `<ol class="b2st-list">${list().map(([k,n],i)=>{const m=mark(k), sub=m==='skip'?(k==='magic'?'Mundane: not counted':'Not used'):'';
  return `<li><button type="button" class="b2st m-${m}" data-st-go="${k}" aria-current="${k===c?'step':'false'}"${m==='skip'?' aria-disabled="true"':''}><span class="b2st-n" aria-hidden="true">${i+1}</span><span class="b2st-nm">${n}${sub?`<small>${sub}</small>`:''}</span>${mkHTML(k,m)}</button></li>`;}).join('')}</ol>`;}
function winHTML(){const c=cur(), w='steps';
  if(tucked()) return `<button type="button" class="b2st-open" data-st="open" aria-expanded="false" aria-label="Show the ${w}" title="Show the ${w}"><span aria-hidden="true">›</span></button><ol class="b2st-dots">${list().map(([k,n],i)=>{const m=mark(k);
    return `<li><button type="button" class="b2st-dot m-${m}" data-st-go="${k}" aria-current="${k===c?'step':'false'}" aria-label="${word()} ${i+1}, ${n}${MK[m][1]?': '+MK[m][1]:''}" title="${n}"${m==='skip'?' aria-disabled="true"':''}>${i+1}</button></li>`;}).join('')}</ol>`;
  return `<div class="b2st-head"><h2>Steps</h2><button type="button" class="b2st-tuck ghost" data-st="tuck" aria-expanded="true" aria-label="Tuck away the ${w}" title="Tuck away the ${w}"><span aria-hidden="true">‹</span></button></div>${kaHTML()}${listHTML()}`;}
// ---------- phone and tablet: one step at a time ----------
function drawBar(){const el=$('b2stepbar'); if(!el) return; const c=cur(), i=idx(c), sh=$('b2stsheet');
  el.innerHTML=`<button type="button" class="b2sb" data-st="sheet" aria-haspopup="dialog" aria-expanded="${!!(sh&&!sh.hidden)}"><span class="b2sb-t"><small>${word()} ${i+1} of ${list().length}</small><b>${H(nm(c))}</b></span>${mkHTML(c,mark(c))}<span class="b2sb-all">All steps</span></button>`;}
function drawFoot(){const el=$('b2stepnav'); if(!el) return; const c=cur(), p=nextFrom(c,-1), n=nextFrom(c,1);
  el.innerHTML=`<button type="button" class="b2sn-back" data-st="back"${p?'':' disabled'}><b>Back</b>${p?`<small>${H(nm(p))}</small>`:''}</button><button type="button" class="b2sn-next" data-st="next"${n?'':' disabled'}><b>Next</b>${n?`<small>${H(nm(n))}</small>`:`<small>Last step</small>`}</button>`;}
function openSheet(on){const sh=$('b2stsheet'); if(!sh) return;
  if(on){sh.innerHTML=`<div class="b2sh-scrim" data-st="close"></div><div class="b2sh-panel" role="dialog" aria-modal="true" aria-labelledby="b2shT"><div class="b2st-head"><h2 id="b2shT">All steps</h2><button type="button" class="ghost" data-st="close">Close</button></div>${kaHTML()}${listHTML()}</div>`;
    sh.hidden=false; drawBar(); const c=sh.querySelector('[aria-current="step"]')||sh.querySelector('button'); if(c) c.focus();}
  else if(!sh.hidden){sh.hidden=true; sh.innerHTML=''; drawBar(); const b=document.querySelector('#b2stepbar .b2sb'); if(b) b.focus();}}
// ---------- For this step (laptop rail) ----------
const statRow=(k,v)=>`<div class="stat"><span class="k">${H(k)}</span><span class="v">${H(v)}</span></div>`;
function copyOf(id){const e=$(id); return e&&!e.closest('[hidden]')&&e.innerHTML.trim()?e.innerHTML:'';}
// walkthrough item 12 (layout rule 3): each card's budget line sits under its title and sticks while you work in that card, so the
// rail's For this step card is gone. Body Index, which only it showed, joins the Gear card's budget.
function drawFor(){const f=$('b2forstep'); if(f){f.hidden=true; f.innerHTML='';} const c=S._calc||{}, bl=$('biLine'); if(bl) bl.innerHTML=c.bi?statRow('Body Index',`${c.bi} of ${c.biMax}`):'';}
// ---------- gear rows: the deck as one row ----------
function deckIndex(){const dk=typeof deckInfo==='function'?deckInfo():null; if(!dk) return -1;
  const cu=S.gear.findIndex(g=>/^deck:Custom cyberdeck/.test(g.key||'')); if(cu>=0) return cu; // the deck in use carries the summary (two decks: the one picked on the Cyberdeck card)
  const a=typeof activeDeck==='function'?activeDeck():null; if(a) return S.gear.indexOf(a);
  return S.gear.findIndex(g=>g.key&&GEARDB[g.key]&&GEARDB[g.key].mpcp);}
function gearPass(){const body=$('gearBody'); if(!body) return; const di=deckIndex(), dk=di>=0?deckInfo():null; let cat='';
  [...body.rows].forEach(tr=>{if(tr.classList.contains('gcat')){const b=tr.querySelector('[data-fold]'); cat=b?b.dataset.fold:''; tr.classList.toggle('gdk',!!dk&&cat==='prog'); return;}
    const nb=tr.querySelector('.gname'), i=nb?+nb.dataset.gopen:-1; tr.classList.toggle('gdk',!!dk&&(cat==='deck'||cat==='prog')&&i!==di);});
  // the row is kept when nothing in it changed: rebuilding it between a press and its release (focus moves into the Gear card,
  // which redraws the steps) would lose the click on Open the deck
  if(dk){const nb=body.querySelector(`.gname[data-gopen="${di}"]`); if(nb){const old=nb.parentElement.querySelector('.gdeck');
    const hj=S.gear.filter(g=>g.key==='deck:Hitcher Jack').reduce((a,g)=>a+(+g.qty||1),0);
    const tot=S.gear.filter(g=>(g.key&&/^(deck|prog2?):/.test(g.key))||(!g.key&&(g.cat==='deck'||g.cat==='prog'))).reduce((a,g)=>a+(+g.cost||0)*(+g.qty||1),0);
    const parts=[`MPCP ${dk.mpcp}`,dk.ri?`Response ${dk.ri}`:'',hj?`${hj} hitcher${hj>1?'s':''}`:'',`${fmt(dk.am)} Mp active`,`${fmt(dk.sm)} Mp storage`].filter(Boolean);
    const d=document.createElement('div'); d.className='gdeck';
    const IPX=window.SR2IP, dkOn=IPX?!!(IPX.state.open&&IPX.state.gi===IPX.deckGi()):!!Q.deck;  // fix10: the deck opens in the item panel
    const html=`<span class="gdsum">${H(parts.join(' · '))}</span><span class="gdtot">Deck, programs and options: ${fmt(tot)}¥</span><button type="button" class="ghost gdeckbtn" data-st="deck" aria-expanded="${dkOn}" aria-controls="${IPX?'b2item':'deckCard'}">${dkOn?'Close the deck':'Open the deck'}</button>`;
    if(!(old&&old.dataset.h===html)){if(old) old.remove(); d.innerHTML=html; d.dataset.h=html; nb.parentElement.insertBefore(d,nb.parentElement.querySelector('.gmore'));}}}
  document.body.classList.toggle('b2dk-shut',!!dk&&!Q.deck);}
// ---------- Between runs: tag the In play section's parts ----------
function tagPlay(){const sp=$('sec-play'); if(!sp||sp.dataset.brtag) return; sp.dataset.brtag='1'; let mode='brn';
  [...sp.children].forEach(el=>{if(el.tagName==='H2') return; if(el.tagName==='H3'&&/Spend Good Karma/.test(el.textContent)) mode='brk';
    if(el.matches('label[for="fNotes"]')||el.querySelector('#kEarned')||el.id==='kaBudget'||el.classList.contains('brk')) return; el.classList.add(mode);});
  ['kEarned','kSpent','kPoolBonus'].forEach(id=>{const l=document.querySelector(`label[for="${id}"]`); if(l) l.classList.add('brk');});
  const n=document.querySelector('label[for="nuyenNow"]'); if(n) n.classList.add('brn');}
// while a runner is being made, Notes sit under Concept in Identity and race (item 18); they go back to the Karma card after
let notesPh=null;
function moveNotes(on){const l=document.querySelector('label[for="fNotes"]'), c=document.querySelector('label[for="fConcept"]'); if(!l||!c) return;
  if(on&&!notesPh){notesPh=document.createComment('notes'); l.parentNode.insertBefore(notesPh,l); c.parentNode.insertBefore(l,c.nextSibling); l.classList.add('wide');}
  else if(!on&&notesPh){notesPh.parentNode.insertBefore(l,notesPh); notesPh.remove(); notesPh=null; l.classList.remove('wide');}}
// ---------- finished steps fold to their picks (walkthrough item 3, layout rule 4) ----------
// The step being worked on (Q.work) stays open. Once you move on (the steps window, Next or Back, or working in another step's
// cards), a finished step (ticked, nothing on the Checklist) folds to one line of what was picked; Rules folds once left.
// Clicking the line, or the step in the steps window, opens it again. Laptops only: phones already show one step at a time.
const FOLDABLE=['rules','prio','id','attr','magic','skills','gear','weap','contacts'];
function setWork(k){if(!k||Q.work===k) return; const was=Q.work; Q.work=k; if(was&&FOLDABLE.includes(was)&&!Q.left.includes(was)) Q.left.push(was); Q.left=Q.left.filter(x=>x!==k); Q.shut=Q.shut.filter(x=>x!==k); keepQ();}
// a step folds by itself once left when it's ticked (Rules always); Close folds any step without a Checklist line (Q.shut)
function foldOK(k){const m=mark(k); return onBuild()&&wide()&&FOLDABLE.includes(k)&&!skipped(k)&&m!=='warn'&&m!=='bad';}
function canFold(k){return foldOK(k)&&(k==='rules'||mark(k)==='ok');}
function folds(k){if(FIX) return false; // during a GM correction nothing folds: its Done and Cancel are in step 1, and what it opens shows
  return k!==Q.work&&(Q.left.includes(k)&&canFold(k)||Q.shut.includes(k)&&foldOK(k));}
// Close on an open step folds it now (the player, 2026-12-03: "a clickable close like there is an open"). Only on a step that
// could fold: one with a Checklist line never folds (layout rule 4), so a problem can't be tucked out of sight.
function closeStep(k){if(!foldOK(k)) return; if(!Q.shut.includes(k)) Q.shut.push(k); if(Q.work===k) Q.work='-'; keepQ(); update();
  const b=secs(k)[0]&&secs(k)[0].querySelector(':scope>.b2foldbar'); if(b&&!b.hidden) b.focus({preventScroll:true});}
const MODENAME={standard:'Standard priorities',more:'More Metahumans',house:'Any race, any priority'};
function foldSum(k){try{const P=S.prio||{}, j=a=>a.filter(Boolean).join(' · ');
  if(k==='rules'){const B=typeof booksOn==='function'?booksOn():{}, n=1+Object.values(B).filter(Boolean).length;
    return j([runner()?(S.entering?'Existing runner, entering':S.fromSheet?'Existing runner, in play':'Built here, in play'):'New runner',`${n} books in play`,MODENAME[S.mode]||'',S.optMeta?'Metavariants':'',S.optEF?'Edges and Flaws':'',S.lifestyleOff?'No lifestyle cost':'']);}
  if(k==='prio') return j([['race','Race'],['magic','Magic'],['attr','Attributes'],['skills','Skills'],['res','Resources']].map(([c,l])=>P[c]?l+' '+P[c]+(c==='res'&&isMagician()&&typeof FORCE!=='undefined'&&FORCE[P[c]]!=null?` (${FORCE[P[c]]} Force Points)`:''):''));
  if(k==='id'){const m=$('fMagic'), mt=m&&m.selectedOptions[0]?m.selectedOptions[0].textContent:''; return j([S.handle||S.name||'Unnamed',S.race,mt,isMagician()&&S.tradition?S.tradition:'']);}
  if(k==='attr') return j(ATTRS.map(([a,l])=>`${l} ${attrNow(a)}`));
  if(k==='magic') return j((S.powers||[]).map(p=>S.magic==='adept'?((POWERS[p.type]||{}).label||p.name||'Power')+(p.level&&p.level!=='S'&&p.level!=='D'?' '+p.level:''):(p.name||'Spell')+' '+(+p.cost||0)))||'Nothing picked';
  if(k==='skills') return j((S.skills||[]).slice().sort((a,b)=>(+b.rating||0)-(+a.rating||0)).map(x=>`${x.name} ${x.rating}`))+((S.langs||[]).length?` · ${S.langs.length} language${S.langs.length>1?'s':''}`:'');
  if(k==='gear'){const c=S._calc||{}, n=(S.gear||[]).length; return j([`${n} item${n===1?'':'s'}`,c.resLeft!=null?`${fmt(c.resLeft)}¥ left`:'',c.ess!=null?`Essence ${c.ess}`:'']);}
  if(k==='weap'){const W=g=>typeof WSTAT!=='undefined'&&WSTAT[g.key]||typeof MSTAT!=='undefined'&&MSTAT[g.key]||typeof ASTAT!=='undefined'&&ASTAT[g.key];
    const L=(S.gear||[]).filter(W), away=L.filter(g=>g.at&&(typeof stashable!=='function'||stashable(g))), on=L.filter(g=>!away.includes(g));
    const nm=g=>g.name||(GEARDB[g.key]||{}).n||g.key; return j([...on.slice(0,6).map(nm),on.length>6?`+${on.length-6} more`:'',away.length?`${away.length} stashed`:''])||'Nothing carried';}
  if(k==='contacts') return j((S.contacts||[]).map(c=>(c.name||'Unnamed')+(c.level&&c.level!=='Contact'?` (${c.level})`:'')));
  }catch(e){} return '';}
function drawFolds(){const ae=document.activeElement, a=ae&&ae.closest&&ae.closest('.layout .col')&&ae!==document.body?ae:(secs(Q.work)[0]||null);
  const t0=a&&a.isConnected?a.getBoundingClientRect().top:null; let changed=false;
  STEPS.forEach(([k,n],i)=>{const f=folds(k); secs(k).forEach((c,j)=>{
    if(c.classList.contains('b2folded')!==f){changed=true; c.classList.toggle('b2folded',f);} c.classList.toggle('b2foldrest',f&&j>0);
    if(j) return; let x=c.querySelector(':scope>.b2foldx'); const cx=!f&&foldOK(k);
    if(cx&&!x){x=document.createElement('button'); x.type='button'; x.className='b2foldx ghost'; x.dataset.st='stclose'; x.dataset.k=k; x.textContent='Close'; x.setAttribute('aria-label',`Close step ${i+1}, ${n}, to one line`); c.insertBefore(x,c.firstChild);}
    if(x) x.hidden=!cx;
    let bar=c.querySelector(':scope>.b2foldbar');
    if(!f){if(bar) bar.hidden=true; return;}
    if(!bar){bar=document.createElement('button'); bar.type='button'; bar.className='b2foldbar'; bar.dataset.stGo=k; c.insertBefore(bar,c.firstChild);}
    const sum=foldSum(k)||'Nothing filled in yet', html=`<span class="b2fold-n" aria-hidden="true">${i+1}</span><span class="b2fold-t">${H(n)}</span><span class="b2fold-s">${H(sum)}</span><span class="b2fold-o" aria-hidden="true">Open</span>`;
    if(bar.dataset.h!==html){bar.innerHTML=html; bar.dataset.h=html; bar.setAttribute('aria-label',`Open step ${i+1}, ${n}: ${sum}`);} bar.hidden=false;});});
  if(changed&&t0!=null&&a.isConnected){const t1=a.getBoundingClientRect().top; if(Math.abs(t1-t0)>1) window.scrollBy(0,t1-t0);}}
// ---------- a brief flash on numbers that changed (walkthrough item 11) ----------
// Marked with data-fx (attribute lines, summary card). After a redraw, a number that moved shows its +1 or −1 for a moment.
let FXPREV={}, FXSID=null; const FXON={}; // FXON: flashes still running, put back on the fresh elements after another redraw
const FXMS=1400;
function fxPass(){const sid=(S&&S.id)||'', now={}, t=Date.now(); const first=FXSID!==sid; FXSID=sid;
  $$('[data-fx]').forEach(el=>{const k=el.dataset.fx, m=String(el.textContent).match(/-?\d+(\.\d+)?/); if(!m) return; const v=+m[0]; now[k]=v;
    if(!first&&k in FXPREV&&FXPREV[k]!==v){const d=+(v-FXPREV[k]).toFixed(2); FXON[k]={d:(d>0?'+':'−')+Math.abs(d),t0:t};}
    const f=FXON[k]; if(!f||t-f.t0>=FXMS){delete FXON[k]; return;}
    if(el.classList.contains('fxon')&&el.dataset.d===f.d) return;
    el.dataset.d=f.d; el.style.animationDelay=`-${t-f.t0}ms`; el.classList.add('fxon'); clearTimeout(el._fxt); el._fxt=setTimeout(()=>el.classList.remove('fxon'),FXMS-(t-f.t0));});
  FXPREV=now;}
// ---------- the route on the Skill Web (walkthrough item 14) ----------
// The icon by "Check a skill" shows how the skill being checked defaults: our own chain drawing from the data in
// shared/skillweb.js (never the book's chart): the skill, each +2 circle on the way, and the skill or attribute you'd use,
// with the other routes as buttons and the rest of that part of the web as dimmed names. Popover rules: opens on a click,
// a click outside or Escape closes it, and nothing in it rolls or spends. A bottom sheet on phones.
const SWP={open:false,pick:0,btn:null};
const swName=n=>SKILLWEB.ATTRS.includes(n)?n.charAt(0)+n.slice(1).toLowerCase():(typeof swLabel==='function'?swLabel(n):n);
function swSection(t){const adj=new Map(), add=(a,b)=>{if(!adj.has(a)) adj.set(a,[]); adj.get(a).push(b);}; SKILLWEB.EDGES.forEach(([a,b])=>{add(a,b); add(b,a);});
  const seen=new Set([t]), q=[t]; while(q.length){const n=q.shift(); for(const m of adj.get(n)||[]) if(!seen.has(m)){seen.add(m); q.push(m);}}
  return {ends:[...SKILLWEB.ATTRS.filter(a=>seen.has(a)),...SKILLWEB.SKILLS.filter(x=>seen.has(x))],circles:[...seen].filter(n=>SKILLWEB.DOT.has(n)).length};}
function swpHTML(){const t=typeof SWSEL!=='undefined'?SWSEL:null; if(!t) return '';
  const have=typeof swHave==='function'?swHave():{}, base=typeof SWBASE!=='undefined'?SWBASE:4, sec=swSection(t);
  const head=`<div class="swp-h"><span><span class="b2k">Skill Web</span><b>${H(swName(t))}</b></span><button type="button" class="swp-x ghost" data-swp="close" aria-label="Close">×</button></div>`;
  const foot=`<p class="note swp-f">Each circle on the way adds 2 to the target number (core p. 66–69).</p>`;
  if((t==='Sorcery'||t==='Conjuring')&&S.magic==='none') return head+`<p>Only magically active characters can use ${H(t)} at all (core p. 45).</p>`+foot;
  if(have[t]) return head+`<p>You have it at <b>${have[t].r}</b>${have[t].chip?' on a chip':''}: no defaulting needed.</p>`+foot;
  const O=typeof swOptions==='function'?swOptions(t,base):[]; if(!O.length) return head+`<p><b>Can't default.</b> Nothing you have connects to it.</p>`+foot;
  const i=Math.min(SWP.pick,O.length-1,3), o=O[i], path=(o.path||[]).slice().reverse(), lit=new Set(path);
  const chain=path.filter(n=>!/^j:/.test(n)).map(n=>SKILLWEB.DOT.has(n)?`<span class="swp-c" title="${H(SKILLWEB.DOT.get(n))}">+2</span>`:`<span class="swp-n${n===t?' t':n===o.web?' f':''}">${H(swName(n))}</span>`).join('<span class="swp-l" aria-hidden="true"></span>');
  return head+`<p class="swp-ans"><b>${H(swName(t))} → ${H(o.from)}</b>: ${o.circles} circle${o.circles===1?'':'s'}, target number +${o.tn}, ${o.dice} ${o.dice===1?'die':'dice'}</p>`+
    `<div class="swp-chain" role="img" aria-label="Route from ${H(swName(t))} to ${H(o.from)} through ${o.circles} circle${o.circles===1?'':'s'}">${chain}</div>`+
    (O.length>1?`<div class="swp-opts" role="group" aria-label="Routes, best first">${O.slice(0,4).map((x,j)=>`<button type="button" class="swp-o" data-swp="pick" data-i="${j}" aria-pressed="${j===i}">${H(x.from)} <span>+${x.tn}</span></button>`).join('')}</div>`:'')+
    `<div class="swp-sec"><span class="b2k">This part of the web: ${sec.ends.length} names, ${sec.circles} circles</span><div class="swp-chips">${sec.ends.map(n=>`<span class="swp-ch${lit.has(n)?' on':''}">${H(swName(n))}</span>`).join('')}</div></div>`+foot;}
function swpDraw(){let p=$('b2swpop'); if(!SWP.open){if(p) p.hidden=true; const sc=$('b2swscrim'); if(sc) sc.hidden=true; return;}
  if(!p){p=document.createElement('div'); p.id='b2swpop'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','Skill Web route'); document.body.appendChild(p);
    const sc=document.createElement('div'); sc.id='b2swscrim'; sc.hidden=true; document.body.appendChild(sc);}
  p.innerHTML=swpHTML(); p.hidden=false; const phone=!wide(); p.classList.toggle('sheet',phone); $('b2swscrim').hidden=!phone;
  if(!phone&&SWP.btn&&SWP.btn.isConnected){const r=SWP.btn.getBoundingClientRect(), w=Math.min(448,window.innerWidth-32);
    p.style.width=w+'px'; p.style.left=Math.max(16,Math.min(r.right-w,window.innerWidth-w-16))+'px';
    p.style.maxHeight=(window.innerHeight-16)+'px'; p.style.overflow='auto'; const h=p.offsetHeight, below=r.bottom+8;
    // 2026-12-26: when it fits neither below nor above the button it used to hang off the bottom of the window; now it is kept inside
    p.style.top=(below+h<=window.innerHeight-8?below:r.top-8-h>8?r.top-8-h:Math.max(8,window.innerHeight-8-h))+'px';}
  else{p.style.width=''; p.style.left=''; p.style.top=''; p.style.maxHeight=''; p.style.overflow='';}}
function swpOpen(on,btn){SWP.open=on; if(btn) SWP.btn=btn; if(on) SWP.pick=0; $$('[data-swmap]').forEach(b=>b.setAttribute('aria-expanded',String(on))); swpDraw();
  if(on){const x=document.querySelector('#b2swpop .swp-x'); if(x) x.focus();} else if(SWP.btn&&SWP.btn.isConnected) SWP.btn.focus();}
document.addEventListener('click',e=>{const t=e.target; if(!t||!t.closest) return;
  const b=t.closest('[data-swmap]'); if(b){swpOpen(!SWP.open,b); return;}
  const a=t.closest('[data-swp]'); if(a){if(a.dataset.swp==='close') swpOpen(false); else if(a.dataset.swp==='pick'){SWP.pick=+a.dataset.i; swpDraw(); const n=document.querySelector(`#b2swpop [data-swp="pick"][data-i="${SWP.pick}"]`); if(n) n.focus();} return;}
  if(SWP.open&&!t.closest('#b2swpop')) swpOpen(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SWP.open){e.preventDefault(); swpOpen(false);}});
window.addEventListener('resize',()=>{if(SWP.open) swpDraw();});
window.addEventListener('scroll',()=>{if(SWP.open&&wide()) swpOpen(false);},{passive:true});
// ---------- Finish the build (item 4): the last card of Save and finish ----------
let FIN={gm:false,note:'',msg:''};
const leftLines=()=>$$('#issues li[data-step]').filter(x=>!x.classList.contains('ok')&&!x.classList.contains('info'));
function finReady(){const n=leftLines().length; return !n||(FIN.gm&&FIN.note.trim()!=='');}
function drawFinish(){const f=$('sec-finish'); if(!f) return;
  if(entering()){const html=`<h2>Finish entering</h2><p class="note">Press this once everything on the sheet is in. From then on Good Karma is spent in Progression: raises, new skills, spells and foci are bought with Karma, and gear can be paid from nuyen on hand. The rules, priorities, race and magic lock; a GM correction in step 1 can still open them.</p><div class="row"><button type="button" class="primary" data-st="entered">Finish entering</button></div>`;
    if(f.dataset.h!==html){f.innerHTML=html; f.dataset.h=html;} return;}
  if(!creating()){if(f.innerHTML){f.innerHTML=''; f.dataset.h='';} return;}
  const n=leftLines().length;
  const html=`<h2>Finish the build</h2><p class="note">Finishing locks the rules, priorities, race and magic. Your starting cash goes into Nuyen on hand, and from then on Good Karma is spent in Progression. A GM correction in step 1 can still open the build later.</p>`+
    (n?`<p class="b2finleft"><b>${n} on the Checklist.</b> Clear ${n>1?'them':'it'} first, or finish with your GM's okay.</p><label class="bk" for="finGm"><input type="checkbox" id="finGm"${FIN.gm?' checked':''}> My GM okays what's left</label>`+
      `<label for="finNote"${FIN.gm?'':' hidden'}>What the GM okayed<input id="finNote" placeholder="e.g. GM: fine to leave 2 skill points unspent"></label>`:'')+
    `<div class="row"><button type="button" class="primary" data-st="finish">Finish the build</button><span class="note" id="finMsg" role="status"></span></div>`;
  if(f.dataset.h!==html){f.innerHTML=html; f.dataset.h=html;}
  const ni=$('finNote'); if(ni&&ni.value!==FIN.note) ni.value=FIN.note;
  const b=f.querySelector('[data-st="finish"]'); if(b) b.disabled=!finReady();
  const m=$('finMsg'); if(m) m.textContent=FIN.msg||'';}
function finish(){const n=leftLines().length; if(!finReady()) return;
  if(n) S.gmFix=(S.gmFix||[]).concat([{d:today(),note:'Finished with the GM\'s okay: '+FIN.note.trim(),parts:[`${n} Checklist item${n>1?'s':''} left`]}]);
  FIN={gm:false,note:'',msg:''}; if(typeof establish==='function') establish(true); else S.established=true;
  afterFinish();}
function doneEntering(){S.entering=false; if(typeof establish==='function') establish(true); afterFinish();}
// after finishing: stay on Between runs, now with its Karma, nuyen, Stash and Save and share tabs
function afterFinish(){Q.cur='between'; setWork('between'); keepQ(); render();
  const b=$('sec-export'); if(b&&b.offsetParent!==null) b.scrollIntoView({block:'start'});
  const h=b&&b.querySelector('h2'); if(h){h.tabIndex=-1; h.focus({preventScroll:true});}}
// ---------- in play: the build locks, with a logged GM correction ----------
let FIX=null;   // {snap,note} while a correction is open
const FIXKEYS=['mode','established','books','optMeta','optEF','prio','race','magic','attrs','skills','langs','ef'];
const FIXNAME={mode:'Rules',established:'Established runner',books:'Books in play',optMeta:'Companion options',optEF:'Companion options',prio:'Priorities',race:'Race',magic:'Magic',attrs:'Attributes',skills:'Skills',langs:'Languages',ef:'Edges and Flaws'};
// Attributes and Skills aren't locked: in play they show the ratings only (raises are in Progression) and nothing to type into
function lockEls(){const L=[$('sec-prio'),$('modeSeg'),document.querySelector('#sec-rules label.estab'),$('bookRow'),$('optRow'),$('efBox')];
  ['fRace','fMagic'].forEach(id=>{const x=$(id); if(x&&x.closest('label')) L.push(x.closest('label'));}); return L.filter(Boolean);}
function lockBuild(on){lockEls().forEach(el=>{el.inert=!!on; el.classList.toggle('b2locked',!!on);});}
// sections that are only partly locked say which parts
const LOCKNOTE={'sec-rules':'In play, the books, Companion options and priority rules are locked. GM correction opens them.',
  'sec-id':'In play, race, magic, and Edges and Flaws are locked. Name, street name, tradition and concept stay open.'};
function lockNotes(on){Object.entries(LOCKNOTE).forEach(([id,t])=>{const s=$(id); if(!s) return; let n=s.querySelector('.b2locknote');
  if(on){if(!n){n=document.createElement('p'); n.className='note b2locknote'; n.textContent=t; const h=s.querySelector(id==='sec-rules'?'#kindRow':'h2'); s.insertBefore(n,h?h.nextSibling:s.firstChild);}} else if(n) n.remove();});}
const today=()=>{const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
// step 1: what are you making? A new runner (creation rules) or an existing one; its state, the GM correction and the log
function drawKind(){const r=$('kindRow'); if(!r) return; const est=runner(), ent=entering(), play=est&&!ent, log=(S.gmFix||[]).slice().reverse();
  const card=(v,on,t,d)=>`<label class="bkc${on?' on':''}" for="kind_${v}"><input type="radio" name="b2kind" id="kind_${v}" value="${v}"${on?' checked':''}${play?' disabled':''}><span><b>${t}</b><small>${d}</small></span></label>`;
  // in play the ticked card says how the runner was made: built here (New runner) or copied in from a sheet (Existing runner)
  let st='';
  if(ent) st=`<p class="b2kst" role="status"><b>Entering from the sheet.</b> Type in the ratings, spells, gear and contacts as they are on the sheet: nothing costs Karma or nuyen. When it's all in, press Finish entering in step 10.</p>`;
  else if(play) st=`<p class="b2kst" role="status"><b>In play.</b> Good Karma is spent in Progression. Gear can be paid from nuyen on hand. The rules, priorities, race and magic are locked.</p>`+
    (FIX?`<div class="b2fix" role="group" aria-label="GM correction"><p class="b2fixon"><b>Open for a GM correction.</b> Change what the GM approved, then press Done. Attributes and skills take typed ratings until then. Cancel puts everything back.</p>
      <label for="b2fixNote">What the GM approved<input id="b2fixNote" placeholder="e.g. GM: swap Firearms 4 for Pistols 5"></label>
      <div class="row"><button type="button" class="primary" data-st="fixdone">Done</button><button type="button" data-st="fixcancel">Cancel</button><span class="note" id="b2fixMsg" role="status">${H(FIX.msg||'')}</span></div></div>`
    :`<div class="row"><button type="button" data-st="fix">GM correction…</button><span class="note">Opens the build for a change the GM approved, logged with their note.</span></div>`)+
    (log.length?`<h3>Corrections</h3><ul class="b2fixlog">${log.map(f=>`<li><span class="mono">${H(f.d)}</span> · ${H(f.note)}${f.parts&&f.parts.length?` <span class="note">(${H(f.parts.join(', '))})</span>`:''}</li>`).join('')}</ul>`:'');
  const html=`<span class="k">What are you making?</span><div class="bkgrid">${card('new',!est||(play&&!S.fromSheet),'New runner','Built step by step with the creation rules: priorities, point budgets, ratings of 6 at most and starting cash <span class="pg">p. 43–47</span>')}${card('old',est&&!(play&&!S.fromSheet),'Existing runner','Typed in from a sheet, or already played. The creation limits are off; the book’s other rules still warn.')}</div>${st}`;
  if(r.dataset.h!==html){r.innerHTML=html; r.dataset.h=html;}
  if(FIX){const n=$('b2fixNote'); if(n){if(document.activeElement!==n&&n.value!==(FIX.note||'')) n.value=FIX.note||''; if(FIX.focus){FIX.focus=false; n.focus();}}}}
function snapBuild(){const o={}; FIXKEYS.forEach(k=>{o[k]=JSON.stringify(S[k]===undefined?null:S[k]);}); return o;}
function fixStart(){FIX={snap:snapBuild(),note:'',focus:true}; window.B2FIX=true; lockBuild(false); render();}
function fixEnd(keep){if(!FIX) return; const now=snapBuild(), parts=[...new Set(FIXKEYS.filter(k=>now[k]!==FIX.snap[k]).map(k=>FIXNAME[k]))];
  if(keep){const note=(($('b2fixNote')||{}).value||'').trim();
    if(parts.length&&!note){FIX.msg='Add the GM\'s note first.'; FIX.focus=true; drawKind(); return;}
    if(parts.length) S.gmFix=(S.gmFix||[]).concat([{d:today(),note,parts}]);}
  else FIXKEYS.forEach(k=>{const v=JSON.parse(FIX.snap[k]); if(v===null) delete S[k]; else S[k]=v;});
  FIX=null; window.B2FIX=false; if(typeof save==='function') save(); render();
  const btn=document.querySelector('#kindRow [data-st="fix"]'); if(btn) btn.focus();}
function runnerPass(build){const on=build&&runner();
  document.body.classList.toggle('b2run',on);
  const bt=document.querySelector('#b2tabs [data-tab="build"]'); if(bt&&bt.textContent!=='Build') bt.textContent='Build';
  // every card has a title: on the Build tab the In play card is named for the tab it shows
  // the Karma card's budget line shows where Karma is spent: Between runs › Karma
  {const kb=$('kaBudget'); if(kb) kb.hidden=!(build&&(runner()||played())&&Q.brt==='karma');}
  if(!runner()&&FIX) FIX=null; window.B2FIX=!!FIX;
  const lk=on&&inPlay()&&!FIX; lockBuild(lk); lockNotes(lk);
  document.body.classList.toggle('b2fixing',!!FIX);
  drawKind();}
// ---------- drawing ----------
let busy=false;
function update(){if(busy) return; busy=true; try{
  const b=document.body, build=onBuild(), one=build&&!wide(), run=runner();
  b.classList.toggle('b2bd',build); b.classList.toggle('b2one',one);
  {const sid=(S&&S.id)||''; if(Q.sid!==sid){Q.sid=sid; Q.left=[]; Q.shut=[]; Q.work=cur(); keepQ();} if(!Q.work) Q.work=cur();}
  const cre=build&&creating(); b.classList.toggle('b2cre',cre);
  STEPS[STEPS.length-1][1]='Save and finish'; // every runner (page plan, 2026-12-04): Karma and nuyen are in After the session, the Stash and ammo on Game night
  b.classList.toggle('b2ent',build&&entering());
  moveNotes(true);
  $$('#sec-between [data-brt]').forEach(x=>{const on=x.dataset.brt===Q.brt; x.setAttribute('aria-selected',String(on)); x.tabIndex=on?0:-1;});
  runnerPass(build);
  if(skipped(cur())) setQ(nextFrom(cur(),1)||nextFrom(cur(),-1)||list()[0][0]);
  const inCur=new Set(secs(cur()).map(x=>x.id));
  $$('.layout .col>section.card').forEach(x=>x.classList.toggle('stp-off',one&&!inCur.has(x.id)));
  const nav=$('b2steps'); if(nav&&build){nav.setAttribute('aria-label','Steps'); nav.classList.toggle('tucked',tucked()); nav.innerHTML=winHTML();}
  if(!one) openSheet(false);
  drawBar(); drawFoot(); drawFor(); drawFinish(); gearPass(); drawFolds(); fxPass();
  }finally{busy=false;}}
function setCur(k){if(cur()===k) return; setQ(k); keepQ(); $$('#b2steps [data-st-go]').forEach(x=>x.setAttribute('aria-current',x.dataset.stGo===k?'step':'false')); drawFor();}
let lock=0;
function go(k){if(idx(k)<0&&OLDRUN[k]){if(k==='karma'||k==='save') Q.brt=k; k=OLDRUN[k];} if(idx(k)<0||skipped(k)) return;
  if(document.body.classList.contains('b2one')){setQ(k); setWork(k); keepQ(); openSheet(false); update();
    const col=document.querySelector('.layout .col'); if(col){const y=col.getBoundingClientRect().top+window.scrollY-cssPx('--jumpH')-8; window.scrollTo(0,Math.max(0,y));}
    const s=secs(k).find(x=>!x.hidden), h=s&&s.querySelector('h2'); if(h){h.tabIndex=-1; h.focus({preventScroll:true});}
    return;}
  setWork(k); update(); lock=Date.now()+1000; setCur(k); const s=secs(k).find(x=>!x.hidden&&x.offsetParent!==null); if(s) s.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'});}
let ticking=false;
function onScroll(){if(ticking) return; ticking=true; requestAnimationFrame(()=>{ticking=false;
  if(!onBuild()||!wide()||Date.now()<lock) return; const top=Math.max(cssPx('--jumpH')+cssPx('--stripH')+40,window.innerHeight*0.35); let c=list()[0][0];
  for(const [k] of list()){const s=secs(k).find(x=>!x.hidden&&x.offsetParent!==null); if(!s) continue; if(s.getBoundingClientRect().top<=top) c=k; else break;}
  setCur(c);});}
function card(id,step,label){const s=document.createElement('section'); s.className='card'; s.id=id; s.dataset.step=step; s.dataset.jump=label; return s;}
function mount(){const lay=document.querySelector('.layout'), col=lay&&lay.querySelector('.col'), rail=lay&&lay.querySelector('.rail');
  if(!lay||!col||$('b2steps')) return;
  const nav=document.createElement('nav'); nav.id='b2steps'; nav.className='b2steps'; nav.setAttribute('aria-label','Steps'); lay.insertBefore(nav,lay.firstChild);
  const bar=document.createElement('div'); bar.id='b2stepbar'; col.insertBefore(bar,col.firstChild);
  // step 10 (2026-12-04): Save and share, then Finish the build while making or entering a runner. The old Between runs tabs went:
  // Karma and nuyen to After the session, the Stash, ammo and injuries to Game night › Gear and ammo, Karma spends to Progression.
  const fin=card('sec-finish','between','Finish the build'); const ex=$('sec-export'); if(ex) ex.after(fin); else col.appendChild(fin);
  const foot=document.createElement('nav'); foot.id='b2stepnav'; foot.setAttribute('aria-label','Step by step'); col.appendChild(foot);
  const sheet=document.createElement('div'); sheet.id='b2stsheet'; sheet.hidden=true; document.body.appendChild(sheet);
  if(rail){const f=document.createElement('section'); f.id='b2forstep'; f.className='card'; f.hidden=true; f.setAttribute('aria-live','polite'); rail.insertBefore(f,rail.firstChild);}
  tagPlay();
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-st],[data-st-go],[data-brt]'); if(!t) return;
    if(t.dataset.brt){Q.brt=t.dataset.brt; keepQ(); update(); return;}
    if(t.dataset.stGo){e.preventDefault(); if(t.getAttribute('aria-disabled')!=='true') go(t.dataset.stGo); return;}
    const a=t.dataset.st;
    if(a==='tuck'||a==='open'){Q.tuck=a==='tuck'; keepQ(); update(); const f=document.querySelector(a==='tuck'?'#b2steps .b2st-open':'#b2steps .b2st-tuck'); if(f) f.focus(); return;}
    if(a==='sheet') return openSheet(true);
    if(a==='close') return openSheet(false);
    if(a==='back'||a==='next'){const k=nextFrom(cur(),a==='next'?1:-1); if(k) go(k); return;}
    if(a==='deck'){Q.deck=!Q.deck; keepQ(); update(); const btn=document.querySelector('#gearBody .gdeckbtn'); if(btn) btn.focus(); return;}
    if(a==='stclose') return closeStep(t.dataset.k);
    if(a==='finish') return finish();
    if(a==='entered') return doneEntering();
    if(a==='fix') return fixStart();
    if(a==='fixdone') return fixEnd(true);
    if(a==='fixcancel') return fixEnd(false);});
  document.addEventListener('focusin',e=>{const t=e.target; if(!t||!t.closest||t.closest('.b2foldbar')||t.closest('.b2foldx')||!onBuild()) return;
    const c=t.closest('.layout .col>section.card[data-step]'), k=c&&c.dataset.step; if(k&&k!==Q.work&&idx(k)>=0){setWork(k); update();}});
  document.addEventListener('input',e=>{if(FIX&&e.target&&e.target.id==='b2fixNote'){FIX.note=e.target.value; FIX.msg='';}
    if(e.target&&e.target.id==='finNote'){FIN.note=e.target.value; const b=document.querySelector('#sec-finish [data-st="finish"]'); if(b) b.disabled=!finReady();}});
  document.addEventListener('change',e=>{if(e.target&&e.target.id==='finGm'){FIN.gm=e.target.checked; update(); if(FIN.gm){const n=$('finNote'); if(n) n.focus();}}
    // step 1's choice: a new runner, or an existing one typed in from its sheet (locked once in play)
    if(e.target&&e.target.name==='b2kind'){const v=e.target.value;
      if(v==='old'&&!runner()){S.established=true; S.entering=true; S.fromSheet=true;}
      else if(v==='new'&&runner()&&!inPlay()){S.established=false; S.entering=false; S.fromSheet=false;}
      if(typeof save==='function') save(); render(); const x=$('kind_'+v); if(x) x.focus();}});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('b2stsheet').hidden){e.preventDefault(); return openSheet(false);}
    const t=e.target; if(t&&t.dataset&&t.dataset.brt&&(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='Home'||e.key==='End')){e.preventDefault();
      const i=BRT.indexOf(t.dataset.brt), j=e.key==='Home'?0:e.key==='End'?BRT.length-1:(i+(e.key==='ArrowRight'?1:-1)+BRT.length)%BRT.length;
      Q.brt=BRT[j]; keepQ(); update(); const n=document.querySelector(`#sec-between [data-brt="${BRT[j]}"]`); if(n) n.focus();}});
  const _render=render; render=function(){_render.apply(this,arguments); try{update();}catch(err){console.error(err);}};
  new MutationObserver(()=>{if(!busy) update();}).observe(document.body,{attributes:true,attributeFilter:['class']});
  if(mqWide.addEventListener) mqWide.addEventListener('change',update); else if(mqWide.addListener) mqWide.addListener(update);
  window.addEventListener('resize',()=>{if(Q.tuck==null) update();});
  window.addEventListener('scroll',onScroll,{passive:true});
  update();}
// for checks and for links: show a Between runs tab (on a phone this also opens that step)
function show(t){if(BRT.includes(t)) Q.brt=t; if(t!=='save'&&BRT.includes(t)&&window.SR2B2){if(t==='stash'&&SR2B2.setGv){SR2B2.setTab('night'); SR2B2.setGv('gear'); return;} SR2B2.setTab(t==='money'?'night':'after'); if(t==='money'&&SR2B2.setGv) SR2B2.setGv('gear'); return;}
  if(document.body.classList.contains('b2one')) Q.cur='between';
  keepQ(); update();}
window.SR2STEPS={Q,update,go,show,STEPS,creating,finish,closeStep};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
})();
