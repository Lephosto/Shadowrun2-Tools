// ---------- Item panel (one home for each item; player-approved 2026-11-24, design board row 11) ----------
// A gear item opens one panel: docked on the right on laptops, a tall sheet on phones. Three sections in a fixed order: As
// built (read-only), In play (what changes during a run) and Build (what changes between runs). Things inside an item (a
// deck's programs, a vehicle's mounted weapons) open in the same panel with a way back.
// Stage 1: cyberdecks. The deck's existing card moves into Build while it shows, so its rules code and controls (data-pgck,
// data-pgr, data-pgld, the VR2 deck build, the deck picker) are unchanged; In play's Loaded ticks use the same controls.
// Stage 2: vehicles and drones. Build holds the Rigging build-out (vbEditor, drawn here instead of under Rigging), the stat
// boxes for vehicles without Rigger 2 data, and where the vehicle is kept; the Rigging card keeps the rig's numbers and a
// summary table whose names open the panel. All controls are the page's own (data-vbck/vblv/vbop/vbf, data-vs, data-mnt),
// handled by its document-level listeners, so only one copy of each may exist: the page no longer draws the build-outs.
// Both: the Gear row's note and Gear Locker link come along, since the item's name opens the panel instead of the row fold.
// A click outside the panel, Escape or Close shuts it (popover rule 5 applies to panels too, by the player's call).
(function(){
const IP={open:false,g:null,gi:-1,sec:'built',child:null,cg:null,from:null};
const SECN={built:'As built',play:'In play',build:'Build'};
// folded how-to notes in the Build section: open or shut, kept while the panel redraws
const HOW={veh:false,gun:false,hb:false,arm:false,cb:false};
document.addEventListener('toggle',e=>{const d=e.target; if(d&&d.matches&&d.matches('details[data-iphow]')) HOW[d.dataset.iphow]=d.open;},true);
const $i=id=>document.getElementById(id);
const isDeckLine=g=>!!(g&&g.key&&(/^deck:Custom cyberdeck/.test(g.key)||(GEARDB[g.key]&&GEARDB[g.key].mpcp)));
const isVehLine=g=>!!(g&&g.key&&GEARDB[g.key]&&typeof VSTAT!=='undefined'&&VSTAT[g.key]&&isVehG(g));
const isWeap=g=>!!(g&&g.key&&GEARDB[g.key]&&(WSTAT[g.key]&&WSTAT[g.key][0]!=='grenade'||g.key.startsWith('vweap:')));
// guns open the panel too in the gear shop preview (2026-11-28; the player asked for the rigger-style build-out on weapons);
// normal builds keep the page's Weapons and armor › Add-ons editor until the shop moves into the Builder
const isGunLine=g=>!!(window.SR2IP_GUNS&&g&&g.key&&typeof WSTAT!=='undefined'&&WSTAT[g.key]&&typeof gunObj==='function'&&typeof GB!=='undefined'&&GB.canBuild(gunObj(g)));
// items with an options checklist (cybereyes, cyberears, security armor and helmet, remote control decks) open the same way in the preview
const isHbLine=g=>!!(window.SR2IP_GUNS&&g&&g.key&&typeof HB!=='undefined'&&HB.isHost(g.key));
// armor that can take gel packs (FoF) or a camouflage pattern gets a small workshop too
const isArmLine=g=>{if(!(window.SR2IP_GUNS&&g&&g.key)) return false; const it=GEARDB[g.key]; return !!it&&it.cat==='armor'&&((typeof gelOK==='function'&&gelOK(it)&&bookOn('fof'))||(typeof camoKind==='function'&&!!camoKind(g.key)));};
// the cyber body plan (Cybertechnology) is one managed gear row; its workshop uses the page's own data-cb controls
const isCbLine=g=>!!(window.SR2IP_GUNS&&g&&typeof CBKEY!=='undefined'&&g.key===CBKEY&&typeof cbOn==='function'&&cbOn());
const kindOf=g=>isDeckLine(g)?'deck':isVehLine(g)?'veh':isGunLine(g)?'gun':isHbLine(g)?'hb':isCbLine(g)?'cb':isArmLine(g)?'arm':null;
const pgc=p=>p?(/^p\./.test(p)?'core '+p:p):'';
const cost=g=>(+g.cost||0)*(+g.qty||1);
const tilesHTML=T=>`<div class="iptiles">${T.map(([k,v,s,cls])=>`<div${cls?` class="${cls}"`:''}><span class="b2k">${esc(k)}</span><b>${esc(String(v))}</b>${s?`<small>${esc(s)}</small>`:''}</div>`).join('')}</div>`;
function deckGi(){const a=typeof activeDeck==='function'?activeDeck():null; const cu=S.gear.findIndex(g=>/^deck:Custom cyberdeck/.test(g.key||'')); if(cu>=0) return cu; return a?S.gear.indexOf(a):S.gear.findIndex(isDeckLine);}
function memBar(used,of,lab){const pct=of&&isFinite(of)?Math.min(100,Math.round(used/of*100)):0;
  return `<div class="ipmem"><div class="ipmemh"><span>${esc(lab)}</span><b>${fmt(used)} of ${fmt(of)} Mp</b></div><div class="ipbar" role="img" aria-label="${esc(lab)}: ${fmt(used)} of ${fmt(of)} Mp"><i style="width:${pct}%"></i></div></div>`;}
function row(k,s,v,cls){return `<div class="iprow${cls?' '+cls:''}"><span>${k}${s?` <small>${esc(s)}</small>`:''}</span><b>${v}</b></div>`;}
const head2=t=>`<span class="b2k">${esc(t)}</span>`;
// the Gear row's own extras: its Gear Locker link (As built) and its note (Build). The note box uses the row's data-gr, so it saves
// the same g.note; its id differs from the row's (g_note_N) so the page keeps one element per id.
function lockerHTML(g){const l=typeof lockerLink==='function'?lockerLink(g.key):''; return l?`<p class="note iplock">${l.trim()}</p>`:'';}
function noteHTML(gi){const g=S.gear[gi]; return `<label class="ipnote">Note <input id="ip_note_${gi}" data-gr="${gi}" data-f="note" value="${esc(g.note||'')}" placeholder="Anything to remember about it" aria-label="Note for this item"></label>`;}

// ---------- decks ----------
function progName(g){const it=GEARDB[g.key]; return esc((it?it.n:g.n||'Program')+(g.r?' '+g.r:''));}
function deckBuilt(dk,g){const vr=!!dk.vr2, tiles=[['MPCP',dk.mpcp],['Hardening',dk.h],['Active memory',fmt(dk.am)+' Mp',fmt(dk.used)+' loaded'],['Storage',fmt(dk.sm)+' Mp',fmt(dk.stored)+' used'],['Load',dk.ls!=null?dk.ls+' Mp/turn':'—'],['I/O',dk.io+' Mp/turn']];
  if(dk.ri) tiles.push(['Response Increase',dk.ri]);
  const mx=typeof matrixInfo==='function'?matrixInfo():null, modes=mx&&typeof mxIniModes==='function'?mxIniModes(mx):[], per=dk.persona||{}, pv=['Bod','Evasion','Masking','Sensors'].map(n=>n+' '+(+per[n]||0)).join(' · ');
  return `${tilesHTML(tiles)}
   <div class="iprows">${mx?row('Hacking Pool',(mx.poolHow?mx.poolHow+' · ':'')+(vr?'VR2 p. 18':'core p. 85'),esc(String(mx.pool))):''}
   ${modes.filter(m=>m.id!=='tort').map(m=>row('Matrix Initiative',(m.sh||m.l)+' · core p. 178',esc(`${m.r} + ${m.d}D6`))).join('')}
   ${row('Persona',vr?'VR2 p. 16–18':'persona chips · core p. 174',Object.values(per).some(v=>+v)?esc(pv):'<span class="b2warn">none yet</span>')}</div>${lockerHTML(g)}`;}
function deckPlay(dk){const L=dk.utils.slice().sort((a,b)=>(GEARDB[a.g.key].n||'').localeCompare(GEARDB[b.g.key].n||''));
  const list=L.map(u=>{const fits=u.g.loaded||dk.used+u.size<=dk.am, why=u.g.loaded?'loaded':fits?'on the deck':`needs ${fmt(dk.used+u.size-dk.am)} Mp more free`;
    return `<div class="ipprog"><input type="checkbox" data-pgld="D" data-pgid="${esc(u.g.key)}" aria-label="Load ${progName(u.g)}"${u.g.loaded?' checked':''}${fits?'':' disabled'}><button type="button" class="iplink" data-ipchild="${u.i}">${progName(u.g)}</button><small class="${fits?'':'b2warn'}">${esc(why)}</small><b>${fmt(u.size)} Mp</b></div>`;}).join('');
  return `${memBar(dk.used,dk.am,'Active memory')}
   <div class="ipsec">${head2('Programs on the deck · tick what you load for the run')}${list||'<p class="note">No programs on this deck yet. Add them under Build.</p>'}</div>
   ${(dk.loose||[]).length?`<p class="note">Typed in by hand: ${dk.loose.map(g=>esc(g.n||'program')).join(', ')} (not counted in memory).</p>`:''}
   <p class="note">Ticks take effect at once, and the Attack menu flags a program that isn't loaded. Storage on the deck: ${fmt(dk.stored)} of ${fmt(dk.sm)} Mp.</p>`;}
function deckChild(dk,i){const g=S.gear[i], it=g&&GEARDB[g.key]; if(!it) return '<p class="note">That program is no longer on the sheet.</p>';
  const u=dk.utils.find(x=>x.i===i), size=u?u.size:0, fits=g.loaded||dk.used+size<=dk.am, d=DESC[g.key]?DESC[g.key][0]:'';
  return `${d?`<p>${esc(d)}</p>`:''}${tilesHTML([['Rating',g.r||1],['Size',fmt(size)+' Mp'],['Price',fmt(cost(g))+'¥']])}
   <label class="ipload"><input type="checkbox" data-pgld="D" data-pgid="${esc(g.key)}"${g.loaded?' checked':''}${fits?'':' disabled'}> Loaded for this run <small class="${fits?'':'b2warn'}">${esc(g.loaded?'in active memory':fits?fmt(dk.am-dk.used)+' Mp free':`needs ${fmt(dk.used+size-dk.am)} Mp more free`)}</small></label>
   <p class="note">Change its rating under Build. ${esc(pgc(it.pg))}</p>`;}
// the deck card lives in the page (hidden) unless the panel's Build section shows it
function cardHome(){const c=$i('deckCard'), h=$i('ipDeckHome'); if(c&&h&&c.parentElement!==h.parentElement){h.parentElement.insertBefore(c,h.nextSibling);}}
function cardIn(){const c=$i('deckCard'), host=$i('ipHost'); if(c&&host&&c.parentElement!==host){host.appendChild(c); c.hidden=false;}}

// ---------- vehicles and drones ----------
const STATN=['Handling','Speed','Body','Armor','Signature','Pilot'];
function vehInfo(gi){const g=S.gear[gi], it=GEARDB[g.key], name=vehName(g), r2=typeof R2OBJ!=='undefined'&&!!R2OBJ[g.key];
  let v=null, R=null, tiles;
  if(r2){v=vbFixG(g); R=v?VB.calc(v,g.vb):null;}
  if(v&&R){tiles=VB.statLine(v,R.s).map(([k,a,b])=>[k,b,String(a)!==String(b)?'was '+a:'',String(a)!==String(b)?'chg':'']);
    // the stat line leaves out Body (Rigging shows it in its own column) and the cargo and load the build-out works against
    const at=Math.max(0,tiles.findIndex(t=>t[0]==='Accel')+1)||2; tiles.splice(at,0,['Body',v.B]);
    tiles.push(['Cargo space',VB.fmtN(R.Cmax)+' CF',R.cf?VB.fmtN(R.cf)+' used':''],['Load',VB.fmtN(R.Lmax)+' kg',R.load?VB.fmtN(R.load)+' kg used':'']);}
  else {const d=VSTAT[g.key]||[], o=g.vs||{}; tiles=STATN.map((l,j)=>{const typed=o[j]!==undefined&&o[j]!=='', x=typed?o[j]:d[j]; return [l,x==null||x===''?'?':x,x==null||x===''?'not listed: fill it in under Build':typed&&d[j]!=null&&String(d[j])!==String(o[j])?'book '+d[j]:'',x==null||x===''?'bad':''];});}
  const here=S.gear.map((w,i)=>[w,i]).filter(([w])=>w!==g&&w.at===name), weap=here.filter(([w])=>isWeap(w)), other=here.filter(([w])=>!isWeap(w));
  const drone=v?!!v.drone:/drone/i.test((GCATNAME[g.cat]||'')+' '+(it.s||''));
  return {g,gi,it,name,r2,v,R,tiles,weap,other,drone,mounts:typeof vehMounts==='function'?vehMounts(name):null,kind:(drone?'Drone':'Vehicle')+' · '+pgc(r2?R2OBJ[g.key].pg:it.pg)};}
const weapRow=([w,i])=>`<div class="iprow"><span><button type="button" class="iplink" data-ipchild="${i}">${esc(GEARDB[w.key].n)}</button>${GEARDB[w.key].s?` <small>${esc(GEARDB[w.key].s)}</small>`:''}</span><b>${fmt(cost(w))}¥</b></div>`;
function vehBuilt(V){const M=V.mounts, R=V.R;
  const mods=R&&R.rows.length?R.rows.map(r=>row(esc(r.d.n)+(r.d.kind==='level'||r.l>1?' '+r.l:''),'',(r.cost?fmt(r.cost)+'¥':'—'))).join(''):row('None yet','',V.r2?'—':'');
  return `${tilesHTML(V.tiles)}
   <div class="iprows">${head2(V.r2?'Modifications · R2 p. 118–146':'Modifications')}
   ${V.r2?mods:'<p class="note">Build-outs use the Rigger 2 list (it has cargo space and load). Add the Rigger 2 version of this vehicle from Gear to customize it.</p>'}
   ${head2('Weapons')}
   ${M&&M.n!=null?row('Weapon mounts',M.tur?'plus a turret, which holds weapons by Weapon Value (R2 p. 135)':'R2 p. 131–135',`${M.used} of ${M.n} used`):''}
   ${V.weap.length?V.weap.map(weapRow).join(''):row('None mounted','set a gun’s Mounted on, or move it here in Stash','')}
   ${V.other.length?row('Also stowed in it',V.other.map(([w])=>esc(w.name||(GEARDB[w.key]||{}).n||'item')).join(', '),''):''}</div>${lockerHTML(V.g)}`;}
function rigNow(){const vcr=gearLevel('body:Vehicle Control Rig'), base=Math.floor((attrNow('quick')+attrNow('int'))/2), r2=booksOn().r2; return {vcr,base,r2};}
function vehPlay(V){const g=V.g, rg=rigNow(), dmg=Math.max(0,Math.min(10,+g.vdmg||0)), X=window.SR2B2||{}, lvl=X.VDM?X.VDM(dmg):'', mod=X.VDMT?X.VDMT(dmg):0;
  return `<div class="iprows">${head2(rg.vcr?`Rigged · Vehicle Control Rig ${rg.vcr}`:'Rigging')}
   ${rg.vcr?row('Control Pool',rg.r2?'R2 p. 16':'core p. 85',esc(String(rg.base+2*rg.vcr)))+row('Rigged Initiative','Reaction + rig',esc(`${rg.base+2*rg.vcr} + ${1+rg.vcr}D6`)):row('Control Pool','needs a Vehicle Control Rig · core p. 85','—')}
   ${head2('Damage')}
   ${row(dmg?esc(lvl):'Undamaged',dmg?`${dmg} of 10 boxes · +${mod} to its Position and Crash Tests · core p. 109`:'core p. 109',dmg?esc(String(dmg)):'0')}
   ${head2('Weapons on it')}
   ${V.weap.length?V.weap.map(weapRow).join(''):row('None mounted','','')}
   ${head2('Kept at')}
   ${row(esc(g.at||`With ${S.handle||S.name||'you'}`),'change it under Build','')}
   ${rg.r2?row('Monthly overhead','1% of its cost, rounded up, plus 10¥ per Stress Point that month · R2 p. 18',fmt(Math.ceil((+g.cost||0)/100))+'¥'):''}</div>
   <p class="note">Mark damage or repair it, and roll its tests, under Game night › Vehicle tests. Its weapons fire from the Attack panel with Gunnery (R2 p. 58).</p>`;}
function vehBuild(V){const g=V.g, gi=V.gi;
  let ed='';
  if(V.r2){VB_OPEN.add(gi); ed=vbEditor(g,gi).replace(/^\s*<details[^>]*>\s*<summary>[\s\S]*?<\/summary>/,'<div class="wb vbuild ipvb"><div class="ipcol-side">').replace(/<\/details>\s*$/,'</div></div>');
    // the bars and stats on one side, the modifications on the other (side by side only in the shop's wide build-out)
    ed=ed.replace(/<h4 style="margin:12px 0 4px">Modifications/,'</div><div class="ipcol-main"><h4 style="margin:12px 0 4px">Modifications');
    // the long how-to folds behind one line, so the bars and stats come first (the player, 2026-11-26); it stays open across redraws once opened
    // the three capacity bars in one wrapper, so a phone can keep them in view while you tick
    ed=ed.replace(/((?:<div class="vbar"><div class="vb-l">[\s\S]*?<\/i><\/div><\/div>){3})/,'<div class="vbars">$1</div>');
    ed=ed.replace(/<p class="note">(Rigger 2 customization[\s\S]*?)<\/p>/,(m,t)=>`<details class="iphow" data-iphow="veh"${HOW.veh?' open':''}><summary>How this works</summary><p class="note">${t}</p></details>`);}
  else {const d=VSTAT[g.key]||[], o=g.vs||{};
    ed=`<div class="ipvs">${STATN.map((l,j)=>{const x=o[j]!==undefined&&o[j]!==''?o[j]:(d[j]??''); return `<label>${l}<input data-vs="${gi}" data-j="${j}" value="${esc(String(x))}" placeholder="?" class="${d[j]==null&&(o[j]===undefined||o[j]==='')?'bad-text':''}"></label>`;}).join('')}</div>
     <p class="note">Stats from the book: core p. 264–265 (cruise/max speed) or FoF p. 62–69. A red box means that stat isn’t listed here; fill it in from the book. Build-outs use the Rigger 2 list: add its Rigger 2 version from Gear to customize it.</p>`;}
  const P=typeof stashPlaces==='function'?stashPlaces().filter(p=>p!==V.name):[];
  const kept=`<label class="ipkept">Kept at <select data-mnt="${gi}"><option value="">With ${esc(S.handle||S.name||'you')}</option>${P.map(p=>`<option value="${esc(p)}"${g.at===p?' selected':''}>${esc(p)}</option>`).join('')}</select></label>`;
  return `${ed}${vehWeapHTML(V)}<div class="ipsec">${head2('Where it lives')}${kept}<p class="note">Places come from Stash and storage; a drone can ride in a van.</p></div>`;}
// Weapons on its mounts (the player, 2026-11-30): what's on each mount, then the weapons you own that would fit a free one (Mount it), and
// the shop's vehicle weapons. Rules in the page's mountPlan (R2 p. 131–135).
function vehWeapHTML(V){if(!V.r2||typeof mountPlan!=='function') return ''; const P=mountPlan(V.g); if(!P) return '';
  const c=P.cap, n=c.firm+c.pintle+c.hard+c.ring+c.mis+c.tur.length, pl=(x,w)=>`${x} ${w}${x===1?'':'s'}`;
  if(!n) return `<div class="ipsec ipvw">${head2('Weapons on its mounts')}<p class="note">No weapon mounts yet. Add a hardpoint, firmpoint, pintle, ring mount or turret under Weapon mounts, and the weapons that fit show here (R2 p. 131–135).</p></div>`;
  const parts=[c.hard?`${pl(c.hard,'hardpoint')} (${P.free.hard} free)`:'',c.firm?`${pl(c.firm,'firmpoint')} (${P.free.firm} free)`:'',c.pintle?`${pl(c.pintle,'pintle mount')} (${P.free.pintle} free)`:'',c.ring?`${pl(c.ring,'ring mount')} (${P.free.ring} free)`:'',c.mis?`${pl(c.mis,'missile mount')} (${P.free.mis} free)`:'',...P.free.tur.map(t=>`a ${t.n}: Weapon Value ${t.wv} (${t.left} left)`)].filter(Boolean);
  const nm=i=>esc(GEARDB[S.gear[i].key].n);
  const on=P.placed.map(([i,where])=>`<li class="vck on"><div class="vck-h"><b>${nm(i)}</b><span class="vck-tag">${where?esc(where):'no mount left for it'}</span><button type="button" class="ghost" data-ipvwoff="${i}">Take it off</button></div>${where?'':'<div class="vck-c"><span class="vck-w">Too many weapons for its mounts: take one off or add a mount.</span></div>'}</li>`).join('');
  const mine=S.gear.map((w,i)=>[w,i]).filter(([w])=>w.at!==P.name&&weapMountKind(w)&&!(typeof isVehG==='function'&&isVehG(w)));
  const fit=mine.map(([w,i])=>[w,i,P.fits(w)]).filter(x=>x[2]), nofit=mine.length-fit.length;
  const cand=fit.map(([w,i,where])=>`<li class="vck off"><div class="vck-h"><b>${nm(i)}</b><span class="vck-tag own">Yours</span><button type="button" class="ghost" data-ipvwon="${i}">Mount it</button></div><div class="vck-c"><span class="vck-n">Fits a free ${esc(where)}${w.at?` · now ${esc(w.at)}`:' · now carried'}</span></div></li>`).join('');
  return `<div class="ipsec ipvw">${head2('Weapons on its mounts')}<p class="note">${parts.join(' · ')}. Heavy weapons (MMGs and up) and vehicle weapons need hardpoints; LMGs and small arms fit firmpoints (R2 p. 131); turrets go by Weapon Value (R2 p. 134–135).</p>`+
    `<ul class="vcl">${on||'<li class="vck off"><div class="vck-h">Nothing mounted yet.</div></li>'}</ul>`+
    (cand?`<h4 style="margin:12px 0 4px">Your weapons that fit</h4><ul class="vcl">${cand}</ul>`:'')+
    `<p class="note">${nofit?`${nofit} of your weapon${nofit===1?'':'s'} wouldn't fit a free mount. `:''}<button type="button" class="linkish" data-ipvwshop>Find vehicle weapons in the shop</button></p></div>`;}
document.addEventListener('click',e=>{const t=e.target; if(!t||!t.closest) return;
  const on=t.closest('#b2item [data-ipvwon]'), off=t.closest('#b2item [data-ipvwoff]'), sh=t.closest('#b2item [data-ipvwshop]');
  if(on||off){const i=+(on||off).dataset[on?'ipvwon':'ipvwoff'], V=S.gear[IP.gi]; if(!V||!S.gear[i]) return; const to=on?vehName(V):'';
    if(typeof stashMove==='function') stashMove(i,to,(+(S.gear[i].qty)||1)>1); else S.gear[i].at=to; IP.gi=S.gear.indexOf(V); render(); draw(); return;}
  // after this click has finished, or the shop would take it as a click outside itself and close again
  if(sh&&window.SR2SHOP) setTimeout(()=>{SR2SHOP.open('rig'); SR2SHOP.SH.vwho='weap'; SR2SHOP.refresh();},0);});
function vehChild(V,i){const w=S.gear[i], it=w&&GEARDB[w.key]; if(!it) return '<p class="note">That weapon is no longer on the sheet.</p>';
  const d=DESC[w.key]?DESC[w.key][0]:'';
  return `${d?`<p>${esc(d)}</p>`:''}${it.s?`<p class="note">${esc(it.s)}</p>`:''}${tilesHTML([['Price',fmt(cost(w))+'¥'],['Mounted on',w.at===V.name?V.name:w.at||'carried']])}
   ${typeof mountHTML==='function'?mountHTML(w,i).replace(/id="g_mnt_/,'id="ip_mnt_').replace(/for="g_mnt_/,'for="ip_mnt_'):''}
   <p class="note">Its add-ons are built out under Build. ${esc(pgc(it.pg))}</p>`;}

// ---------- guns (the rigger-style workshop for weapons, 2026-11-28) ----------
// The gun's own build (g.build: one add-on per mount, plus the loaded ammo) priced and checked by the shared gun builder (GB),
// shown like the vehicle build-out: mounts and numbers on one side, the add-ons by mount on the other. Its radios save through
// data-ipgb (a mount) and data-ipga (the ammo), handled here, so the page's own Add-ons editor keeps its own controls.
const GSLOT={top:'Top mount',barrel:'Barrel mount',under:'Under-barrel mount',stock:'Stock',harness:'Harness or mount',holster:'Holster',internal:'Built into the gun',other:'Other'};
const GBSHUT=new Set(); let GBHIDE=false;
// Parts you own (the player, 2026-11-30, note 2): a mount lists the add-ons in your gear first ("Yours"), then ones on your other guns
// (greyed, "On the Colt American L36"; pressing one asks before moving it here), then the shop's. Mine only / Everything that fits
// switches the shop's off and on. A part that came from your gear or another gun (g.buildOwn) goes back to your gear when it's taken
// off or replaced; one bought through the build-out is simply not bought, as before.
let GBMODE='all', GBASK=null;
const isAccKey=k=>!!(typeof GB!=='undefined'&&GB.ACC&&GB.ACC[k]);
function looseOf(k){return S.gear.map((x,i)=>[x,i]).filter(([x])=>x.key===k&&!x.gid&&!x.build);}
function onOtherGuns(gi,k){const out=[]; S.gear.forEach((w,j)=>{if(j===gi||!w.build||!WSTAT[w.key]) return; const o=typeof gunObj==='function'&&gunObj(w); if(!o||!GB.canBuild(o)) return;
  GB.gunSlots(o).forEach(sl=>{if(w.build[sl]===k) out.push([j,sl]);});}); return out;}
function partToGear(k){const L=looseOf(k).filter(([x])=>!x.at&&!x.note); if(L.length){L[0][0].qty=(+L[0][0].qty||1)+1;} else S.gear.push({key:k,qty:1});}
function partFromGear(k){const L=looseOf(k).sort((a,b)=>(!!a[0].at)-(!!b[0].at)); if(!L.length) return false; const [x,i]=L[0]; if((+x.qty||1)>1) x.qty=(+x.qty||1)-1; else {S.gear.splice(i,1); return 'spliced:'+i;} return true;}
// put part k on gun g's mount s (from: 'shop', 'gear' or [gun index, slot]); what was there goes back to your gear if it was yours
function gbSet(g,s,k,from){g.build=g.build||{}; g.buildOwn=g.buildOwn||{}; const old=g.build[s];
  if(old&&old!==k&&g.buildOwn[s]) partToGear(old);
  if(!k){delete g.build[s]; delete g.buildOwn[s]; return;}
  if(from==='gear'){partFromGear(k); g.buildOwn[s]=true;}
  else if(Array.isArray(from)){const w=S.gear[from[0]]; if(w&&w.build&&w.build[from[1]]===k){delete w.build[from[1]]; if(w.buildOwn) delete w.buildOwn[from[1]];} g.buildOwn[s]=true;}
  else delete g.buildOwn[s];
  g.build[s]=k; if(!Object.keys(g.buildOwn).length) delete g.buildOwn;}
// which loaded ammo a gun can take: tracers need a gun that can fire full auto (FoF p. 51); stun rounds only fit
// large-bore guns such as shotguns (core p. 241), and the book names no others, so anything else is the GM's call
function ammoNo(k,g,G){const modes=String((G&&G.w&&G.w[3])||'');
  if(/Tracer/.test(k)&&!/FA/.test(modes)) return 'Only for guns that can fire full auto (FoF p. 51)';
  if(/Stun Rounds/.test(k)&&(gtype(g)!=='Shotgun'||/Narcoject/.test(g.key))) return 'Only for large-bore guns such as shotguns (core p. 241); any other gun is your GM\u2019s call';
  return '';}
// the ammo's "What it does": the shop's own write-up (builder2/desc/ammo.json, in the shop builds only)
function ammoFx(k){const d=typeof DESCW!=='undefined'&&DESCW[k]; if(!d) return ''; return `<details class="vck-d"><summary>What it does</summary><p>${esc([d.w,d.u,d.c].filter(Boolean).join(' '))}</p></details>`;}
const AMMOS=['ammo:Regular Ammo (10 rounds)','ammo:Explosive Rounds (10)','ammo:EX Explosive Rounds (10)','ammo:APDS Ammo (10 rounds)','ammo:Flechette Rounds (10)','ammo:Gel Rounds (10)','ammo:Stun Rounds (10)','ammo:Tracer Rounds (10)'];
const gtype=g=>{const it=GEARDB[g.key]; return ((it&&it.s)||'').split('·')[0].trim()||'Gun';};
const minus=n=>n<0?'−'+(-n):'+'+n;
function gunInfo(g){const r=typeof gunCalc==='function'?gunCalc(g):null; if(!r) return null; const {o,C}=r, w=o.w;
  return {o,C,w,base:w[1],ints:GB.integral(o),slots:GB.gunSlots(o),am:(g.build&&g.build.ammo)||AMMOS[0]};}
function gunTiles(G){const {C,w,base}=G, conc=String(C.conc), was=String(base??'');
  return tilesHTML([['Damage',C.dmg||w[4],C.dmgNote||(GEARDB[G.am]?GEARDB[G.am].n.replace(/ \(10( rounds)?\)/,''):'')],['Modes',w[3]],['Ammo',w[2]],
    ['Concealability',conc,conc!==was&&was!==''?`was ${was}`:'',conc!==was&&was!==''?'chg':''],['Recoil comp',C.rc||0,C.gyro?`gyro ${C.gyro}`:''],
    ['Aim',C.aim?minus(C.aim):'—',C.aimTxt&&C.aimTxt.length?C.aimTxt.join('; '):'no sight'],['Noticing the shot',C.notice?'+'+C.notice:'—',C.notice?'to their target number':'']]);}
function gunBuilt(g){const G=gunInfo(g); if(!G) return '<p class="note">No build-out for this gun.</p>';
  const add=G.C.chosen.map(p=>`${esc(p.n)} (${fmt(GB.accPrice(G.o,p.id))}¥)`), ints=G.ints.map(x=>esc(x.n));
  return `${gunTiles(G)}<div class="iprows">${head2('On this gun')}${row('Built in','',ints.length?ints.join(', '):'nothing')}${row('Add-ons','',add.length?add.join(', '):'none')}
   ${G.C.ext.length?row('Also','',esc(G.C.ext.join('; '))):''}</div>${G.C.warn.map(x=>`<p class="wbw">${esc(x)}</p>`).join('')}${lockerHTML(g)}`;}
function gunPlay(g){const G=gunInfo(g); if(!G) return '';
  const rg=typeof RANGES!=='undefined'&&RANGES[G.w[0]];
  return `<div class="iprows">${head2('Loaded')}${row(esc(GEARDB[G.am]?GEARDB[G.am].n.replace(/ \(10( rounds)?\)/,''):'Regular'),'change it under Build',esc(G.C.dmg||G.w[4]))}
   ${head2('Recoil after compensation')}${G.C.rows.length?G.C.rows.map(r=>row(esc(r[0]),`${r[1]} recoil, ${r[2]} compensated${r[3]!=='—'?', doubled for a heavy weapon':''}${r[4]?`, gyro ${r[4]}`:''}`,r[5]?'+'+r[5]:'0')).join(''):row('Single shots only','','0')}
   ${rg?head2('Range in meters')+[['Short',4],['Medium',5],['Long',6],['Extreme',9]].map(([n,tn],j)=>row(n,`target number ${tn}${G.C.aim?`, ${minus(G.C.aim)} from your sight`:''}`,esc(String(rg[j])))).join(''):''}</div>
   <p class="note">Attack with it from Game night's Attack panel; the recoil and sight numbers above are already in its rolls.</p>`;}
function gunBuild(g,gi){const G=gunInfo(g); if(!G) return '<p class="note">This weapon takes no add-ons.</p>';
  const {o,C}=G, B=g.build||{}, intBy={}; G.ints.forEach(x=>{if(x.slot)(intBy[x.slot]=intBy[x.slot]||[]).push(x.n);});
  const mount=s=>intBy[s]?`built in: ${intBy[s].join(', ')}`:B[s]&&GB.ACC[B[s]]?GB.accName(B[s]):'free';
  const how=`<details class="iphow" data-iphow="gun"${HOW.gun?' open':''}><summary>How this works</summary><p class="note">Each mount on the gun holds one add-on; built-in parts take their mount and can't be changed. Recoil compensation from several parts adds up, but only cancels recoil. A smartgun system only helps if you have smartlink cyberware or smart goggles, and a laser sight or a scope can't be used with a smartlink on the same shot. Everything you pick here is added to the gun's price.</p></details>`;
  const mounts=`<div class="vbars gmounts">${G.slots.map(s=>`<div class="gmount${intBy[s]?' int':B[s]?' on':''}"><span>${esc(GSLOT[s]||s)}</span><b>${esc(mount(s))}</b></div>`).join('')}</div>`;
  const side=`<div class="ipcol-side">${how}${mounts}${gunTiles(G)}<div class="iprow"><span>Add-ons</span><b>+${fmt(C.cost-o.cost)}¥</b></div>${C.warn.map(x=>`<p class="wbw">${esc(x)}</p>`).join('')}${C.ext.length?`<p class="note">${esc(C.ext.join('. '))}.</p>`:''}</div>`;
  const grp=(id,title,tagline,list)=>{const open=!GBSHUT.has(gi+':'+id); return `<details class="vgrp" data-ipgbg="${gi}:${id}"${open?' open':''}><summary><b>${esc(title)}</b><span class="vgrp-n">${esc(tagline)}</span></summary><ul class="vcl">${list}</ul></details>`;};
  const groups=G.slots.map(s=>{const lab=GSLOT[s]||s;
    if(intBy[s]) return grp(s,lab,'built in',`<li class="vck fac"><div class="vck-h"><b>${esc(intBy[s].join(', '))}</b><span class="vck-tag">Built in</span></div></li>`);
    const {out,no}=GB.accFor(o,s); if(!out.length&&!no.length) return '';
    const cur=B[s]&&out.some(x=>x.k===B[s])?B[s]:'';
    const li=(k,j,dis,why,tag)=>{const a=GB.ACC[k]||{}, on=k===cur, id=`ipgb_${gi}_${s}_${j}`, mine=tag==='mine';
      return `<li class="vck ${on?'on':dis?'no':'off'}${mine?' mine':''}"><div class="vck-h"><label><input type="radio" name="ipgb_${gi}_${s}" id="${id}" data-ipgb="${gi}" data-slot="${s}" value="${esc(k)}"${mine?' data-own="1"':''}${on?' checked':''}${dis?' disabled':''}> <b>${esc(GB.accName(k))}</b></label>${mine?'<span class="vck-tag own">Yours</span>':''}<span class="vck-p">${esc(a.pg||'')}</span></div>`+
        `<div class="vck-c">${dis?`<span class="vck-w">${esc(why)}</span>`:on?`<span class="vck-n">On this gun</span>`:mine?`<span class="vck-n">In your gear${(()=>{const n=looseOf(k).reduce((a,[x])=>a+(+x.qty||1),0), st=looseOf(k).every(([x])=>x.at); return ` (${n})${st?' · in the Stash':''} · no cost to fit`;})()}</span>`:`<span class="vck-n">${fmt(GB.accPrice(o,k))}¥${GB.accShort(k)?' · '+esc(GB.accShort(k)):''}</span>`}</div>`+
        `${a.fx?`<details class="vck-d"><summary>What it does</summary><p>${esc(a.fx)}</p></details>`:''}</li>`;};
    const none=`<li class="vck ${cur?'off':'on'}"><div class="vck-h"><label><input type="radio" name="ipgb_${gi}_${s}" id="ipgb_${gi}_${s}_n" data-ipgb="${gi}" data-slot="${s}" value=""${cur?'':' checked'}> <b>Nothing on this mount</b></label></div>${cur&&(g.buildOwn||{})[s]?`<div class="vck-c"><span class="vck-n">The ${esc(GB.accName(cur))} goes back to your gear</span></div>`:''}</li>`;
    const fitK=out.map(x=>x.k), mineK=fitK.filter(k=>k!==cur&&looseOf(k).length), elsewhere=[];
    fitK.forEach(k=>onOtherGuns(gi,k).forEach(([j,sl])=>elsewhere.push([k,j,sl])));
    const away=elsewhere.map(([k,j,sl],n)=>{const id=`${gi}|${s}|${j}|${sl}|${k}`, ask=GBASK===id, wn=esc(GEARDB[S.gear[j].key].n);
      return `<li class="vck no away"><div class="vck-h"><button type="button" class="vck-away" data-ipgbmv="${esc(id)}" aria-expanded="${ask}"><b>${esc(GB.accName(k))}</b></button><span class="vck-tag">On another gun</span></div>`+
        `<div class="vck-c"><span class="vck-w">On your ${wn} (${esc(GSLOT[sl]||sl)})</span></div>`+
        (ask?`<div class="vck-ask" role="alertdialog" aria-label="Move the ${esc(GB.accName(k))}"><p>Take the ${esc(GB.accName(k))} off your ${wn} and fit it here? Nothing is bought; the ${wn} loses it.</p><button type="button" class="primary" data-ipgbyes="${esc(id)}">Move it here</button><button type="button" class="ghost" data-ipgbno>Keep it where it is</button></div>`:'')+`</li>`;}).join('');
    const shop=GBMODE==='all'?out.filter(x=>x.k===cur||!mineK.includes(x.k)).map((x,j)=>li(x.k,j)).join('')+(GBHIDE?'':no.map((x,j)=>li(x.k,'x'+j,1,x.why)).join('')):(cur&&!mineK.includes(cur)?li(cur,'c'):'');
    const list=none+mineK.map((k,j)=>li(k,'m'+j,0,'','mine')).join('')+away+shop;
    return grp(s,lab,`${cur?GB.accName(cur):'free'}${mineK.length?` · ${mineK.length} yours`:''}${elsewhere.length?` · ${elsewhere.length} on other guns`:''}${GBMODE==='all'?` · ${out.length} fit`:''}`,list);}).join('');
  const ammos=AMMOS.filter(k=>GEARDB[k]&&bookOn(GEARDB[k].src));
  const ammo=grp('ammo','Loaded ammo',GEARDB[G.am]?GEARDB[G.am].n.replace(/ \(10( rounds)?\)/,''):'',ammos.map((k,j)=>{const it=GEARDB[k], on=k===G.am, why=ammoNo(k,g,G), dis=!!why&&!on; if(dis&&GBHIDE) return '';
    return `<li class="vck ${on?'on':dis?'no':'off'}"><div class="vck-h"><label><input type="radio" name="ipga_${gi}" id="ipga_${gi}_${j}" data-ipga="${gi}" value="${esc(k)}"${on?' checked':''}${dis?' disabled':''}> <b>${esc(it.n.replace(/ \(10( rounds)?\)/,''))}</b></label><span class="vck-p">${esc(pgc(it.pg))}</span></div><div class="vck-c">${why?`<span class="vck-w">${on?'Doesn\u2019t fit this gun. ':''}${esc(why)}</span>`:`<span class="vck-n">${fmt(gv(it.c,0))}¥ per 10 · buy the rounds themselves in the shop</span>`}${ammoFx(k)}</div></li>`;}).join(''));
  const bar=`<div class="vtool"><div class="vseg" role="group" aria-label="Add-ons to show"><button type="button" class="ghost" data-ipgbm="mine" aria-pressed="${GBMODE==='mine'}">Mine only</button><button type="button" class="ghost" data-ipgbm="all" aria-pressed="${GBMODE==='all'}">Everything that fits</button></div><button type="button" class="ghost" data-ipgball="open">Open all</button><button type="button" class="ghost" data-ipgball="close">Close all</button>${GBMODE==='all'?`<label class="bk"><input type="checkbox" data-ipgbh="1"${GBHIDE?' checked':''}> Hide ones that don't fit</label>`:''}</div>`;
  return `<div class="wb gbuild ipgb">${side}<div class="ipcol-main"><h4 style="margin:12px 0 4px">Add-ons</h4>${bar}<div class="vcheck">${groups}${ammo}</div></div></div>`;}
document.addEventListener('change',e=>{const t=e.target; if(!t||!t.dataset) return;
  if(t.dataset.ipgb!==undefined||t.dataset.ipga!==undefined){const gi=+(t.dataset.ipgb!==undefined?t.dataset.ipgb:t.dataset.ipga), g=S.gear[gi]; if(!g) return; g.build=g.build||{};
    if(t.dataset.ipga!==undefined) g.build.ammo=t.value; else gbSet(g,t.dataset.slot,t.value||'',t.dataset.own?'gear':'shop');
    if(t.dataset.ipgb!==undefined){IP.gi=S.gear.indexOf(g); if(IP.gi<0) return;}
    S.gear.forEach(x=>delete x._migrated); const id=t.id; render(); draw(); const el=id&&$i(id); if(el) el.focus({preventScroll:true}); return;}
  if(t.dataset.ipgbh!==undefined){GBHIDE=t.checked; draw();}});
document.addEventListener('toggle',e=>{const d=e.target; if(d&&d.dataset&&d.dataset.ipgbg){if(d.open) GBSHUT.delete(d.dataset.ipgbg); else GBSHUT.add(d.dataset.ipgbg);}},true);
document.addEventListener('click',e=>{const t=e.target; if(!t||!t.closest) return;
  const m=t.closest('#b2item [data-ipgbm]'); if(m){GBMODE=m.dataset.ipgbm; draw(); const f=document.querySelector(`#b2item [data-ipgbm="${GBMODE}"]`); if(f) f.focus({preventScroll:true}); return;}
  const mv=t.closest('#b2item [data-ipgbmv]'); if(mv){GBASK=GBASK===mv.dataset.ipgbmv?null:mv.dataset.ipgbmv; draw(); const f=document.querySelector(GBASK?'#b2item [data-ipgbyes]':`#b2item [data-ipgbmv="${CSS.escape(mv.dataset.ipgbmv)}"]`); if(f) f.focus({preventScroll:true}); return;}
  const no=t.closest('#b2item [data-ipgbno]'); if(no){const id=GBASK; GBASK=null; draw(); const f=id&&document.querySelector(`#b2item [data-ipgbmv="${CSS.escape(id)}"]`); if(f) f.focus({preventScroll:true}); return;}
  const yes=t.closest('#b2item [data-ipgbyes]'); if(yes){const [gi,s,j,sl,k]=yes.dataset.ipgbyes.split('|'), g=S.gear[+gi]; GBASK=null; if(!g) return;
    gbSet(g,s,k,[+j,sl]); S.gear.forEach(x=>delete x._migrated); render(); draw(); const f=document.querySelector(`#b2item input[data-ipgb][data-slot="${s}"]:checked`); if(f) f.focus({preventScroll:true}); return;}});
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-ipgball]'); if(!b) return; const gi=IP.gi;
  document.querySelectorAll('#b2item details[data-ipgbg]').forEach(d=>{const k=d.dataset.ipgbg; if(b.dataset.ipgball==='open') GBSHUT.delete(k); else GBSHUT.add(k);}); draw();});

