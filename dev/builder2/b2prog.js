// ---------- Progression (2026-12-04): every Good Karma spend in one place ----------
// The player's page plan (rulings register T-23, T-25; design board "Phase 4", row 14): raises, new skills and languages, spell
// Force, focus bonding and initiation live here and nowhere else; Build shows the ratings read-only once the runner is in play.
// Every choice shows its cost and what it changes before it's taken. A broken rule (above the racial maximum, past 1.5 x, not
// enough Good Karma) warns and opens a box under the row: with the GM's OK it goes ahead, logged "GM allows". Lower takes back a
// row's latest raise and returns its Karma, in any order; one bought before the last After the session needs the GM's OK and stays
// in the log as taken back. Costs and entries come from advTargets (core p. 190-191; spells p. 133; foci p. 137; GR p. 38).
const PG={fold:'',note:'',msg:'',force:{},go:''};
let PGOK=false, PGLAST=null;
// Game night's module (an enclosed script) hands out setTab and navSync on window.SR2B2
function pgTab(t){const u=window.SR2B2; if(u&&u.setTab) u.setTab(t);}
function pgOn(){return !!S.established&&!S.entering&&!window.B2FIX;}
// bought before the last After the session (an entry without a time counts as older once one has been saved)
function pgSettled(a){return !!S.lastAfter&&!(+a.t>=+S.lastAfter);}
function pgLast(f){const A=S.adv||[]; for(let i=A.length-1;i>=0;i--) if(f(A[i])) return i; return -1;}
// numbers as they would be after a raise: the entry goes in for a moment, the sheet is read, the entry comes out again
function pgAfter(entry,fn){S.adv=S.adv||[]; S.adv.push(Object.assign({cost:0},entry)); try{return fn();}finally{S.adv.pop();}}
function pgDesc(x){return x.label.replace(/(→ \d+).*$/,'$1');}

// ---------- what each raise changes (layout rule 5), numbers from the Builder's own sheet ----------
function pgAttrFx(k,x){
  const read=()=>{const T=sheetStats(); return {b:augAttr('body'),ov:natBody(),s:augAttr('str'),w:augAttr('wil'),rc:T.reaction,cp:T.cpool+((T.ar||{}).poolPenalty||0)};};
  const a=read(), b=pgAfter(x.entry,read), L=[];
  const ch=(f,name,unit,pg)=>{if(a[f]!==b[f]) L.push(`${name} ${a[f]} → <b>${b[f]}</b>${unit} (${pg})`);};
  if(k==='body'){ch('b','damage resistance',' dice','p. 91'); ch('ov','overflow',' boxes','p. 111');}
  ch('rc','Reaction','','p. 42'); ch('cp','Combat Pool','','p. 84');
  if(k==='str'&&a.s!==b.s){const kh=adeptOn()?S.powers.find(p=>p.type==='killing'):null, lv=kh?(kh.level||'M'):'M'; L.push(kh?`unarmed damage ${a.s}${lv} → <b>${b.s}${lv}</b> with Killing Hands (p. 126)`:`unarmed damage ${a.s}M → <b>${b.s}M</b> Stun (p. 101)`);}
  if(k==='wil'&&isMagician()) ch('w','Drain resistance',' dice','p. 128');
  return L.join(' · ');}
function pgSkillFx(s,pt,x){const cat=(SKILLDB[s.name]||{}).cat;
  if(cat==='Combat'&&s.name!=='Demolitions') return `${pt.part==='gen'?'attack dice':'attack dice with '+esc(pt.label)} ${pt.r} → <b>${pt.r+1}</b>; Combat Pool can add up to ${pt.r+1} (p. 84)`;
  if(/^Sorcery/.test(s.name||'')&&isMagician()){const m=()=>bestRating(/^sorcery/i)+powerFoci(); const a=m(), b=pgAfter(x.entry,m); return a!==b?`Magic Pool ${a} → <b>${b}</b> (p. 85)`:'';}
  return '';}