// ---------- items with an options checklist (2026-11-28): the Builder's own checklist (HB), shown like the vehicle build-out ----------
const HBN={eyes:'Cybereyes',ears:'Cyberears',secarmor:'Security armor',helmet:'Security helmet',rcdeck:'Remote control deck',crd:'Cranial remote deck'};
function hbBar(lab,used,of,note){const pct=of>0?Math.min(100,Math.round(used/of*100)):0, over=used>of+1e-9;
  return `<div class="vbar${over?' over':''}"><div class="vb-l"><span>${esc(lab)}</span><b>${fmtE(used)} of ${fmtE(of)}${note?` <small>${esc(note)}</small>`:''}</b></div><div class="vb-t"><i style="width:${pct}%"></i></div></div>`;}
const fmtE=n=>String(Math.round((+n||0)*100)/100);
function hbInfo(g){return typeof hbFixG==='function'?hbFixG(g):null;}
function hbTiles(C){const k=C.k, T=[['Price',fmt(C.total)+'¥',C.disc?`package −${fmt(C.disc)}¥`:'']];
  if(k==='eyes'||k==='ears'||k==='crd') T.push(['Essence',fmtE(C.ess),C.hostEss!=null?`the base ${fmtE(C.hostEss)}`:'']);
  if(C.flux!=null) T.push(['Flux',C.flux]); if(C.wt!=null) T.push(['Weight',C.wt+' kg']); return tilesHTML(T);}
function hbBuilt(g){const C=hbInfo(g); if(!C) return ''; const on=C.rows.filter(x=>!x.fixed).map(x=>esc(x.n)).concat((C.extras||[]).map(x=>esc(x.n)));
  return `${hbTiles(C)}<div class="iprows">${head2('Options on it')}${row(on.length?on.join(', '):'none','','')}</div>${C.notes.map(n=>`<p class="gstat">${esc(n)}</p>`).join('')}${lockerHTML(g)}`;}
function hbBuild(g,gi){const C=hbInfo(g); if(!C) return ''; const k=C.k, S=g.hb;
  const how=`<details class="iphow" data-iphow="hb"${HOW.hb?' open':''}><summary>How this works</summary><p class="note">${esc(HB.INTRO[k]||'')} Tick an option to add it, then pick its rating; greyed-out ones don't fit yet, with the reason. <span class="pg">${esc(HB.PAGES[k]||'')}</span></p></details>`;
  const bars=[]; if(k==='eyes'){bars.push(hbBar('Free accessory Essence',Math.min(C.accEss,C.free),C.free,S&&S.single?'single eye':'pair')); if(C.cap!=null) bars.push(hbBar('Accessories (Cybertechnology limit)',C.accEss,C.cap));}
  if(k==='ears') bars.push(hbBar('Free feature (.2 Essence or less)',C.free,.2));
  const side=`<div class="ipcol-side">${how}${bars.length?`<div class="vbars">${bars.join('')}</div>`:''}${hbTiles(C)}${C.bad&&C.bad.length?C.bad.map(b=>`<p class="wbw">${esc(b)}</p>`).join(''):''}${C.notes.map(n=>`<p class="gstat">${esc(n)}</p>`).join('')}</div>`;
  return `<div class="wb vbuild iphb">${side}<div class="ipcol-main"><h4 style="margin:12px 0 4px">Options</h4><div class="vcheck">${HB.checklist(g.key,S,HBENV,gi)}</div></div></div>`;}