// ---------- one row: its cells, Lower, Raise, and the box under it ----------
function pgRow(cells,cols,o){const up=o.x, lo=o.lo, fold=up&&PG.fold==='up:'+up.id?'up':lo!=null&&lo>=0&&PG.fold==='down:'+lo?'down':'';
  const btns=(o.chip?`<span class="pgchip">${o.chip}</span>`:'')+(lo!=null&&lo>=0?`<button type="button" class="ghost pglo" data-pgdown="${lo}">${esc(o.loLab)} · ${S.adv[lo].cost} back</button>`:'')+
    (up?`<button type="button" class="pgup" data-pgup="${esc(up.id)}" aria-expanded="${fold==='up'}">${esc(o.upLab)} · ${up.cost} Karma</button>`:'')+(o.extra||'');
  let h=`<tr>${cells}<td class="pgact"><div class="pgbtns">${btns}</div></td></tr>`;
  if(fold) h+=`<tr class="pgfoldr"><td colspan="${cols}">${pgFoldHTML(fold==='up'?o.why:pgBackWhy(S.adv[lo]),fold==='up'?`${o.yes||'Raise anyway'}, GM allows · ${up.cost} Karma`:`Take it back, GM allows · ${S.adv[lo].cost} back`)}</td></tr>`;
  return h;}
function pgFoldHTML(msg,yes){return `<div class="pgfold" role="group" aria-label="Needs the GM's OK"><p>${msg}</p><label for="pgNote">GM's note<input id="pgNote" value="${esc(PG.note)}" placeholder="What the GM allowed, and why"></label><div class="row"><button type="button" class="primary" data-pgyes>${yes}</button><button type="button" class="ghost" data-pgno>Cancel</button></div></div>`;}
function pgBackWhy(a){return `That was bought${a&&a.d?' on '+esc(a.d):''}, before the last After the session. Taking it back changes play that already happened, so it needs the GM's OK. It stays in the Karma log, marked as taken back.`;}
function pgShortWhy(c){const av=karmaAvail(); return c>av?` It costs ${c} and ${av} is left, so Good Karma would go to ${av-c}.`:'';}

// ---------- a new concentration or specialization (core p. 191) ----------
// A concentration starts one above the general skill and costs 1.5 × that, rounded up (the book's example: Firearms 4, Pistols at
// 5 for 8 Karma); a specialization starts one above what it narrows (a concentration, or the general skill) and costs 1 × that.
// It's kept as a skill raise entry (isNew), so it shows as its own row, rises on its own, and Lower takes it back.
function pgNarOpts(){const s=S.skills.find(x=>x.name&&x.name===$('pgNarSkill').value); if(!s) return []; const P=skillParts(s), gen=P.find(p=>p.part==='gen'), o=[];
  if(gen){o.push({v:'conc',l:`Concentration of ${s.name} (${gen.r})`,part:'conc',base:gen.r,mult:1.5,under:''}); o.push({v:'spec:',l:`Specialization of ${s.name} (${gen.r})`,part:'spec',base:gen.r,mult:1,under:''});}
  P.filter(p=>p.part==='conc').forEach(c=>o.push({v:'spec:'+c.label,l:`Specialization of ${c.label} (${c.r})`,part:'spec',base:c.r,mult:1,under:c.label}));
  return o;}
function pgNarPick(){const O=pgNarOpts(); return O.find(x=>x.v===$('pgNarKind').value)||O[0]||null;}
function pgNarDraw(){const sk=$('pgNarSkill'); if(!sk) return; const cur=sk.value, L=S.skills.filter(s=>s.name&&skillParts(s).some(p=>p.part==='gen'));
  sk.innerHTML='<option value="">Choose a skill…</option>'+L.map(s=>`<option value="${esc(s.name)}"${s.name===cur?' selected':''}>${esc(s.name)}</option>`).join('');
  const ks=$('pgNarKind'), kc=ks.value, O=pgNarOpts(); ks.innerHTML=O.length?O.map(o=>`<option value="${esc(o.v)}"${o.v===kc?' selected':''}>${esc(o.l)}</option>`).join(''):'<option value="">Pick a skill first</option>'; ks.disabled=!O.length;
  const o=pgNarPick(), db=(SKILLDB[sk.value]||{}).concs||{}, names=Object.keys(db);
  $('pgNarList').innerHTML=o&&o.part==='conc'?names.map(k=>`<option value="${esc(k)}"></option>`).join(''):'';
  const hint=o&&o.part==='spec'?(o.under&&typeof db[o.under]==='string'&&db[o.under]?db[o.under]:'A specific weapon, technique or item'):'';
  $('pgNarName').placeholder=!o?'Pick a skill first':o.part==='conc'?(names.length?'e.g. '+names[0]:'Name the concentration'):hint;
  const b=$('pgNarBuy'); if(!o){b.textContent='Add'; b.disabled=true; return;} const to=o.base+1, c=Math.ceil(o.mult*to); b.disabled=false; b.textContent=`Add at ${to} · ${c} Karma`;}
function pgNarBuy(){const s=S.skills.find(x=>x.name&&x.name===$('pgNarSkill').value), o=pgNarPick(), n=$('pgNarName').value.trim();
  if(!s||!o){PG.msg='Pick the skill to narrow first.'; pgDraw(); return;}
  const kind=o.part==='conc'?'concentration':'specialization';
  if(!n){PG.msg=`Name the ${kind} first.`; pgDraw(); $('pgNarName').focus(); return;}
  if(skillParts(s).some(p=>p.label.toLowerCase()===n.toLowerCase())){PG.msg=`${s.name} already has ${n}.`; pgDraw(); return;}
  const to=o.base+1, c=Math.ceil(o.mult*to); if(karmaShort(c)) return;
  pgBuy({label:`${n}, a new ${kind} of ${o.under||s.name}, at ${to}`,cost:c,entry:{kind:'skill',skill:s.name,part:o.part,label:n,to,under:o.under||undefined,isNew:true}},false);
  $('pgNarName').value=''; pgNarDraw();}

// ---------- buying and taking back ----------
function pgBuy(x,gm,note){S.adv=S.adv||[]; const e=Object.assign({t:Date.now(),d:pgDate(),cost:x.cost,desc:pgDesc(x)},x.entry); if(gm){e.gm=true; if(note) e.note=note;}
  if(x.entry.kind==='spellF'){const sp=S.powers.find(p=>p.name===x.entry.name); if(sp) sp.cost=x.entry.to;}
  if(x.entry.kind==='lang'){const L=(S.langs||[])[x.entry.idx]; if(L){e.from=+L.rating||0; L.rating=x.entry.to;}}
  S.adv.push(e); PG.fold=''; PG.note=''; PG.msg=`${e.desc}: ${x.cost} Karma spent.`; render();}
function pgBack(i,gm,note){const a=(S.adv||[])[i]; if(!a) return;
  if(a.kind==='init'&&+a.grade<initGrade()){PG.fold=''; PG.msg='Take back the highest grade first.'; pgDraw(); return;}
  if(a.kind==='spell') S.powers=S.powers.filter(p=>p.lid!==a.lid);
  if(a.kind==='spellF'){const sp=S.powers.find(p=>p.name===a.name); if(sp&&+sp.cost===+a.to) sp.cost=a.from;}
  if(a.kind==='newlang') S.langs=(S.langs||[]).filter(L=>L.lid!==a.lid);
  if(a.kind==='lang'&&a.from!=null){const L=(S.langs||[])[a.idx]; if(L&&+L.rating===+a.to) L.rating=a.from;}
  S.adv.splice(i,1);
  if(gm) S.advBack=(S.advBack||[]).concat([{desc:a.desc||a.label||'',cost:+a.cost||0,d:a.d||'',back:pgDate(),gm:true,note:note||''}]);
  PG.fold=''; PG.note=''; PG.msg=`${a.desc||a.label} taken back: ${a.cost} Karma back.`; render();}