// ---------- armor with gel packs or camouflage (2026-11-28) ----------
// Saves through data-ipgel and data-ipcamo, handled here, writing the same g.gel and g.camo the gear row uses.
function armBI(g){const it=GEARDB[g.key]||{}, A=typeof ASTAT!=='undefined'&&ASTAT[g.key], m=String(it.s||'').match(/^\s*(\+?\d+)\s*\/\s*(\+?\d+)/); return A?[A[0],A[1]]:m?[m[1],m[2]]:['—','—'];}
function armTiles(g){const [b,i]=armBI(g), it=GEARDB[g.key]||{}, hard=!!g.gel||/Hardened/.test(it.s||'')||camoKind(g.key)==='mil';
  return tilesHTML([['Ballistic',b],['Impact',i],['Hardened',hard?'yes':'no',g.gel?'gel packs':hard?'military armor':''],['Pattern',camoKind(g.key)?(g.camo||(camoKind(g.key)==='mil'?'standard finish':'not picked')):'—']]);}
function armBuilt(g){return `${armTiles(g)}${lockerHTML(g)}`;}
function armBuild(g,gi){const it=GEARDB[g.key]||{}, gelable=typeof gelOK==='function'&&gelOK(it)&&bookOn('fof'), ck=camoKind(g.key), base=gv(it.c,g.r);
  const how=`<details class="iphow" data-iphow="arm"${HOW.arm?' open':''}><summary>How this works</summary><p class="note">${gelable?'Gel packs are pouches of gel that set hard the instant a bullet strikes. They make the armor Hardened at its normal ratings, so an attack whose base Power is no higher than the rating doesn’t get through at all. They also halve its Concealability (rounded down), add a quarter to its weight and multiply its price by five (FoF p. 53). ':''}${ck?'A camouflage pattern adds 4 to the target number of anyone trying to spot you in matching terrain and takes 2 off it in the wrong terrain. Moving counts as a very obvious action to anyone watching (FoF p. 77). Pick the pattern it was bought in.':''}</p></details>`;
  const side=`<div class="ipcol-side">${how}${armTiles(g)}<div class="iprow"><span>Price with options</span><b>${fmt(cost(g))}¥</b></div></div>`;
  const grp=(id,title,tag,list)=>`<details class="vgrp" data-ipgbg="${gi}:${id}"${GBSHUT.has(gi+':'+id)?'':' open'}><summary><b>${esc(title)}</b><span class="vgrp-n">${esc(tag)}</span></summary><ul class="vcl">${list}</ul></details>`;
  const gel=gelable?grp('gel','Gel packs',g.gel?'fitted':'none',`<li class="vck ${g.gel?'on':'off'}"><div class="vck-h"><label><input type="checkbox" id="ipgel_${gi}" data-ipgel="${gi}"${g.gel?' checked':''}> <b>Gel packs</b></label><span class="vck-p">FoF p. 53</span></div><div class="vck-c"><span class="vck-n">+${fmt(base*4)}¥ (five times the armor's price in all) · Hardened · Concealability halved · weight +25%</span></div></li>`):'';
  const pats=(typeof CAMO_PATTERNS!=='undefined'?CAMO_PATTERNS:[]);
  const camo=ck?grp('camo','Camouflage pattern',g.camo||(ck==='mil'?'standard finish':'not picked'),[['',ck==='mil'?'Standard military finish':'Not picked yet']].concat(pats.map(x=>[x,x])).map(([v,l],j)=>`<li class="vck ${(g.camo||'')===v?'on':'off'}"><div class="vck-h"><label><input type="radio" name="ipcamo_${gi}" id="ipcamo_${gi}_${j}" data-ipcamo="${gi}" value="${esc(v)}"${(g.camo||'')===v?' checked':''}> <b>${esc(l)}</b></label></div></li>`).join('')):'';
  return `<div class="wb vbuild iparm">${side}<div class="ipcol-main"><h4 style="margin:12px 0 4px">Options</h4><div class="vcheck">${gel}${camo}</div></div></div>`;}
document.addEventListener('change',e=>{const t=e.target; if(!t||!t.dataset) return;
  if(t.dataset.ipgel!==undefined||t.dataset.ipcamo!==undefined){const gi=+(t.dataset.ipgel!==undefined?t.dataset.ipgel:t.dataset.ipcamo), g=S.gear[gi]; if(!g) return;
    if(t.dataset.ipgel!==undefined) g.gel=t.checked; else if(t.value) g.camo=t.value; else delete g.camo;
    const id=t.id; render(); draw(); const el=id&&$i(id); if(el) el.focus({preventScroll:true});}});

// ---------- cyber body: cyberlimbs, cybertorso, cyberskull (2026-11-28) ----------
// CBUI.view draws the whole plan; the summary tiles and warnings move to the side column, the limb cards fill the main one.
function cbSplit(){const C=cbChar(), html=CBUI.view(S.cbody,C,CBENV,{dropped:CB_DROP,addList:true,focus:window.CB_FOCUS||''}); CB_DROP=[];
  const tmp=document.createElement('div'); tmp.innerHTML=html; const root=tmp.querySelector('.cb')||tmp;
  const tiles=root.querySelector('.cb-tiles'), warns=[...root.children].filter(x=>x.matches('.cb-warn,.cb-bad'));
  const side=(tiles?tiles.outerHTML:'')+warns.map(w=>w.outerHTML).join(''); if(tiles) tiles.remove(); warns.forEach(w=>w.remove());
  return {C,side,main:root.outerHTML};}