// other spends (a new skill, initiation, a group's dues) go through their own buttons; when Good Karma would go below zero they ask
// for the GM's OK in a box at the end of their card instead of refusing (karmaShort calls this)
function pgShortAsk(c,av){const b=PGLAST, card=b&&b.closest('section.card'); if(!card) return false;
  let box=card.querySelector(':scope>.pgshort'); if(!box){box=document.createElement('div'); box.className='pgshort'; card.appendChild(box);}
  PG.retry=b; box.innerHTML=pgFoldHTML(`That costs ${c} Karma and ${av} is left, so Good Karma would go to ${av-c}.`,`Spend it anyway, GM allows · ${c} Karma`).replace('data-pgyes','data-pgshortyes').replace('data-pgno','data-pgshortno');
  const n=box.querySelector('#pgNote'); if(n) n.focus(); return true;}

// ---------- drawing ----------
function pgBudgetHTML(){const av=karmaAvail(), e=+S.kEarned||0, pct=e>0?Math.max(0,Math.min(100,Math.round(100*av/e))):0;
  return `<div class="row" style="justify-content:space-between"><span class="small"><b>Good Karma to spend</b></span><span class="pill${av<0?' bad':''}">${av}</span></div><div class="bar${av<0?' over':''}"><i style="width:${pct}%"></i></div><span class="note">${e} earned · ${e-av} spent</span>`;}
function pgDraw(){const wrap=$('b2prog'); const tb=document.querySelector('#b2tabs [data-tab="prog"]'); if(tb) tb.hidden=!pgOn();
  if(window.SR2B2&&window.SR2B2.navSync) window.SR2B2.navSync();
  if(!wrap||!document.body.classList.contains('b2pg')) return;
  if(!pgOn()){pgTab('build'); return;}
  const T=advTargets(), av=karmaAvail(), f=document.activeElement, fk=f&&wrap.contains(f)?(f.id||[...f.attributes].filter(a=>/^data-pg/.test(a.name)).map(a=>a.name+'='+a.value).join('|')):'';
  $('pgBudget').innerHTML=pgBudgetHTML();
  {const m=$('pgMsg'); m.textContent=PG.msg||''; m.hidden=!PG.msg;}
  // Practice, idea 1 (2026-12-04; page plan): try a spend on a copy first, with the practice session the Builder already has
  {const t=$('pgTry'); if(t) t.innerHTML=(()=>{const on=window.SR2B2&&SR2B2.practicing&&SR2B2.practicing(); return on?'Practice session: what you change here is undone when you end practice, unless you keep it.':'Not sure yet? <button type="button" class="ghost" data-b2a="prac">Try it first</button> starts a practice session: change things, roll with them on Game night, then end practice to put the runner back.';})();}
  // attributes
  $('pgAttrBody').innerHTML=ATTRS.map(([k,l])=>{const x=T.find(t=>t.id==='attr:'+k), n=attrNow(k), a=augAttr(k), mx=attrMax(k);
    const far=x&&/past 1\.5/.test(x.label), over=x&&(far||/above racial max/.test(x.label)), short=x&&x.cost>av, to=x?(x.label.match(/→ (\d+)/)||[])[1]:'';
    let why=''; if(over) why=`${l} ${to} is above the racial maximum of ${mx}. The book allows it at double cost (${x.cost} instead of ${to}) with the GM's OK (p. 190).`;
    if(far) why+=' It is also past 1.5 × the maximum, which the book asks GMs to discourage.'; if(x) why=(why+pgShortWhy(x.cost)).trim();
    const fx=x?pgAttrFx(k,x):'', lo=pgLast(e=>e.kind==='attr'&&e.key===k);
    return pgRow(`<td><b>${l}</b>${fx?`<small class="afx">Raising it: ${fx}</small>`:''}</td><td class="n big" data-l="Rating">${a>n?`${a} <span class="note">(natural ${n})</span>`:n}</td><td class="n" data-l="Racial max">${mx}</td>`,4,
      {x, upLab:`Raise to ${to}`, why, chip:far?'Raise goes past 1.5 × racial max':over?'Raise goes past racial max':short?'Not enough Karma':'', lo, loLab:`Lower to ${n-1}`});}).join('');
  // skills, skills learned with Karma, languages
  {const rows=[];
   S.skills.filter(s=>s.name).forEach(s=>{skillParts(s).forEach(pt=>{const x=T.find(t=>t.id===`sk:${s.name}:${pt.part}:${pt.label}`); if(!x) return; const nm=pt.part==='gen'?esc(s.name):`${esc(s.name)} <span class="note">${pt.part==='conc'?'concentration':'specialization'}:</span> ${esc(pt.label)}`;
     const fx=pgSkillFx(s,pt,x), lo=pgLast(e=>e.kind==='skill'&&e.skill===s.name&&e.part===pt.part&&e.label===pt.label);
     rows.push(pgRow(`<td><b>${nm}</b>${fx?`<small class="afx">Raising it: ${fx}</small>`:''}</td><td class="n big" data-l="Rating">${pt.r}</td>`,3,{x,upLab:`Raise to ${pt.r+1}`,why:pgShortWhy(x.cost).trim(),yes:'Spend anyway',chip:x.cost>av?'Not enough Karma':'',lo,loLab:lo>=0&&S.adv[lo].isNew?'Take it back':`Lower to ${pt.r-1}`}));});});
   Object.entries(advSkills()).forEach(([n,r])=>{const x=T.find(t=>t.id==='ns:'+n); const lo=pgLast(e=>(e.kind==='newskill')&&e.label===n);
     rows.push(pgRow(`<td><b>${esc(n)}</b><small class="afx">Learned with Karma</small></td><td class="n big" data-l="Rating">${r}</td>`,3,{x,upLab:`Raise to ${r+1}`,why:x?pgShortWhy(x.cost).trim():'',yes:'Spend anyway',chip:x&&x.cost>av?'Not enough Karma':'',lo,loLab:r>1?`Lower to ${r-1}`:'Forget it'}));});
   (S.langs||[]).forEach((L,i)=>{if(!L.name) return; const x=T.find(t=>t.id==='lang:'+i); const lo=pgLast(e=>(e.kind==='lang'&&+e.idx===i)||(e.kind==='newlang'&&e.lid&&e.lid===L.lid));
     const loLab=lo>=0&&S.adv[lo].kind==='newlang'?'Forget it':`Lower to ${(+L.rating||0)-1}`;
     rows.push(pgRow(`<td><b>${esc(L.name)}</b><small class="afx">Language${L.karma?', learned with Karma':''}</small></td><td class="n big" data-l="Rating">${+L.rating||0}</td>`,3,{x,upLab:`Raise to ${(+L.rating||0)+1}`,why:x?pgShortWhy(x.cost).trim():'',yes:'Spend anyway',chip:x&&x.cost>av?'Not enough Karma':'',lo,loLab}));});
   $('pgSkillBody').innerHTML=rows.join('')||'<tr><td colspan="3" class="note">No skills on the sheet yet.</td></tr>'; pgNarDraw();}
  // spells and foci
  {const card=$('pg-magic'), foci=S.gear.filter(g=>canBondFocus(g)); card.hidden=!isMagician()&&!foci.length; const rows=[];
   if(isMagician()) S.powers.filter(p=>p.name).forEach(p=>{const f=+p.cost||1; if(f>=12&&pgLast(e=>(e.kind==='spellF'&&e.name===p.name)||(e.kind==='spell'&&e.lid&&e.lid===p.lid))<0) return;
     const want=Math.max(f+1,Math.min(12,+PG.force[p.name]||f+1)), x=f<12?T.find(t=>t.id===`spf:${p.name}:${want}`):null, sp=SPELLDB[p.name];
     const lo=pgLast(e=>(e.kind==='spellF'&&e.name===p.name)||(e.kind==='spell'&&e.lid&&e.lid===p.lid)), loLab=lo>=0&&S.adv[lo].kind==='spell'?'Forget it':`Back to Force ${lo>=0?S.adv[lo].from:f-1}`;
     const sel=f<12?`<label class="pgforce">Force<select data-pgforce="${esc(p.name)}" aria-label="New Force for ${esc(p.name)}">${Array.from({length:12-f},(_,j)=>f+1+j).map(n=>`<option ${n===want?'selected':''}>${n}</option>`).join('')}</select></label>`:'';
     const dd=(typeof DESC!=='undefined'&&DESC['spell:'+p.name])||null, pgs=sp&&sp.pg?`${sp.src&&sp.src!=='core'?String(sp.src).toUpperCase()+' ':''}${/^p\./.test(sp.pg)?'':'p. '}${sp.pg}`:(dd&&dd[1]?dd[1]:'');
     rows.push(pgRow(`<td><b>${esc(p.name)}</b><small class="afx">${sp?`${esc(sp.cat)} spell${pgs?' · '+esc(pgs):''}`:'Spell'}</small></td><td class="n big" data-l="Force">${f}</td>`,3,
       {x,upLab:`Learn at Force ${want}`,why:x?pgShortWhy(x.cost).trim():'',yes:'Spend anyway',chip:x&&x.cost>av?'Not enough Karma':'',lo,loLab,extra:''}).replace('<div class="pgbtns">','<div class="pgbtns">'+sel));});
   foci.forEach(g=>{const x=T.find(t=>t.id==='bond:'+g.fid), b=focusBonded(g), lo=pgLast(e=>e.kind==='bond'&&e.fid===g.fid), nm=g.name||(GEARDB[g.key]||{}).n||g.key;
     const mp=g.key==='magic:Power Focus'?(()=>{const m=bestRating(/^sorcery/i)+powerFoci(); return b?`Bonded: Magic Pool ${m} while it is active (p. 85, 137)`:`Once bonded and active: Magic Pool ${m} → <b>${m+(+g.r||1)}</b> (p. 85, 137)`;})():(b?'Bonded':'Not bonded yet (p. 137)');
     rows.push(pgRow(`<td><b>${esc(nm)}</b>${g.r?` <span class="note">rating ${+g.r}</span>`:''}<small class="afx">${mp}</small></td><td class="n" data-l="Force">—</td>`,3,
       {x:b?null:x,upLab:'Bond it',why:x?pgShortWhy(x.cost).trim():'',yes:'Bond anyway',chip:b?'Bonded':x&&x.cost>av?'Not enough Karma':'',lo,loLab:'Take back'}));});
   $('pgMagicBody').innerHTML=rows.join('')||'<tr><td colspan="3" class="note">No spells or foci yet.</td></tr>';}
  // initiation: the existing initiation box, plus taking back the newest grade
  {const ib=$('initBox'), card=$('pg-init'); if(card&&ib) card.hidden=ib.hidden; const i=pgLast(e=>e.kind==='init'&&+e.grade===initGrade()), w=$('pgInitBack');
   if(w) w.innerHTML=i>=0?`<button type="button" class="ghost" data-pgdown="${i}">Take back Grade ${S.adv[i].grade} · ${S.adv[i].cost} back</button>`+(PG.fold==='down:'+i?pgFoldHTML(pgBackWhy(S.adv[i]),`Take it back, GM allows · ${S.adv[i].cost} back`):''):'';}
  // the Karma log, newest first; spends with no row of their own (a group's dues and dice) are taken back here
  {const A=S.adv||[], rows=A.map((a,i)=>({a,i})).reverse().map(({a,i})=>{const own=/^mg/.test(a.kind);
     return `<tr><td class="mono small" data-l="Date">${esc(a.d||'—')}</td><td>${esc(a.desc||a.label||'')}${a.gm?' <span class="pgchip">GM allows</span>':''}${a.note?`<small class="afx">${esc(a.note)}</small>`:''}</td><td class="n" data-l="Karma">${+a.cost||0}</td><td>${own?`<button type="button" class="ghost" data-pgdown="${i}">Take back</button>`:''}</td></tr>`+
       (own&&PG.fold==='down:'+i?`<tr class="pgfoldr"><td colspan="4">${pgFoldHTML(pgBackWhy(a),`Take it back, GM allows · ${a.cost} back`)}</td></tr>`:'');});
   const back=(S.advBack||[]).slice().reverse().map(b=>`<tr class="pgback"><td class="mono small" data-l="Date">${esc(b.back||'')}</td><td>${esc(b.desc)}, taken back <span class="pgchip">${b.gm?'Taken back, GM allows':'Taken back'}</span>${b.note?`<small class="afx">${esc(b.note)}</small>`:''}</td><td class="n" data-l="Karma">+${b.cost} back</td><td></td></tr>`);
   $('advLog').innerHTML=rows.concat(back).join('')||'<tr><td colspan="4" class="note">Nothing bought with Karma yet.</td></tr>';}
  // section list: a count for each
  {const nv=$('pgNav'); if(nv){const L=[['pg-attr','Attributes',`${ATTRS.length} can be raised`],['pg-skills','Skills and languages',`${S.skills.filter(s=>s.name).length} skills · learn a new one`],
     ['pg-magic','Spells and foci',isMagician()?`${S.powers.filter(p=>p.name).length} spells`:'Foci'],['pg-init','Initiation',initGrade()<0?'Not initiated':`Grade ${initGrade()}`],['pg-log','Karma log',`${(S.adv||[]).length} spends`]].filter(([id])=>!$(id).hidden);
     nv.innerHTML=`<span class="pgnavk">Spend Good Karma on</span>`+L.map(([id,l,sub])=>`<a href="#${id}" data-pgnav="${id}"><b>${l}</b><small>${sub}</small></a>`).join('');}}
  if(PG.go){const c=$(PG.go); PG.go=''; if(c&&c.offsetParent!==null){c.scrollIntoView({block:'start'}); const h=c.querySelector('h2'); if(h){h.tabIndex=-1; h.focus({preventScroll:true});}}}
  else if(fk){const e=fk.indexOf('=')<0?$(fk):wrap.querySelector(fk.split('|').map(p=>{const [n,v]=p.split('='); return `[${n}="${CSS.escape(v)}"]`;}).join('')); if(e) e.focus({preventScroll:true});}}