function cbRows(){const R=cbCalc(); if(!R||!R.rows.length) return '<p class="note">Nothing planned yet.</p>';
  return `<ul class="iplist">${R.rows.map(r=>`<li><span>${esc(r.where?r.where+': ':'')}${esc(r.n)}</span><b>${fmt(r.cost||0)}¥${r.ess?` · ${r.ess} Ess`:''}</b></li>`).join('')}</ul>`;}
function cbBuilt(g){const P=cbSplit(); return `<div class="cb">${P.side}</div>${cbRows()}${lockerHTML(g)}`;}
function cbBuild(g,gi){const P=cbSplit(), C=P.C;
  const how=`<details class="iphow" data-iphow="cb"${HOW.cb?' open':''}><summary>How this works</summary><p class="note">Cyberlimbs are planned as one body because they affect each other. Every full cyberarm or cyberleg starts at Strength 3 and can be enhanced on its own; a hand, foot or forearm only adds grip strength. In a melee fight where it isn't clear which limb is doing the work, you either use the average Strength of all four limbs (rounded down) or lead with your strongest limb and take a target-number penalty for the gap (CT p. 50–51). The tiles show those averages. A matched pair of full cyberarms or cyberlegs can buy Body enhancement for both, and a cybertorso or cyberskull adds 1 Body each. Plating adds armor on top of what you wear. Accessories such as hand blades go into one specific limb (CT p. 30–37).</p><p class="note">This plan uses the runner’s natural Body ${C.body}, Strength ${C.str} and Quickness ${C.quick}${C.troll?' (troll: cyberlimbs start at Strength 8)':''}.</p></details>`;
  const R=cbCalc()||{cost:0,ess:0};
  const side=`<div class="ipcol-side">${how}<div class="cb">${P.side}</div><button type="button" class="ghost" id="cbClear">Remove the cyber body plan</button></div>`;
  return `<div class="wb vbuild ipcb">${side}<div class="ipcol-main">${P.main}</div></div>`;}

// ---------- game terms explained in the build-outs (2026-11-28) ----------
// A game term in a "What it does" fold or a How this works note gets a dotted underline; tapping it opens the rules
// key's plain-language entry (builder2/desc/key.json) under that paragraph. Stat tiles get a ? after their label.
// Shop builds only, where DESCKEY exists. Open entries are kept across redraws in GL_OPEN ("place|key").
var GLOSS=[[/\btarget numbers?\b/i,'tn'],[/\bdamage codes?\b/i,'dmg'],[/\bPower\b/,'dmg'],[/\brecoil compensation\b/i,'recoil'],[/\brecoil\b/i,'recoil'],
  [/\bConcealability\b/i,'conceal'],[/\bBallistic\b/,'armor'],[/\bImpact\b/,'armor'],[/\bHardened\b/i,'hardened'],[/\bsmart(?:gun|link)s?\b/i,'smart'],
  [/\bfull auto\b|\bfull-auto\b|\bburst\b/i,'mode'],[/\bBody Index\b/,'bodyindex'],[/\bEssence\b/,'essence'],[/\bReach\b/,'reach'],[/\bStun\b|\bPhysical\b/,'stun'],[/\barea[- ]effect\b/i,'area'],[/\bcamouflage\b/i,'camo'],
  [/\bwound level\b|\bDamage Level\b|\bstag(?:e|es|ed|ing)\b/i,'stage'],[/\bCombat Pool\b/,'pool'],[/\bControl Pool\b/,'control'],[/\bInitiative\b/,'init'],[/\bReaction\b/,'reaction'],
  [/\bHandling\b/,'handling'],[/\bSignature\b/,'sig'],[/\bAutonav\b/i,'autonav'],[/\bPilot\b/,'pilot'],[/\bAcceleration\b/,'accel'],
  [/\bMPCP\b/,'mpcp'],[/\bHardening\b/,'hardening'],[/\bactive memory\b/i,'active'],[/\bstorage memory\b/i,'storage'],[/\bresponse increase\b/i,'response'],[/\bpersona programs?\b/i,'persona'],[/\bMp\b/,'mp']];