// ---------- mount and events ----------
function pgMount(){const lay=document.querySelector('.layout'), src=$('sec-prog'); if(!lay||!src||$('b2prog')) return;
  const w=document.createElement('section'); w.id='b2prog'; w.className='b2wrap'; w.setAttribute('aria-label','Progression'); lay.before(w); w.appendChild(src); src.hidden=false;
  // #menus in the address keeps the old Pick anything to raise menu on screen, for the older checks that spend through it
  const lg=$('pgLegacy'); if(lg) lg.hidden=!/(^#|,)menus\b/.test(location.hash);
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button'); if(b&&!b.closest('.pgshort')) PGLAST=b;},true);
  {const sk=$('pgNarSkill'), ks=$('pgNarKind'), bb=$('pgNarBuy'); if(sk) sk.onchange=()=>{$('pgNarKind').value=''; pgNarDraw();}; if(ks) ks.onchange=pgNarDraw; if(bb) bb.onclick=pgNarBuy;}
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-pgup],[data-pgdown],[data-pgyes],[data-pgno],[data-pggo],[data-pgshortyes],[data-pgshortno],[data-pgnav]'); if(!t) return;
    if(t.dataset.pgnav){e.preventDefault(); const c=$(t.dataset.pgnav); if(c){c.scrollIntoView({block:'start'}); const h=c.querySelector('h2'); if(h){h.tabIndex=-1; h.focus({preventScroll:true});}} return;}
    if(t.dataset.pggo!==undefined){PG.go=t.dataset.pggo?'pg-'+t.dataset.pggo:''; pgTab('prog'); return;}
    if(t.dataset.pgshortyes!==undefined){const note=($('pgNote')||{}).value||'', b=PG.retry, n0=(S.adv||[]).length; t.closest('.pgshort').remove(); PG.retry=null; if(!b) return;
      PGOK=true; try{b.click();}finally{PGOK=false;} if((S.adv||[]).length>n0){Object.assign(S.adv[S.adv.length-1],{gm:true},note?{note}:{}); render();} return;}
    if(t.dataset.pgshortno!==undefined){t.closest('.pgshort').remove(); PG.retry=null; return;}
    if(t.dataset.pgup){const x=advTargets().find(z=>z.id===t.dataset.pgup); if(!x) return; const needs=/above racial max|past 1\.5/.test(x.label)||x.cost>karmaAvail();
      if(needs){PG.fold=PG.fold==='up:'+x.id?'':'up:'+x.id; PG.note=''; PG.msg=''; pgDraw(); const n=$('pgNote'); if(n) n.focus(); return;} pgBuy(x,false); return;}
    if(t.dataset.pgdown){const i=+t.dataset.pgdown, a=(S.adv||[])[i]; if(!a) return;
      if(pgSettled(a)){PG.fold=PG.fold==='down:'+i?'':'down:'+i; PG.note=''; PG.msg=''; pgDraw(); const n=$('pgNote'); if(n) n.focus(); return;} pgBack(i,false); return;}
    if(t.dataset.pgyes!==undefined){const fd=PG.fold, note=PG.note.trim(); if(fd.startsWith('up:')){const x=advTargets().find(z=>z.id===fd.slice(3)); if(x) pgBuy(x,true,note);} else if(fd.startsWith('down:')) pgBack(+fd.slice(5),true,note); return;}
    if(t.dataset.pgno!==undefined){const fd=PG.fold; PG.fold=''; PG.note=''; pgDraw(); const b=fd.startsWith('up:')?document.querySelector(`#b2prog [data-pgup="${CSS.escape(fd.slice(3))}"]`):document.querySelector(`#b2prog [data-pgdown="${fd.slice(5)}"]`); if(b) b.focus(); return;}});
  document.addEventListener('input',e=>{if(e.target&&e.target.id==='pgNote'&&e.target.closest('#b2prog')&&!e.target.closest('.pgshort')) PG.note=e.target.value;});
  document.addEventListener('change',e=>{const t=e.target; if(t&&t.dataset&&t.dataset.pgforce){PG.force[t.dataset.pgforce]=+t.value; pgDraw(); const s=document.querySelector(`#b2prog [data-pgforce="${CSS.escape(t.dataset.pgforce)}"]`); if(s) s.focus();}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PG.fold&&document.body.classList.contains('b2pg')){PG.fold=''; PG.note=''; pgDraw();}});}
pgMount();
{const _r=render; render=function(){_r.apply(this,arguments); try{pgDraw();}catch(e){console.error(e);}};}
window.SR2PG={draw:pgDraw,PG,on:pgOn,buy:id=>{const x=advTargets().find(z=>z.id===id); if(x) pgBuy(x,false);}};