var GLTILE={'Damage':'dmg','Modes':'mode','Ammo':'ammo','Concealability':'conceal','Recoil comp':'recoil','Aim':'smart','Ballistic':'armor','Impact':'armor','Hardened':'hardened','Pattern':'camo','Essence':'essence'};
// vehicle stat tiles and the deck's stat lines use their own labels
var GLVT={'Handling':'handling','Speed':'speed','Accel':'accel','Acceleration':'accel','Body':'vbody','Armor':'varmor','Signature':'sig','Sig':'sig','Autonav':'autonav','Pilot':'pilot','Load':'load'};
var GLDK={'MPCP':'mpcp','Hardening':'hardening','Active memory':'active','Storage':'storage','Response increase':'response','Response':'response','Persona':'persona'};
var GL_OPEN=new Set();
function glPlace(el){const cx=el.closest('[data-glctx]'); if(cx) return 'dsc:'+cx.dataset.glctx; const li=el.closest('li'), inp=li&&li.querySelector('input[id]'); if(inp) return inp.id; if(li){const b=li.querySelector('b'); if(b) return 'li:'+b.textContent;}
  const h=el.closest('[data-iphow]'); if(h) return 'how:'+h.dataset.iphow; return el.closest('.vtiles')?'vtiles':el.closest('#deckStats')?'dktiles':el.closest('.iptiles')?'tiles':'p';}
function glBox(k){const e=DESCKEY[k]; const d=document.createElement('div'); d.className='glb'; d.dataset.glbox=k; d.setAttribute('role','note');
  d.innerHTML=`<b>${esc(e.t)}.</b> ${esc(e.x)} <span class="pg">${esc(e.pg||'')}</span>`; return d;}
function glWrap(node,used){let cur=node; for(;;){const t=cur.nodeValue; let best=null;
  for(const [re,k] of GLOSS){if(used.has(k)||!DESCKEY[k]) continue; const m=re.exec(t); if(m&&(!best||m.index<best.i)) best={i:m.index,n:m[0].length,k};}
  if(!best) return; used.add(best.k); const hit=cur.splitText(best.i), rest=hit.splitText(best.n);
  const b=document.createElement('button'); b.type='button'; b.className='gl'; b.dataset.gl=best.k; b.textContent=hit.nodeValue; b.setAttribute('aria-expanded','false'); hit.replaceWith(b); cur=rest;}}
function glossApply(root){if(typeof DESCKEY==='undefined'||!root) return;
  root.querySelectorAll('details.vck-d > p, .iphow p.note, .dsc > p').forEach(p=>{if(p.dataset.gld) return; p.dataset.gld='1'; const used=new Set();
    const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT), L=[]; while(w.nextNode()) L.push(w.currentNode);
    L.forEach(n=>{if(!n.parentElement.closest('button,a,.pg')) glWrap(n,used);});
    const pl=glPlace(p); [...used].forEach(k=>{if(GL_OPEN.has(pl+'|'+k)) glToggle(p.querySelector(`[data-gl="${k}"]`),true);});});
  root.querySelectorAll('.iptiles > div > .b2k, .vtiles > .vt > span:first-child, #deckStats .stat > .k').forEach(s=>{if(s.querySelector('.gl')) return; const lab=(s.firstChild&&s.firstChild.nodeValue||'').trim(), M=s.closest('.vtiles')?GLVT:s.closest('#deckStats')?GLDK:GLTILE, k=M[lab]; if(!k||!DESCKEY[k]) return;
    const b=document.createElement('button'); b.type='button'; b.className='gl glq'; b.dataset.gl=k; b.textContent='?'; b.setAttribute('aria-label','What '+s.textContent.trim()+' means'); b.setAttribute('aria-expanded','false'); s.append(b);
    if(GL_OPEN.has(glPlace(b)+'|'+k)) glToggle(b,true);});}
// the entry goes under the paragraph (or under the tiles), once per term
function glToggle(b,on){if(!b) return; const k=b.dataset.gl, tiles=b.closest('.iptiles,.vtiles,#deckStats'), host=tiles||b.closest('p'); if(!host) return; const pl=glPlace(tiles?b:host);
  let box=null; for(let x=host.nextElementSibling; x&&x.matches('.glb'); x=x.nextElementSibling) if(x.dataset.glbox===k) box=x;
  const want=on==null?!box:on; if(want&&!box){let at=host; while(at.nextElementSibling&&at.nextElementSibling.matches('.glb')) at=at.nextElementSibling; at.after(glBox(k));} else if(!want&&box) box.remove();
  host.querySelectorAll(`[data-gl="${k}"]`).forEach(x=>x.setAttribute('aria-expanded',String(want))); if(want) GL_OPEN.add(pl+'|'+k); else GL_OPEN.delete(pl+'|'+k);}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#b2item [data-gl], #b2shop [data-gl]'); if(!b) return; e.preventDefault(); e.stopPropagation(); glToggle(b);},true);

// ---------- the panel ----------
function draw(){const P=$i('b2item'); if(!IP.open||!P) return; const g=S.gear[IP.gi], k=kindOf(g); if(!k){close(); return;}
  const ch=IP.child!=null&&S.gear[IP.child]?IP.child:null; if(ch==null) IP.child=null;
  const body=$i('ipBody'), host=$i('ipHost'), foot=$i('ipFoot'); let name, price, kind, childName='', childKind='', html='';
  if(k==='deck'){const dk=typeof deckInfo==='function'?deckInfo():null; if(!dk){close(); return;}
    name=dk.name; price=S.gear.filter(x=>(x.key&&/^(deck|prog2?):/.test(x.key))||(!x.key&&(x.cat==='deck'||x.cat==='prog'))).reduce((a,x)=>a+cost(x),0); kind='Cyberdeck · '+pgc(GEARDB[g.key]&&GEARDB[g.key].pg)+' · deck, programs and options';
    if(ch!=null){childName=progName(S.gear[ch]); childKind='Program on the '+esc(name)+' · '+esc(pgc(GEARDB[S.gear[ch].key].pg)); html=deckChild(dk,ch);}
    else if(IP.sec!=='build') html=IP.sec==='play'?deckPlay(dk):deckBuilt(dk,g);}
  else if(k==='cb'){const R=cbCalc()||{cost:0,ess:0}; name='Cyber body'; price=R.cost; kind=`Cyberlimbs, cybertorso and cyberskull · CT p. 30–37, 49–52 · Essence ${R.ess}`;
    html=IP.sec==='build'?cbBuild(g,IP.gi):cbBuilt(g);}
  else if(k==='arm'){const it=GEARDB[g.key]; name=it?it.n:g.name; price=cost(g); kind=`Armor · ${pgc(it&&it.pg)} · with its options`;
    html=IP.sec==='build'?armBuild(g,IP.gi):armBuilt(g);}
  else if(k==='hb'){const it=GEARDB[g.key], hk=HB.kind(g.key); name=it?it.n:g.name; price=cost(g); kind=`${HBN[hk]||'Item'} · ${HB.PAGES[hk]||pgc(it&&it.pg)} · with its options`;
    html=IP.sec==='build'?hbBuild(g,IP.gi):hbBuilt(g);}
  else if(k==='gun'){const it=GEARDB[g.key]; name=it?it.n:g.name; price=cost(g); kind=`${gtype(g)} · ${pgc(it&&it.pg)} · gun and add-ons`;
    html=IP.sec==='play'?gunPlay(g):IP.sec==='build'?gunBuild(g,IP.gi):gunBuilt(g);}
  else {const V=vehInfo(IP.gi); name=V.name; price=cost(g); kind=V.kind;
    if(ch!=null){const w=S.gear[ch]; childName=esc(GEARDB[w.key].n); childKind=(w.at===V.name?'Mounted on the ':'Was on the ')+esc(name)+' · '+esc(pgc(GEARDB[w.key].pg)); html=vehChild(V,ch);}
    else html=IP.sec==='play'?vehPlay(V):IP.sec==='build'?vehBuild(V):vehBuilt(V);}
  const crumb=ch!=null?`<button type="button" class="ghost ipback" data-ipback="1">‹ ${esc(name)}</button>`:'';
  $i('ipHead').innerHTML=`<div class="iptop">${crumb}<span class="ipcrumb">${ch!=null?esc(name)+' › '+childName:'Gear › '+esc(name)}</span><button type="button" class="ghost ipx" data-ipx="1">Close</button></div>
   <div class="iph"><h2 id="ipTitle">${ch!=null?childName:esc(name)}</h2><b>${fmt(ch!=null?cost(S.gear[ch]):price)}¥</b></div>
   <p class="ipkind">${ch!=null?childKind:esc(kind)}</p>
   ${ch==null?`<div class="iptabs" role="tablist" aria-label="Sections">${Object.keys(SECN).map(s=>`<button type="button" role="tab" data-ipsec="${s}" aria-selected="${IP.sec===s}">${SECN[s]}</button>`).join('')}</div>`:''}`;
  const deckBuild=k==='deck'&&ch==null&&IP.sec==='build';
  if(deckBuild){body.hidden=true; body.innerHTML=''; host.hidden=false; cardIn();}
  else {cardHome(); host.hidden=true; body.hidden=false; body.innerHTML=html;}
  glossApply($i('b2item'));
  foot.hidden=!(ch==null&&IP.sec==='build'); foot.innerHTML=foot.hidden?'':noteHTML(IP.gi);
  P.setAttribute('aria-labelledby','ipTitle');}
function stub(){const s=$i('ipDeckHome'); if(!s) return; const gi=deckGi(), dk=gi>=0&&typeof deckInfo==='function'?deckInfo():null;
  document.body.classList.toggle('b2ipdk',!!dk); s.hidden=!dk; if(!dk){s.innerHTML=''; return;}
  const n=dk.utils.length, ld=dk.utils.filter(u=>u.g.loaded).length;
  s.innerHTML=`<div class="ipstub"><button type="button" class="iplink" data-ipopen="${gi}">${esc(dk.name)}</button><small>Cyberdeck · MPCP ${dk.mpcp}</small><span class="ipchip">${ld} of ${n} loaded · ${fmt(dk.used)}/${fmt(dk.am)} Mp</span></div>`;}
function open(gi,sec,from){if(gi<0||!kindOf(S.gear[gi])) return;
  // the cyber body plan opens in the shop's full-width workshop, like the Marketplace, wherever it's opened from (the player, 2026-12-01)
  if(kindOf(S.gear[gi])==='cb'&&window.SR2SHOP&&SR2SHOP.workOn&&!(SR2SHOP.SH.open&&SR2SHOP.SH.work===gi)){SR2SHOP.workOn(gi); return;} IP.open=true; IP.gi=gi; IP.g=S.gear[gi]; IP.child=null; IP.cg=null; IP.sec=sec||(document.body.classList.contains('b2gn')?'play':'build'); IP.from=from||null;
  let P=$i('b2item'); document.body.classList.add('b2ip');
  if(!P){P=document.createElement('aside'); P.id='b2item'; P.className='b2item'; P.setAttribute('aria-label','Item'); P.innerHTML='<div id="ipHead"></div><div id="ipBody"></div><div id="ipHost" hidden></div><div id="ipFoot" hidden></div>'; document.body.appendChild(P);
    const sc=document.createElement('button'); sc.type='button'; sc.id='b2ipscrim'; sc.className='b2ipscrim'; sc.tabIndex=-1; sc.setAttribute('aria-label','Close'); sc.dataset.ipx='1'; document.body.appendChild(sc);}
  P.hidden=false; $i('b2ipscrim').hidden=false;
  // items whose controls the page also draws (checklists, the cyber body): the page redraws first, leaving only a line behind
  if(['hb','cb'].includes(kindOf(IP.g))&&typeof render==='function') render();
  draw(); syncBtns(); const t=P.querySelector('[data-ipsec][aria-selected="true"]')||P.querySelector('.ipx'); if(t) t.focus({preventScroll:true});}
function close(){if(!IP.open) return; const wasHb=!!(IP.g&&['hb','cb'].includes(kindOf(IP.g))); IP.open=false; IP.g=null; IP.cg=null; cardHome(); const P=$i('b2item'); if(P) P.hidden=true; const sc=$i('b2ipscrim'); if(sc) sc.hidden=true; document.body.classList.remove('b2ip'); syncBtns();
  const f=IP.from&&document.querySelector(IP.from); IP.from=null; if(f&&f.offsetParent!==null) f.focus({preventScroll:true});
  // the page's Options list left this item out while it was open here; draw it back now
  if(wasHb&&typeof render==='function') render();}
// the openers say whether the panel is open: Open the deck reads Close the deck while it is, like the old fold
function syncBtns(){const on=IP.open&&IP.gi===deckGi();
  document.querySelectorAll('[data-st="deck"]').forEach(b=>{b.setAttribute('aria-expanded',String(on)); b.setAttribute('aria-controls','b2item'); if(b.classList.contains('gdeckbtn')) b.textContent=on?'Close the deck':'Open the deck';});
  document.querySelectorAll('[data-ipopen]').forEach(b=>{b.setAttribute('aria-expanded',String(IP.open&&IP.gi===+b.dataset.ipopen)); b.setAttribute('aria-controls','b2item');});
  document.querySelectorAll('#gearBody .gname[data-gopen]').forEach(b=>{const i=+b.dataset.gopen, k=kindOf(S.gear[i]); if(k==='veh'||(k==='deck'&&i===deckGi())){b.setAttribute('aria-expanded',String(IP.open&&IP.gi===i)); b.setAttribute('aria-controls','b2item');}});}
// an opener pressed again while its item is showing closes the panel (a toggle, as Open the deck was)
const toggle=(gi,sec,from)=>{if(IP.open&&IP.gi===gi) close(); else open(gi,sec,from);};
// the page keeps a one-line deck row where the card was (Game night's Gear and ammo shows it; the Runner tab has the Gear row)
function mount(){const c=$i('deckCard'); if(!c||$i('ipDeckHome')) return; const s=document.createElement('section'); s.id='ipDeckHome'; s.className='card ses ipdeckhome'; s.hidden=true; c.parentElement.insertBefore(s,c);}
// the open item is followed by identity, so removing a line above it (or a Stash merge) doesn't switch the panel to another item
function follow(){if(!IP.open) return; const i=S.gear.indexOf(IP.g); if(i<0){close(); return;} IP.gi=i;
  if(IP.child!=null){const c=S.gear.indexOf(IP.cg); IP.child=c<0?null:c; if(c<0) IP.cg=null;}}
const _render=render; render=function(){_render.apply(this,arguments); try{mount(); stub(); follow(); if(IP.open&&!kindOf(S.gear[IP.gi])) close(); if(IP.open) draw(); syncBtns();}catch(err){console.error(err);}};
// openers: an item's Gear row name (the deck in use, any vehicle), Open the deck, the one-line deck row and Rigging's vehicle names
// (data-ipopen); inside: sections, a thing inside the item, back, close
document.addEventListener('click',e=>{const t=e.target; if(!t||!t.closest) return;
  const op=t.closest('[data-ipopen]'); if(op){e.preventDefault(); e.stopPropagation(); toggle(+op.dataset.ipopen,null,`[data-ipopen="${op.dataset.ipopen}"]`); return;}
  const gn=t.closest('.gname[data-gopen]'); if(gn){const i=+gn.dataset.gopen, k=kindOf(S.gear[i]); if(k==='veh'||(k==='deck'&&i===deckGi())){e.preventDefault(); e.stopPropagation(); toggle(i,null,`.gname[data-gopen="${i}"]`); return;}}
  const db=t.closest('[data-st="deck"]'); if(db){e.preventDefault(); e.stopPropagation(); toggle(deckGi(),'build','[data-st="deck"]'); return;}
  if(!IP.open) return;
  const P=$i('b2item'); if(t.closest('[data-ipx]')){close(); return;}
  if(P&&P.contains(t)){const s=t.closest('[data-ipsec]'); if(s){IP.sec=s.dataset.ipsec; IP.child=null; IP.cg=null; draw(); const n=P.querySelector(`[data-ipsec="${IP.sec}"]`); if(n) n.focus({preventScroll:true}); return;}
    const c=t.closest('[data-ipchild]'); if(c){IP.child=+c.dataset.ipchild; IP.cg=S.gear[IP.child]; draw(); const b=P.querySelector('.ipback'); if(b) b.focus({preventScroll:true}); return;}
    if(t.closest('[data-ipback]')){const k=IP.child; IP.child=null; IP.cg=null; draw(); const n=P.querySelector(`[data-ipchild="${k}"]`)||P.querySelector('[data-ipsec][aria-selected="true"]'); if(n) n.focus({preventScroll:true});}
    return;}
  close();},true);
// a control inside the panel keeps focus after the redraw its change causes. Found again by its data attributes (the page's own
// refocus helpers look in the whole page). Capture phase, because the page's change handler redraws the panel before a
// bubbling listener would run, and the changed control is gone by then.
const sig=el=>{const a=[...el.attributes].filter(x=>/^data-/.test(x.name)&&!/^data-(st|ipsec)$/.test(x.name)).map(x=>`[${x.name}="${CSS.escape(x.value)}"]`).join(''); return a?el.tagName.toLowerCase()+a:(el.id?'#'+CSS.escape(el.id):null);};
// Ticks and menus: focus goes back to the changed control (the page's handlers redraw at once, so it is found by its attributes).
// Typed boxes: their change fires as they are left, before Tab moves focus on, so the panel waits for the move, notes where focus
// went, then redraws if needed and puts it there; focus never jumps back to the box just left.
// A stat box (data-vs) saves as it's typed without redrawing; leaving it redraws, so Rigging's table shows the new number.
const typed=el=>el.tagName==='TEXTAREA'||(el.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|range|color|file)$/.test(el.type));
const refocus=sel=>{const p=$i('b2item'), n=sel&&p&&p.querySelector(sel); if(n&&document.activeElement!==n) n.focus({preventScroll:true});};
document.addEventListener('change',e=>{const t=e.target, P=$i('b2item'); if(!P||!t||!P.contains(t)) return;
  if(typed(t)){const redraw=!!(t.dataset&&t.dataset.vs!==undefined);
    setTimeout(()=>{const a=document.activeElement, p=$i('b2item'), sel=a&&a!==document.body&&p&&p.contains(a)?sig(a):null; if(redraw) render(); refocus(sel);},0); return;}
  const sel=sig(t); if(sel) setTimeout(()=>refocus(sel),0);},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&IP.open){e.preventDefault(); close();}});
// redraw: the wrapped render (window.__sr2.render is the page's own, from before the modules wrapped it); checks use it
window.SR2IP={open:(gi,sec)=>open(gi==null?deckGi():gi,sec||'built'),close,state:IP,deckGi,kindOf,redraw:()=>render(),gloss:glossApply};
// a saved runner is drawn once before this module wraps render (page load): draw again now, so the deck row is added and Rigging
// switches to its summary table (it checks for window.SR2IP)
try{render();}catch(err){console.error(err);}
})();
