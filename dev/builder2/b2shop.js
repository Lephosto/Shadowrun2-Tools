// ---------- Gear shop prototype (walkthrough item 17, options A and B) ----------
// Only the preview builds include this module (SHOP=A or SHOP=B for build.py). The shop browses every item in the books in
// play and shows its numbers, effect line and page (no description text). It adds through the Builder's own Add, so ratings,
// memory checks and payments work as they do today; decks, drones and vehicles open their panel on Build once added.
// A: the shop docks on the right beside the page. B: the shop opens wide over the page.
(function(){
if(!window.SR2B2) return;
const MODE='/*SHOPMODE*/';
const $=id=>document.getElementById(id);
const H=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SECT=[['weap','Weapons',['guns','melee','ranged','boom']],['ammo','Ammo and gun add-ons',['ammo']],['armor','Armor and clothing',['armor']],
  ['ware','Body augments',['head','body','bio']],['matrix','Decks and programs',['deck','prog','prog2']],['rig','Drones and vehicles',['veh','r2veh','vweap','rc']],['magic','Magic',['magic']],
  ['every','Everyday',['elec','surv','med','chem','tools','soft','other']]];
const ROLES=[['general','General'],['decker','Decker'],['rigger','Rigger'],['magician','Magician'],['adept','Adept'],['sam','Street samurai']];
const RL=Object.fromEntries(ROLES);
// ---------- spells and adept powers in the same shop (the player, 2026-11-29: "We don't have to reinvent the wheel but we have to learn how to use it better") ----------
// Spells come from SPELLDB, powers from allPowers(); keys 'spell:<name>' and 'power:<label>'; adding goes through the page's own Add.
const canCast=()=>{const sp=$('spellPick'); return !!sp&&!sp.hidden;};
const isAdept=()=>S.magic==='adept';
function sects(){const m=SH.to==='market'; return SECT.concat(!m&&canCast()?[['spells','Spells',['spell']]]:[]).concat(!m&&isAdept()?[['powers','Adept powers',['power']]]:[]);}
// the shop for the Marketplace (the player, 2026-12-03: the established sheet and the Marketplace look and work like the build):
// the same sections, filters and write-ups, with Put it on the shopping list instead of Add, and each item's Availability and Street Index
const mkMode=()=>SH.to==='market'&&!!window.SR2MK;
const mkCbNote=()=>`<div class="shp-buy"><span class="note">Cyberlimbs and their parts go into the cyber body: on the Build tab, Gear › Body Augment Shop, paid at list price.</span></div>`;
// a skillsoft chip names its skill before it is bought (core p. 248). The old gear form had the menus; the Shop hides that form, so it draws its own.
const softIs=it=>!!(it&&it.soft&&it.soft!=='DataSoft'&&typeof softPickHTML==='function');
function softHTML(k,it){if(!softIs(it)) return ''; SH.soft=SH.soft||{}; return `<div class="sfps shp-soft" role="group" aria-label="What is on the chip">${softPickHTML(it.n,SH.soft[k]||{sk:'',cc:'',cs:''},'shop',{langs:(S.langs||[]).map(L=>L.name).filter(Boolean)})}</div>`;}
function softMissing(k,it){if(!softIs(it)) return ''; const st=softSpec(it.n), v=(SH.soft||{})[k]||{}; if(v.sk&&(st.k==='gen'||v.cc)&&(st.k!=='spec'||v.cs)) return '';
  return (st.t==='LinguaSoft'?'Name the language on the chip first':'Pick the skill on the chip first'+(st.k==='conc'?', down to the concentration':st.k==='spec'?', down to the specialization':''))+' (core p. 248).';}
function softStop(k,it){const m=softMissing(k,it); if(!m) return false; SH.msg=m; draw(); const f=document.querySelector('#b2shop .shp-soft select,#b2shop .shp-soft input'); if(f) f.focus({preventScroll:true}); return true;}
function mkBuyHTML(k,it,r,c,e,lo,hi){if(cbPlanned(k)) return mkCbNote();
  return `<div class="shp-buy">`+(it.r?`<label for="shopRate">${H(it.r[2]||'Rating')}<select id="shopRate">${Array.from({length:hi-lo+1},(_,i)=>lo+i).map(v=>`<option${v===r?' selected':''}>${v}</option>`).join('')}</select></label>`:'')+
    gradeHTML(it)+cultHTML(it)+softHTML(k,it)+(k==='ammo:Spare Clip'&&typeof forOptsHTML==='function'?`<label for="shopFor">For<select id="shopFor" data-shopfor="${H(k)}">${forOptsHTML(k,shopForDef(k)).replace('>Not set<','>Pick a gun…<')}</select></label>`:'')+`<span class="shp-pr">List ${fmtY(c)}${e?` · Essence ${e}`:''} <span class="pg">${H(it.pg||'')}</span></span>`+
    `<span class="note shp-mk">${H(SR2MK.avLine(k,r))}</span>`+
    `<button type="button" class="primary" data-shopmk="${H(k)}">Put it on the shopping list</button>`+(SH.msg?`<span class="note" role="status">${H(SH.msg)}</span>`:'')+`</div>`;}
function mkPut(k){const it=GEARDB[k]; if(!it||!window.SR2MK) return; const rs=$('shopRate'), x={key:k,qty:1};
  if(k==='ammo:Spare Clip'&&!shopForDef(k)){SH.msg='Pick the gun this clip is for first (For): a clip only fits its own model (core p. 241). You can change it later on the Gear row.'; draw(); const f=$('shopFor'); if(f) f.focus({preventScroll:true}); return;}
  if(softStop(k,it)) return; if(softIs(it)){const v=SH.soft[k]; x.sk=v.sk; x.cc=v.cc||''; x.cs=v.cs||''; if(v.oth) x.oth=true;}
  if(k==='ammo:Spare Clip') x.forKey=shopForDef(k);
  if(it.r) x.r=rs?+rs.value:it.r[0]; if(gradeOK(it)&&SH.grade&&SH.grade!=='std') x.grade=SH.grade; if(cultOK(it)&&SH.cult) x.cultured=true;
  const n=SR2MK.addItems([x],'from the shop'); const L=SR2MK.mk().cart.length;
  if(n&&softIs(it)) delete SH.soft[k];
  SH.msg=n?`${it.n} is on the Marketplace list (${L} line${L===1?'':'s'}).${mkMode()?' Close the shop to roll for it.':' Roll for it on the Marketplace tab.'}`:'Not added.';
  if(typeof save==='function') save(); draw();}
const MDB={};
const durN=d=>d==='I'?'Instant':d==='P'?'Permanent':'Sustained';
function magList(c){
  if(c==='spell') return Object.entries(SPELLDB).filter(([n,sp])=>!sp.src||sp.src==='core'||bookOn(sp.src)).map(([n,sp])=>{const d=DESC['spell:'+n];
    const it={n,cat:'spell',sc:sp.cat,ty:sp.ty,dur:sp.dur,m:sp.m,lv:sp.lv,src:sp.src||'core',pg:sp.pg||(d&&d[1]?(/^p\./.test(d[1])?'core '+d[1]:d[1]):'core p. 151–158'),s:`${sp.cat} · ${sp.ty==='M'?'Mana':'Physical'} · ${durN(sp.dur)}`,kw:fxWords(n)}; MDB['spell:'+n]=it; return it;});
  if(c==='power') return Object.entries(allPowers()).filter(([pk,v])=>pk!=='custom'&&(!v.src||bookOn(v.src))).map(([pk,v])=>{const it={n:v.label,cat:'power',pk,src:v.src||'core',pg:/^p\./.test(v.pg||'')?'core '+v.pg:(v.pg||''),s:v.desc||powerDesc(pk)}; MDB['power:'+v.label]=it; return it;});
  return CAT[c]||[];}
const IT=k=>GEARDB[k]||MDB[k];
const isMag=k=>/^(spell|power):/.test(k);
function powerFrom(it){try{const r=powerCost({type:it.pk,level:1,n:1,skill:''}); return r&&r.cost?+r.cost:(XPOWERS[it.pk]&&XPOWERS[it.pk].per)||0;}catch(e){return 0;}}
function budgetPill(){const b=$('powerBudget'), x=b&&b.querySelector('.pill'); return x?x.textContent.trim():'';}
const kind=g=>window.SR2IP&&SR2IP.kindOf?SR2IP.kindOf(g):'';
const nm=g=>g.name||(GEARDB[g.key]||{}).n||g.key;
const find=f=>(S.gear||[]).find(f);
const key=re=>g=>re.test(g.key||'');
const herm=()=>typeof tradOf==='function'&&tradOf()==='hermetic';
// [role, label, the owned line that covers it, shop section, search words]. Suggestions only, in our own words; core p. 46 reminds
// players of the incidentals: ammunition, armor, decks and programs, conjuring materials and magical libraries.
const SUGG=[
  ['general','Armor',()=>find(g=>ASTAT[g.key]),'armor',''],
  ['general','A weapon',()=>find(g=>WSTAT[g.key]||MSTAT[g.key]),'weap',''],
  ['general','Ammo and spare clips',()=>find(key(/^ammo:(.*Ammo|.*Rounds|Spare Clip)/)),'ammo','','ammo'],
  ['general','Medkit',()=>find(key(/^med:Medkit/)),'every','Medkit'],
  ['decker','Cyberdeck',()=>find(g=>DSTAT[g.key]),'matrix',''],
  ['decker','Datajack',()=>find(key(/^head:Datajack/)),'ware','Datajack'],
  ['decker','Programs',()=>find(key(/^prog:/)),'matrix',''],
  ['rigger','Vehicle control rig',()=>find(key(/^body:Vehicle Control Rig/)),'ware','Vehicle Control Rig'],
  ['rigger','Remote control deck',()=>find(key(/Remote Control Deck/)),'matrix','Remote Control'],
  ['rigger','A drone or vehicle',()=>find(g=>kind(g)==='veh'),'rig',''],
  ['magician','A focus',()=>find(key(/^magic:.*Focus/)),'magic','Focus'],
  ['magician',()=>herm()?'Hermetic library':'Medicine lodge materials',()=>find(key(herm()?/Hermetic Library/:/Medicine Lodge/)),'magic',()=>herm()?'Hermetic Library':'Medicine Lodge'],
  ['magician',()=>herm()?'Elemental conjuring materials':'',()=>find(key(/Elemental Conjuring/)),'magic','Elemental Conjuring'],
  ['adept','A weapon focus',()=>find(key(/^magic:Weapon Focus/)),'magic','Weapon Focus'],
  ['sam','Smartlink',()=>find(key(/Smartlink/)),'ware','Smartlink'],
  ['sam','Wired reflexes',()=>find(key(/Wired Reflexes/)),'ware','Wired Reflexes']];
const val=v=>typeof v==='function'?v():v;
function autoRoles(){const R=['general'], sk=n=>(S.skills||[]).some(x=>(x.name===n||(SKILLDB[x.name]||{}).cat===n)&&+x.rating>0);
  if(sk('Computer')||find(g=>DSTAT[g.key])) R.push('decker');
  if(find(key(/^body:Vehicle Control Rig/))||sk('Vehicle')||find(g=>kind(g)==='veh')) R.push('rigger');
  if(isMagician()) R.push('magician'); if(S.magic==='adept') R.push('adept');
  if(find(key(/Smartlink|Wired Reflexes/))||/samurai|merc|soldier|bodyguard/i.test(S.concept||'')) R.push('sam');
  return R;}
const roles=()=>Array.isArray(S.shopRoles)?S.shopRoles:autoRoles();
const creating=()=>!S.established;
const fmtY=n=>n==null||isNaN(n)?'':fmt(Math.round(n))+'¥';
function priceAt(it,r){const c=typeof it.c==='function'?it.c(r):it.c, f=typeof muscleCutF==='function'?muscleCutF(it):1; return f<1&&r?r*Math.ceil(c/r*f-1e-9):c;}
function essAt(it,r){const e=typeof it.e==='function'?it.e(r):it.e, f=typeof muscleCutF==='function'?muscleCutF(it):1; return f<1&&r&&e>0?r*Math.ceil(e/r*f*100-1e-9)/100:e;}
function statLine(k,it){const w=WSTAT[k],m=MSTAT[k],a=ASTAT[k],d=DSTAT[k],v=VSTAT[k],P=[];
  if(w){P.push(w[4],w[3],w[2],w[1]!=null?'Conceal '+w[1]:''); const I=typeof GB!=='undefined'&&GB.integral?GB.integral({id:k}):[]; if(I.length) P.push('Built in: '+I.map(x=>String(x.n||'')).join(', '));}
  else if(m) P.push(m[2],'Reach '+m[1],m[0]!=null?'Conceal '+m[0]:'');
  else if(a) P.push(`Ballistic ${a[0]} · Impact ${a[1]}`);
  else if(d) P.push(it.mpcp?'MPCP '+it.mpcp:'',`${fmt(d[1])} Mp active`,`${fmt(d[2])} Mp storage`);
  else if(GB.ACC[k]){const c=GB.ACC[k]; if(c.rc) P.push('Recoil compensation '+c.rc); if(c.nocon) P.push('Not concealable'); else if(c.conc) P.push('Concealability '+(c.conc>0?'+':'−')+Math.abs(c.conc));}
  else if(v) P.push(v[0]!=null?'Handling '+v[0]:'',v[1]&&!/^See/.test(v[1])?'Speed '+v[1]:'',v[2]!=null?'Body '+v[2]:'',v[3]!=null?'Armor '+v[3]:'');
  if(it.r) P.push(`${it.r[2]||'Rating'} ${it.r[0]}–${it.r[1]}`);
  const e=essAt(it,it.r?it.r[0]:undefined); if(e) P.push('Essence '+e+(it.r&&typeof it.e==='function'?' and up':''));
  const bi=biAt(it); if(bi) P.push('Body Index '+(+bi)+(it.r&&typeof it.bi==='function'?' and up':''));
  return P.filter(Boolean).join(' · ');}
// rated gear is capped at 6 while building (core p. 46); a deck's MPCP above 6 is only a GM check, as the Builder's Checklist has it
// (the book doesn't name decks; rulings register G-12)
function over6(it){return creating()&&!!(it.r&&it.r[0]>6);}
function mpcpCheck(it){return creating()&&(it.mpcp||0)>6;}
// ---------- the suggested gear row and the shop button, at the top of the Gear card ----------
function drawTop(){const t=$('shopTop'); if(!t) return; const R=roles();
  const cards=SUGG.filter(s=>R.includes(s[0])&&val(s[1])).map(s=>{const g=s[2](), lab=val(s[1]);
    return `<div class="sgc${g?' ok':''}"><span class="sgt sgt-${s[0]}">${RL[s[0]]}</span><b>${H(lab)}</b>${g?`<span class="sgok">✓ ${H(nm(g))}</span>`:`<button type="button" class="linkish" data-shopgo="${s[3]}" data-shopq="${H(val(s[4])||'')}" data-shopkf="${H(s[5]||'')}" data-shopsugg="${H(lab)}">Shop</button>`}</div>`;}).join('');
  // lifestyle (2026-11-30): picked on the Gear step under Resources; the card says what's picked or sends you there
  const life=!S.lifestyleOff&&R.includes('general')?(()=>{const L=typeof lifeOf==='function'?lifeOf():null, m=L&&typeof lifeMonths==='function'?lifeMonths():1;
    return `<div class="sgc${L?' ok':' warn'}"><span class="sgt sgt-general">General</span><b>Lifestyle</b>${L?`<span class="sgok">✓ ${H(L[1])}${L[2]?` · ${m} month${m>1?'s':''} paid`:''}</span>`:`<span class="sgwarn">Not picked yet (p. 46)</span>`}<button type="button" class="linkish" data-lifego>${L?'Change':'Pick one'}</button></div>`;})():'';
  t.innerHTML=(creating()?`<p class="shopnote">While you're building, you pay list price and nothing needs an availability roll, so anything hard to find is easiest to get now. Once play starts, availability and street prices apply. Ratings 6 at most. <span class="pg">p. 44, 46</span></p>`:'')+
    `<div class="shoph"><h3>Suggested gear</h3><span class="note">Suggestions, not rules; the tags say who each is for.</span><button type="button" class="primary" id="shopOpen" data-shopgo="">Shop</button></div>`+
    `<div class="shoproles" role="group" aria-label="Suggest gear for">${ROLES.map(([k,l])=>`<label class="bk" for="shr_${k}"><input type="checkbox" id="shr_${k}" data-shoprole="${k}"${R.includes(k)?' checked':''}> ${l}</label>`).join('')}</div>`+
    `<div class="shopsugg">${cards}${life}</div>`;}
// ---------- the shop ----------
const SH={open:false,sect:'weap',area:'head',awf:{cyber:true,bio:true},prevSect:'weap',q:'',sel:null,rate:null,grade:'std',cult:false,msg:'',work:null,lastView:'',vwho:'all',vwhere:'all',kf:{},ff:{},fopen:false,force:3};
// B builds out on the same page (the player, 2026-11-26): the item's panel moves into the shop while you work on it, and goes
// back to the page when you leave, so it still opens beside the page from Your gear and Game night.
const IPS=()=>window.SR2IP&&SR2IP.state||{};
function panelHome(){const P=$('b2item'); if(P&&P.parentElement!==document.body){document.body.appendChild(P);} if(P) P.classList.remove('ip-inline'); document.body.classList.remove('b2shopwork');}
function leaveWork(){if(SH.work==null) return; SH.work=null; window.CB_FOCUS=''; if(IPS().open) SR2IP.close(); panelHome();}
function workHTML(){const g=S.gear[SH.work]; return `<div class="shp-wh"><button type="button" class="ghost" data-shop="back">‹ Back to the list</button><span>Building out <b>${H(g?nm(g):'')}</b><span class="shp-whm">. Changes apply as you make them.</span></span><button type="button" class="primary" data-shop="done">Done</button></div><div id="shopWork"></div>`;}
// ---------- drones and vehicles: what kind each one is (the player, 2026-11-28: "hard to decide what is a drone or a vehicle or a plane") ----------
// Rigger 2 vehicles carry their type and a drone flag in VTYPE; the few core-list vehicles are set here from their pages;
// everything else in that section is rigging gear or parts.
var VKIND={car:['Car or truck','wheeled','ground'],bike:['Motorcycle','motorcycle','ground'],tracked:['Tracked vehicle','tracked','ground'],walker:['Walker','walker','ground'],
  hover:['Hovercraft','hovercraft','both'],boat:['Boat','boat','water'],plane:['Plane','winged','air'],rotor:['Helicopter or VTOL','rotor','air'],lta:['Airship','airship','air'],
  air:['Aircraft','aircraft','air'],fixed:['Fixed in place','fixed in place','fixed']};
// core p. 253: the patrol vehicle is tracked, a hunter is an armed surveillance (rotor) or spotter (winged) drone; FoF p. 66: the Titan is an aircraft;
// CSH p. 89: the Sentinel mounts on a ceiling, platform or pole
var VCORE={'veh:Patrol Vehicle Drone':['tracked',1],'veh:Hunter Drone':['air',1],'veh:C-60 Titan Medium Transport':['air',0],'veh:Ares Sentinel Drone':['fixed',1],
  'veh:Surveillance Drone':['rotor',1],'veh:Spotter Drone':['plane',1]};
function vkind(k,it){if(k.startsWith('vweap:')) return {weap:true,tag:/Missile|Rocket|AARM/.test(it.n)?'Missile or rocket':/Mine/.test(it.n)?'Mines':'Vehicle weapon'};
  if(k.startsWith('rc:')) return {gear:true,tag:/Autosoft/.test(it.n)?'Autosoft':/Drone mod|Modification/.test(it.n)?'Drone or vehicle mod':'Remote control gear'};
  if(!/^(r2veh|veh):/.test(k)) return null; let t=null;
  if(k.startsWith('r2veh:')&&typeof VTYPE!=='undefined'&&VTYPE[it.n]) t=VTYPE[it.n]; else if(VCORE[k]) t=VCORE[k];
  else {const st=it.s||''; t=/^Bike/.test(st)?['bike',0]:/^Car/.test(st)?['car',0]:/^(Motorboat|Sailboat)/.test(st)?['boat',0]:/^Winged plane/.test(st)?['plane',0]:/^Rotor craft/.test(st)?['rotor',0]:/Hovercraft/.test(it.n)?['hover',0]:null;}
  if(!t) return {gear:true,tag:/Weapons Pod/.test(it.n)?'Drone weapon pod':/Storage System/.test(it.n)?'Drone storage':/Control Gear/.test(it.n)?'Rigging gear':'Vehicle add-on'}; const V=VKIND[t[0]]||VKIND.air; return {drone:!!t[1],type:t[0],where:V[2],tag:t[1]?'Drone · '+V[1]:V[0]};}
function vpass(v,who,where){if(!v) return true; if(who==='gear') return !!v.gear; if(who==='weap') return !!v.weap; if(v.gear||v.weap) return who==='all'&&where==='all';
  if(who==='drone'&&!v.drone||who==='crew'&&v.drone) return false; return where==='all'||v.where===where||v.where==='both'&&(where==='ground'||where==='water');}
function vfHTML(all){if(SH.q||SH.sect!=='rig') return ''; const n=(who,where)=>all.filter(([k,it])=>vpass(vkind(k,it),who,where)).length;
  const chip=(a,v,l,c)=>`<button type="button" class="shp-vc" data-vf="${a}:${v}" aria-pressed="${SH['v'+a]===v}">${H(l)} <span>${c}</span></button>`;
  const TR=[['all','Anywhere'],['ground','On the ground'],['water','On water'],['air','In the air']], tr=!(SH.vwho==='gear'||SH.vwho==='weap');
  const extra={groups:tr?[['Travels',TR.slice(1).map(([v,l])=>chip('where',v,l,n(SH.vwho,v))).join('')]]:[],on:tr&&SH.vwhere&&SH.vwhere!=='all'?[['Travels: '+(TR.find(x=>x[0]===SH.vwhere)||['',''])[1],'vwhere']]:[]};
  return `<div class="shp-vf"><div role="group" aria-label="Show">${[['all','All'],['drone','Drones'],['crew','Vehicles with a crew'],['weap','Vehicle weapons'],['gear','Rigging gear and parts']].map(([v,l])=>chip('who',v,l,n(v,v==='gear'||v==='weap'?'all':SH.vwhere))).join('')}</div>`+
    fbarHTML(items(true),extra)+`</div>`;}
// ---------- what kind each item is, with a filter in every section (the player, 2026-11-28: "Can't tell the difference
// between Light and Heavy Pistols or Shotguns... Light and Heavy Armor") ----------
// Guns and bows go by the range class the Builder uses for their rules (WSTAT), melee by its skill (MSTAT), armor by its
// kind (ASTAT), add-ons by their mount (GB.ACC), programs by the book's program groups (PROG_GROUPS); the rest by name or list.
var GUNT={holdout:['hold','Hold-out pistol'],light:['lp','Light pistol'],heavy:['hp','Heavy pistol'],taser:['taser','Taser'],smg:['smg','SMG'],shotgun:['shot','Shotgun'],
  sport:['rifle','Sport rifle'],sniper:['rifle','Sniper rifle'],assault:['ar','Assault rifle'],lmg:['mg','Light machine gun'],mmg:['mg','Medium machine gun'],hmg:['mg','Heavy machine gun'],
  cannon:['heavy','Assault cannon'],gl:['heavy','Grenade launcher'],missile:['heavy','Missile launcher'],latgm:['heavy','Missile launcher'],ballista:['heavy','Missile launcher'],mortar:['heavy','Mortar'],
  bow:['bow','Bow'],lxbow:['bow','Light crossbow'],mxbow:['bow','Medium crossbow'],hxbow:['bow','Heavy crossbow'],knife:['throw','Throwing knife'],shuriken:['throw','Throwing star'],grenade:['gren','Grenade']};
var MELT={'Edged Weapons':'Blade','Clubs':'Club','Pole Arms/Staff':'Pole arm or staff','Whips/Flails':'Whip','Cyber-Implant Weaponry':'Worn or implanted'};
var ACCT={top:'Add-on · top mount',barrel:'Add-on · barrel',under:'Add-on · under the barrel','top,under':'Add-on · top or under the barrel',stock:'Add-on · stock',holster:'Holster',harness:'Gyro mount',internal:'Add-on · built in',other:'Add-on'};
// Adept powers sorted into five plain groups for the shop's chips (2026-11-29). The books don't group them; this is our own sorting aid.
const PWG={fight:['Combat Sense','Killing Hands','Blind Fighting','Counterstrike','Delay Damage','Distance Strike','Missile Parry','Missile Mastery','Nerve Strike','Quick Draw','Smashing Blow','Enhanced Coordination','Quick Strike','Mystic Armor'],
 body:['Improved Physical Attribute','Increased Reaction','Increased Reflexes','Pain Resistance','Attribute Boost','Body Control','Suspended State','Flexibility','Freefall','Rapid Healing','Rooting','Temperature Tolerance','Traceless Walk'],
 sense:['Astral Perception','Improved Physical Senses','Empathic Sense','Magic Sense','Sixth Sense'],
 vsmag:['Iron Will','Magic Resistance','Spell Shroud'], skill:['Improved Ability','Enhanced Centering']};
const PWKIND={}; Object.entries(PWG).forEach(([g,L])=>L.forEach(n=>PWKIND[n]=g));
// one-line rows for the core powers, general rather than worked out for one level (the page's power code words them per level)
const PWDESC={astral:'See into astral space. No spellcasting, no Magic Pool.',combatSense:'Extra Combat Pool dice per level, and pool dice on surprise Reaction tests.',improvedAbility:'Raises one skill; the cost depends on which skill.',improvedAttr:'Raises one physical attribute; each point costs more past half the racial maximum.',senses:'One sense improvement per pick.',incReaction:'+1 Reaction per level, with no extra Initiative dice.',incReflexes:'+1 Initiative die per level.',killing:'Unarmed attacks can do Physical damage instead of Stun.',pain:'Ignore wound modifiers for the first boxes of damage, one box per level.'};
function powerDesc(pk){return PWDESC[pk]||'';}
var KCHIPS={powers:[['fight','Fighting'],['body','Body and reflexes'],['sense','Senses'],['vsmag','Against magic'],['skill','Skills'],['pwo','Other']],spells:[['Combat','Combat'],['Detection','Detection'],['Health','Health'],['Illusion','Illusion'],['Manipulation','Manipulation']],
  weap:[['hold','Hold-out pistols'],['lp','Light pistols'],['hp','Heavy pistols'],['mp','Machine pistols'],['taser','Tasers'],['smg','SMGs'],['shot','Shotguns'],['rifle','Sport and sniper rifles'],
    ['ar','Assault rifles'],['mg','Machine guns'],['heavy','Launchers and heavy weapons'],['rocket','Rockets and missiles'],['net','Net guns'],['melee','Melee weapons'],['bow','Bows and crossbows'],['throw','Throwing weapons'],['gren','Grenades']],
  ammo:[['ammo','Ammunition'],['acc','Gun add-ons'],['launch','Launcher rounds and nets'],['gog','Goggles']],
  armor:[['armor','Light armor'],['heavy','Heavy and security armor'],['mil','Military armor'],['helmet','Helmets'],['shield','Shields'],['cloth','Clothing'],['opt','Options']],
  ware:[['head','Headware'],['body','Bodyware'],['limb','Cyberlimbs and parts'],['bio','Bioware']],
  matrix:[['deck','Cyberdecks'],['dpart','Deck parts and upgrades'],['prog','Programs']],
  magic:[['focus','Foci'],['fetish','Fetishes'],['mat','Materials'],['lib','Libraries and spell formulas']],
  every:[['elec','Electronics and comms'],['surv','Surveillance and security'],['med','Medical'],['chem','Gene-tech and chemicals'],['tools','Tools and survival'],['soft','Skillsofts'],['other','Other']]};
var EVT={elec:'Electronics',surv:'Surveillance or security',med:'Medical',chem:'Gene-tech or chemical',tools:'Tools or survival',soft:'Skillsoft',other:'Other'};
function progTag(c,n){if(/Persona/.test(n)) return 'Persona program'; const G=typeof PROG_GROUPS!=='undefined'&&PROG_GROUPS[c==='prog'?'core':'vr2'], base=n.replace(/\s*\(.*$/,'');
  const g=G&&G.find(([,L])=>L.some(x=>base===x||base.startsWith(x+' ')||base.startsWith(x+','))); if(!g) return 'Program';
  return /utilities$/.test(g[0])?g[0].replace(/utilities$/,'utility'):/price table/.test(g[0])?'Utility':g[0]+' utility';}
function ikind(k,it){const c=k.split(':')[0], n=it.n, st=String(it.s||'');
  if(c==='spell') return [it.sc,`${it.ty==='M'?'Mana':'Physical'} · ${durN(it.dur)}`];
  if(c==='power'){const pc=powerFrom(it); return [PWKIND[it.n]||'pwo',pc?(XPOWERS[it.pk]&&XPOWERS[it.pk].per?`${pc} per level`:`from ${pc}`)+' Power Points':'Power Points vary'];}
  if(c==='guns'||c==='ranged'||c==='boom'){
    if(c==='boom'){const w=typeof WSTAT!=='undefined'&&WSTAT[k]; return ['gren',w&&w[0]==='gl'?'Launcher grenade':/Smoke/.test(n)?'Smoke grenade':/Flash-Pak/.test(n)?'Flash device':'Grenade'];}
    if(/^Machine pistol/.test(st)) return ['mp','Machine pistol'];
    // the books class these two as shotguns (SSC p. 62, core p. 94; CSH p. 68), though they fire darts and a chemical spray
    if(/Narcoject Rifle/.test(n)) return ['shot','Shotgun class · darts']; if(/Cascade Rifle/.test(n)) return ['shot','Shotgun class · spray'];
    const w=typeof WSTAT!=='undefined'&&WSTAT[k]; if(w&&GUNT[w[0]]) return GUNT[w[0]];
    if(/Net ?gun/i.test(n)) return ['net','Net gun']; if(/^Rocket/.test(n)) return ['rocket','Rocket']; if(/Missile/.test(n)) return ['rocket','Missile'];
    if(/Steyr AUG-CSL/.test(n)) return ['ar','Modular rifle (SMG to LMG)']; if(/^(Arrows|Bolts|Ranger-X)/.test(n)) return ['bow',/Bolts/.test(n)?'Crossbow bolts':'Arrows'];
    return null;}
  if(c==='melee'){const m=typeof MSTAT!=='undefined'&&MSTAT[k]; return ['melee',m&&MELT[m[3]]||'Melee weapon'];}
  if(c==='ammo'){const a=typeof GB!=='undefined'&&GB.ACC&&GB.ACC[k]; if(a) return ['acc',ACCT[a.slot]||'Add-on'];
    if(/goggles/i.test(n)) return ['gog','Goggles'];
    if(/Rocket|Missile|Mortar|Net,/.test(n)) return ['launch',/Mortar/.test(n)?'Mortar round':/Net,/.test(n)?'Net':/Rocket/.test(n)?'Rocket':'Missile'];
    if(/Rounds|Ammo|Darts|clip|Clip/.test(n)) return ['ammo',/clip|Clip/.test(n)?'Spare clip':'Ammunition'];
    return ['acc',/Bow/.test(n)?'Add-on · bows':'Add-on'];}
  if(c==='armor'){const A=typeof ASTAT!=='undefined'&&ASTAT[k], kd=A?(A[2]||'body'):'';
    if(kd==='heavy') return ['heavy',/Security/.test(n)?'Security armor':'Heavy armor']; if(kd==='mil') return ['mil','Military armor'];
    if(kd==='helmet') return ['helmet','Helmet']; if(kd==='shield') return ['shield','Riot shield']; if(kd==='fg') return ['armor','Forearm guards'];
    if(A) return ['armor',typeof camoKind==='function'&&camoKind(k)?'Camouflage armor':/Form-Fitting/.test(n)?'Form-fitting armor':/Leather/.test(n)?'Leather':/Clothing/.test(n)?'Armored clothing':'Armor'];
    if(/^Helmet option/.test(n)) return ['opt','Helmet option']; if(/Clothing/.test(n)) return ['cloth','Clothing']; return ['opt','Armor option'];}
  // only parts the cyber body plan prices, and items whose name says they go in a cyberlimb; hand razors and the like also fit natural limbs
  if(c==='head'||c==='body'||c==='bio'){if(c==='body'&&(CBPLAN[k]||/Cyberarm|Cyberleg|Cyberlimb|Cyber Weapon Mount/.test(it.n))) return ['limb',CBPLAN[k]?'Cyberlimb part':'Fits a cyberlimb'];
    return [c,{head:'Headware',body:'Bodyware',bio:'Bioware'}[c]];}
  if(c==='deck') return typeof DSTAT!=='undefined'&&DSTAT[k]||/Custom cyberdeck/.test(n)?['deck','Cyberdeck']:/Remote Control Deck/.test(n)?['dpart','Remote control deck']:['dpart','Deck part or upgrade'];
  if(c==='prog'||c==='prog2') return ['prog',progTag(c,n)];
  if(c==='magic') return /Focus|Spell Lock/.test(n)?['focus',/Spell Lock/.test(n)?'Spell lock':'Focus']:/Fetish/.test(n)?['fetish',/^Expendable/.test(n)?'Fetish · used up':'Fetish · reusable']:/Library|Formula/.test(n)?['lib',/Library/.test(n)?'Hermetic library':'Spell formula']:['mat','Materials'];
  if(EVT[c]) return [c,EVT[c]];
  return null;}
function tagOf(k,it){const v=vkind(k,it); if(v) return v.tag?{tag:v.tag,dr:!!v.drone}:null; const i=ikind(k,it); return i?{tag:i[1]}:null;}
function secAll(sect){return ((sects().find(s=>s[0]===sect)||SECT[0])[2]).flatMap(c=>magList(c).filter(it=>!it.legacy&&itemVisible(it)).map(it=>[c+':'+it.n,it]));}
function kfHTML(){if(SH.q||SH.sect==='rig'||!KCHIPS[SH.sect]) return ''; const all=secAll(SH.sect), cur=SH.kf[SH.sect]||'all', cnt={};
  all.forEach(([k,it])=>{const i=ikind(k,it); if(i) cnt[i[0]]=(cnt[i[0]]||0)+1;});
  const chip=(v,l,c)=>`<button type="button" class="shp-vc" data-kf="${v}" aria-pressed="${cur===v}">${H(l)} <span>${c}</span></button>`;
  return `<div class="shp-vf"><div role="group" aria-label="Show">${chip('all','All',all.length)}${KCHIPS[SH.sect].filter(([v])=>cnt[v]).map(([v,l])=>chip(v,l,cnt[v])).join('')}</div>${fbarHTML(items(true))}</div>`;}
// ---------- spell facts on every row, and filters built from them (the player, 2026-11-29: "there isn't any information about
// them until you click on them. So if I want an AOE I have to go look at all the combat spells to find them. Or a ranged spell.") ----------
// The facts live in builder2/spellfx.json, checked against the page images. A filter group only appears when every spell in the
// list has its facts and the group would split the list, so a filter never hides a spell just because its facts aren't in yet.
const SFX=n=>(typeof SPELLFX!=='undefined'&&SPELLFX[n])||null;
const RNGN={LOS:'Line of sight',T:'Touch',L:'Limited',S:'Self only',X:'Extended range'}, KINDN={ctl:'Control',tk:'Telekinetic',tr:'Transformation'}, LVLN={L:'Light',M:'Moderate',S:'Serious',D:'Deadly'};
// what each kind of target counts as for the Hits filter: p people and creatures, o objects
const HITS={living:'p',any:'po',obj:'o',bldg:'o',veh:'o',dead:'o',barrier:'o',spirit:'',race:'p',germs:'o',attacker:'p'};
const HITN={living:'living targets',obj:'objects only',bldg:'buildings only',veh:'vehicles only',dead:'dead matter only',barrier:'magic barriers only',spirit:'spirits only',race:'one race or species',germs:'germs and traces',attacker:'turns an attack back'};
function fxDmg(x){return !x||!x.d?'':x.d==='A'?'Stun, as strong as the attack':`${LVLN[x.d]} ${x.st?'Stun':'Physical'}`;}
function fxLine(n){const x=SFX(n); return x?[KINDN[x.k],x.a?'Area':'One target',RNGN[x.r],fxDmg(x),HITN[x.t]].filter(Boolean).join(' · '):'';}
// extra words search matches, so "aoe", "ranged" or "knock out" find the right spells
function fxWords(n){const x=SFX(n); return x?fxLine(n).toLowerCase()+(x.a?' aoe area-effect':' single')+(x.r!=='T'&&x.r!=='S'?' ranged':'')+(x.r==='LOS'?' los':'')+(x.r==='S'?' self':'')+(x.k?' '+KINDN[x.k].toLowerCase():'')+(x.st?' knock out knockout':x.d?' wound':''):'';}
// Fact filters for every section (the player, 2026-11-29, after the spell filters: "Implement this across all other things in the shop
// and abilities and anywhere it could apply"). A group is [id, label, options, need]; an option is [value, label, test(k,it)]. A group
// with `need` only shows when every item in the list has that fact (spell facts still being gathered; reach on a list that isn't all
// melee). A group without it treats "doesn't have it" as a real answer: a knife has no burst mode. Every group also has to split the list.
// All facts come from the Builder's own tables (WSTAT, MSTAT, DSTAT, SPELLDB, builder2/spellfx.json), which carry their pages.
const DMGN={L:'Light',M:'Moderate',S:'Serious',D:'Deadly'};
const wDmg=k=>WSTAT[k]?WSTAT[k][4]:MSTAT[k]?MSTAT[k][2]:null;
const wLvl=k=>{const d=wDmg(k); if(d==null) return null; const m=String(d).replace(/\([^)]*\)/g,'').match(/\d*([LMSD])(?![a-z])/); return m?m[1]:null;};
const wStun=k=>/Stun/.test(String(wDmg(k)||''));
const wModes=k=>WSTAT[k]&&WSTAT[k][3]&&WSTAT[k][3]!=='—'?String(WSTAT[k][3]).split('/'):[];
const sfx=(f)=>(k,it)=>{const x=SFX(it.n); return !!x&&f(x);};
const hasFx=(k,it)=>it.cat==='spell'&&!!SFX(it.n);
const FGS={
 spells:[
  ['type','Type',[['m','Mana',(k,it)=>it.ty==='M'],['p','Physical',(k,it)=>it.ty!=='M']],(k,it)=>it.cat==='spell'],
  ['dur','Lasts',[['i','Instant',(k,it)=>it.dur==='I'],['s','Sustained',(k,it)=>it.dur==='S'],['pm','Permanent',(k,it)=>it.dur==='P']],(k,it)=>it.cat==='spell'],
  ['area','Area',[['a1','Area',sfx(x=>x.a===1)],['a0','One target',sfx(x=>x.a===0)]],hasFx],
  ['rng','Range',[['los','Line of sight',sfx(x=>x.r==='LOS')],['t','Touch',sfx(x=>x.r==='T')],['lim','Limited',sfx(x=>x.r==='L')],['ext','Extended',sfx(x=>x.r==='X')],['self','Self only',sfx(x=>x.r==='S')]],hasFx],
  ['kind','Kind',[['ctl','Control',sfx(x=>x.k==='ctl')],['tk','Telekinetic',sfx(x=>x.k==='tk')],['tr','Transformation',sfx(x=>x.k==='tr')]],(k,it)=>hasFx(k,it)&&!!SFX(it.n).k],
  ['dmg','Damage',[['wd','Wounds',sfx(x=>!!x.d&&!x.st)],['ko','Knocks out',sfx(x=>!!x.d&&!!x.st)]],hasFx],
  ['hit','Hits',[['pp','People',sfx(x=>(HITS[x.t]||'').includes('p'))],['ob','Objects',sfx(x=>(HITS[x.t]||'').includes('o'))]],(k,it)=>hasFx(k,it)&&!!SFX(it.n).t]],
 weap:[
  ['fire','Fires',[['ss','Single shot',k=>wModes(k).includes('SS')],['sa','Semi-auto',k=>wModes(k).includes('SA')],['bf','Burst',k=>wModes(k).includes('BF')],['fa','Full auto',k=>wModes(k).includes('FA')]]],
  ['lvl','Damage',[['l','Light',k=>wLvl(k)==='L'],['m','Moderate',k=>wLvl(k)==='M'],['s','Serious',k=>wLvl(k)==='S'],['d','Deadly',k=>wLvl(k)==='D']]],
  ['stn','Does',[['wd','Wounds',k=>!!wLvl(k)&&!wStun(k)],['ko','Knocks out',k=>wStun(k)]]],
  ['reach','Reach',[['r0','Reach 0',k=>MSTAT[k][1]===0],['r1','Reach 1',k=>MSTAT[k][1]===1],['r2','Reach 2',k=>MSTAT[k][1]===2]],k=>!!MSTAT[k]]],
 armor:[['bal','Ballistic',[['b0','Ballistic 0–2',k=>!!ASTAT[k]&&ASTAT[k][0]<=2],['b3','Ballistic 3–5',k=>!!ASTAT[k]&&ASTAT[k][0]>=3&&ASTAT[k][0]<=5],['b6','Ballistic 6 or more',k=>!!ASTAT[k]&&ASTAT[k][0]>=6]]],
  ['aopt','Options',[['gel','Takes gel packs',(k,it)=>typeof gelOK==='function'&&gelOK(it)&&bookOn('fof')],['camo','Can be camouflaged',k=>typeof camoKind==='function'&&!!camoKind(k)]]]],
 ware:[['ess','Essence',[['e1','Essence up to 0.5',(k,it)=>{const e=+essAt(it,it.r?it.r[0]:undefined); return e>0&&e<=0.5;}],['e2','Essence over 0.5 to 1',(k,it)=>{const e=+essAt(it,it.r?it.r[0]:undefined); return e>0.5&&e<=1;}],['e3','Essence over 1',(k,it)=>+essAt(it,it.r?it.r[0]:undefined)>1]]],
  ['bix','Body Index',[['i1','Body Index up to 0.25',(k,it)=>{const v=+biAt(it); return v>0&&v<=0.25;}],['i2','Body Index over 0.25',(k,it)=>+biAt(it)>0.25]]]],
 magic:[['bond','Bonding',[['b','Bonded with Force Points',k=>typeof BOND!=='undefined'&&!!BOND[k]],['nb','No bonding',k=>!(typeof BOND!=='undefined'&&BOND[k])]]]],
 ammo:[['fit','Fits on',[['barrel','Barrel'],['top','Top'],['under','Under the barrel'],['stock','Stock'],['holster','Holster'],['harness','Harness'],['internal','Built in'],['other','Other']].map(([v,l])=>[v,l,k=>!!(GB.ACC[k]&&(GB.ACC[k].slot||[]).includes(v))])],
  ['rc','Recoil',[['rc','Recoil compensation',k=>!!(GB.ACC[k]&&GB.ACC[k].rc>0)]]]],
 matrix:[['mpcp','MPCP',[['c6','MPCP 6 or less',(k,it)=>it.mpcp<=6],['o6','MPCP 7 or more',(k,it)=>it.mpcp>6]],(k,it)=>!!DSTAT[k]&&!!it.mpcp]]};
// Shared filters for every section (the player, 2026-11-29: "Add the filters to all the things"): price bands at the lowest rating,
// what fits the money left while building, and the book. They sit behind More filters when the section has filters of its own.
const biAt=it=>typeof it.bi==='function'?it.bi(it.r?it.r[0]:1):it.bi;
const prOf=(k,it)=>{const v=priceAt(it,it.r?it.r[0]:undefined); return typeof v==='number'&&isFinite(v)?v:null;};
const BOOKSHORT=[['core','Core'],['ssc','Street Samurai'],['fof','Fields of Fire'],['r2','Rigger 2'],['vr2','VR 2.0'],['st','Shadowtech'],['ct','Cybertechnology'],['csh','Corp. Security'],['gr','Grimoire'],['aw','Awakenings']];
// legality from the Gear Locker's rules (builder2/mklegal.js): the best level across an item's ratings, as the Locker's list filter uses
const LGN=['Legal','Permit','Restricted','Illegal'];
const lgOf=k=>{const m=typeof LEGALMAP!=='undefined'&&LEGALMAP[k]; return m?m:null;};
const lgLv=k=>{const m=lgOf(k); return m?m[0]:0;};
function lgTag(k){const m=lgOf(k); if(!m||!m[0]&&!m[1]) return ''; const lv=Math.max(m[0],m[1]), more=m[1]>m[0];
  return ` <span class="lgtag lg${m[0]}" title="${LGN[m[0]]}${m[1]!==m[0]?`; ${LGN[m[1]].toLowerCase()} at its lowest rating`:''} (Shadowtech p. 103–104${m[3]?', a judgment call':''})">${LGN[m[0]]}</span>`;}
const UNIV=[
 ['legal','Legality',[[0,'Legal'],[1,'Permit'],[2,'Restricted'],[3,'Illegal']].map(([v,l])=>['l'+v,l,k=>lgLv(k)===v]),(k,it)=>it.cat!=='spell'&&it.cat!=='power'],
 ['cost','Price',[['c1','Under 1,000¥',(k,it)=>prOf(k,it)<1000],['c2','1,000–9,999¥',(k,it)=>{const v=prOf(k,it); return v>=1000&&v<10000;}],['c3','10,000–99,999¥',(k,it)=>{const v=prOf(k,it); return v>=10000&&v<100000;}],['c4','100,000¥ or more',(k,it)=>prOf(k,it)>=100000]],(k,it)=>prOf(k,it)!=null,1],
 ['afford','Money',[['ok','Fits what you have left',(k,it)=>{const m=left(); return m!=null&&prOf(k,it)<=m;}]],(k,it)=>left()!=null&&prOf(k,it)!=null,1],
 ['book','Book',BOOKSHORT.map(([b,l])=>[b,l,(k,it)=>(it.src||'core')===b]),null,1]];
// the groups that apply to this list
function fgroups(L){if(SH.q||!L.length) return []; return (FGS[SH.sect]||[]).concat(UNIV).filter(g=>!g[3]||L.every(([k,it])=>g[3](k,it)));}
function fpass(k,it,G,skip){return G.every(([g,,opts])=>{if(g===skip||!SH.ff[g]) return true; const o=opts.find(o=>o[0]===SH.ff[g]); return !o||o[2](k,it);});}
// The filter line (the player, 2026-11-30: "keep the basic ones shown ... and then have a tuck-able drop down that shows the more
// specific options ... clicking anywhere else on the page should automatically tuck them and the selected ones should be shown on
// the filter line"). The kind chips stay on the line; every fact group, Legality, Price, Money and Book (and Travels on Drones and
// vehicles) sit in one Filters drop-down; what's picked shows on the line as a chip that takes it off again. Popover rules
// (handbook): it opens on a click and closes on a click anywhere outside it, Escape or its ×; on phones it's a bottom sheet.
function ffParts(L){const G=fgroups(L), groups=[], on=[];
  G.forEach(([g,gl,opts])=>{const base=L.filter(([k,it])=>fpass(k,it,G,g)), cs=opts.map(([v,l,f])=>[v,l,base.filter(([k,it])=>f(k,it)).length]);
    if(SH.ff[g]){const o=opts.find(o=>o[0]===SH.ff[g]); if(o) on.push([gl+': '+o[1],'ff:'+g]);}
    if(!SH.ff[g]&&!cs.some(c=>c[2]>0&&c[2]<base.length)) return;
    groups.push([gl,cs.filter(c=>c[2]>0||SH.ff[g]===c[0]).map(([v,l,c])=>`<button type="button" class="shp-vc" data-ff="${g}:${v}" aria-pressed="${SH.ff[g]===v}">${H(l)} <span>${c}</span></button>`).join('')]);});
  return {groups,on};}
function fbarHTML(L,extra){const P=ffParts(L); if(extra){P.groups=extra.groups.concat(P.groups); P.on=extra.on.concat(P.on);}
  if(!P.groups.length&&!P.on.length){SH.fopen=false; return '';}
  const n=P.on.length, open=!!SH.fopen&&P.groups.length>0;
  const btn=P.groups.length?`<button type="button" class="shp-vc shp-fbtn" data-ffopen aria-expanded="${open}" aria-controls="shpFpop">Filters${n?` <span>${n} on</span>`:''}<i aria-hidden="true">▾</i></button>`:'';
  const chips=P.on.map(([l,id])=>`<button type="button" class="shp-vc shp-fon" data-ffoff="${H(id)}" aria-label="Take off the filter ${H(l)}">${H(l)}<i aria-hidden="true">×</i></button>`).join('');
  const clr=n>1?`<button type="button" class="shp-vc shp-ffx" data-ff="clear">Clear all</button>`:'';
  const pop=P.groups.length?`<div class="shp-fscrim"${open?'':' hidden'} data-ffclose></div><div class="shp-fpop" id="shpFpop" role="group" aria-label="Filters"${open?'':' hidden'}>`+
    `<div class="shp-fph"><b>Filters</b><span class="note">${n?`${n} on`:'Pick any; the list updates as you go.'}</span><button type="button" class="x" data-ffclose aria-label="Close the filters">×</button></div>`+
    P.groups.map(([gl,c])=>`<div class="shp-fg" role="group" aria-label="${H(gl)}"><span class="shp-fgl">${H(gl)}</span><div class="shp-fgc">${c}</div></div>`).join('')+
    (n?`<div class="shp-fpf"><button type="button" class="shp-vc shp-ffx" data-ff="clear">Clear all</button></div>`:'')+`</div>`:'';
  return `<div class="shp-fbar">${btn}${chips}${clr}${pop}</div>`;}
// words search matches for gear facts ("full auto", "burst", "stun", "reach 2")
function gearKw(k,it){const P=[]; wModes(k).forEach(m=>P.push({SS:'single shot',SA:'semi-auto semi auto',BF:'burst',FA:'full auto full-auto'}[m]));
  {const v=lgLv(k); if(v) P.push(LGN[v].toLowerCase());}
  const L=wLvl(k); if(L) P.push(DMGN[L].toLowerCase()); if(wStun(k)) P.push('stun knock out knockout'); if(MSTAT[k]) P.push('reach '+MSTAT[k][1]); return P.join(' ');}
function items(noFacet){const q=SH.q.trim().toLowerCase(), cats=q?GCATS.map(c=>c[0]).concat(sects().filter(x=>x[0]==='spells'||x[0]==='powers').flatMap(x=>x[2])):(sects().find(s=>s[0]===SH.sect)||SECT[0])[2], out=[];
  const tk=q.split(/\s+/).filter(Boolean), also=[]; cats.forEach(c=>magList(c).filter(it=>!it.legacy&&itemVisible(it)).forEach(it=>{
    if(!q||it.n.toLowerCase().includes(q)) out.push([c+':'+it.n,it,c]); else if(typeof it.s==='string'&&it.s.toLowerCase().includes(q)) also.push([c+':'+it.n,it,c]);
    else {const kw=it.kw||gearKw(c+':'+it.n,it); if(kw&&tk.every(t=>(it.n+' '+(typeof it.s==='string'?it.s:'')+' '+kw).toLowerCase().includes(t))) also.push([c+':'+it.n,it,c]);}}));
  const L=out.concat(also); if(q) return L; if(SH.sect==='rig'){const R=L.filter(([k,it])=>vpass(vkind(k,it),SH.vwho,SH.vwhere)), G=noFacet?[]:fgroups(R); return G.length?R.filter(([k,it])=>fpass(k,it,G)):R;}
  const f=SH.kf[SH.sect], R=f&&f!=='all'?L.filter(([k,it])=>{const i=ikind(k,it); return i&&i[0]===f;}):L;
  const G=noFacet?[]:fgroups(R); return G.length?R.filter(([k,it])=>fpass(k,it,G)):R;}
function rigAll(){return secAll('rig');}
function known(k){const it=IT(k); if(!it) return null; if(it.cat==='spell') return (S.powers||[]).find(p=>p.name===it.n)||null; return (S.powers||[]).find(p=>p.type===it.pk)||null;}
function magRowHTML(k,it){const kn=known(k), t=tagOf(k,it), dr=it.cat==='spell'?'Drain '+drainText(SPELLDB[it.n]||{}):'';
  // a spell's row says what it does at a glance (area, range, damage, what it hits); the category leads when the list mixes them
  const fl=it.cat==='spell'?fxLine(it.n):'', mixed=!!SH.q||(SH.kf.spells||'all')==='all';
  const sub=it.cat!=='spell'?it.s:fl?(mixed?it.sc+' · ':'')+fl:it.sc;
  return `<button type="button" class="shp-i${SH.sel===k?' on':''}" data-shopsel="${H(k)}" aria-pressed="${SH.sel===k}"><span class="shp-n">${H(it.n)}${t?` <span class="vtag">${H(t.tag)}</span>`:''}${kn?` <span class="own">${it.cat==='spell'?'known, Force '+H(kn.cost):'taken'}</span>`:''}</span><span class="shp-s">${H(sub)}</span><span class="shp-p">${H(dr)}</span></button>`;}
function magDetailHTML(k){const it=IT(k); if(!it) return ''; const est=!!S.established, kn=known(k);
  if(it.cat==='spell'){const hi=est?12:6, f=Math.min(hi,Math.max(1,+SH.force||3));
    return `<div class="shp-d"><h3>${H(it.n)} <span class="pg">${H(it.pg)}</span></h3><p class="note">${H(it.s)}</p>`+
      `<div class="shp-buy"><label for="shopForce">Force<select id="shopForce">${Array.from({length:hi},(_,i)=>i+1).map(v=>`<option${v===f?' selected':''}>${v}</option>`).join('')}</select></label>`+
      `<span class="shp-pr">${est&&!S.entering?`Costs ${f} Karma`:`Uses ${f} Force ${f===1?'Point':'Points'}`}${budgetPill()?` · ${H(budgetPill())} spent`:''}</span>`+
      (kn?`<span class="note">You know it at Force ${H(kn.cost)}.</span>`:'')+
      `<button type="button" class="primary" data-shopspell="${H(k)}">${kn?'Learn it again at Force '+f:'Learn this spell'}</button>`+(SH.msg?`<span class="note" role="status">${H(SH.msg)}</span>`:'')+`</div>`+
      ((typeof itemDescHTML==='function'&&itemDescHTML(k,{force:f}))||'')+`</div>`;}
  const pc=powerFrom(it);
  return `<div class="shp-d"><h3>${H(it.n)} <span class="pg">${H(it.pg)}</span></h3>`+
    `<div class="shp-buy"><span class="shp-pr">${pc?(XPOWERS[it.pk]&&XPOWERS[it.pk].per?`${pc} Power Points per level`:`From ${pc} Power Points`):'Cost depends on what you pick'}${budgetPill()?` · ${H(budgetPill())} spent`:''}</span>`+
    `<button type="button" class="primary" data-shoppower="${H(k)}">${kn?'Take it again':'Take this power'}</button>`+(SH.msg?`<span class="note" role="status">${H(SH.msg)}</span>`:'')+`</div>`+
    ((typeof itemDescHTML==='function'&&itemDescHTML(k))||(it.s?`<p class="note">${H(it.s)}</p>`:''))+`</div>`;}
// learning goes through the page's own picker and Add, so Karma, logs and budgets work as they always have
function learnSpell(k){const it=IT(k), sp=SPELLDB[it.n]; if(!sp) return; const n0=(S.powers||[]).length, f=Math.max(1,+SH.force||3);
  // The page refills its spell list on 'input', not 'change', so a 'change' event left the list on Combat and every other category's
  // spell went in with no name (the player, 2026-11-30: "Others don't even add the name to your spell list, just an empty slot").
  // Fill the list directly and check the spell is really picked before pressing Add.
  if(!$('spCat').options.length&&typeof SPELLS!=='undefined') $('spCat').innerHTML=Object.keys(SPELLS).map(c=>`<option>${c}</option>`).join('');
  $('spCat').value=sp.cat; if(typeof fillSpells==='function') fillSpells(); $('spName').value=it.n;
  if($('spName').value!==it.n){SH.msg=`${it.n} isn't in the spell list. Is its book switched on in the Rules card?`; draw(); return;}
  $('spForce').value=String(f); SH.adding=true; try{$('spAdd').click();}finally{SH.adding=false;}
  const last=(S.powers||[])[(S.powers||[]).length-1];
  SH.msg=(S.powers||[]).length>n0&&last&&last.name===it.n?`Learned ${it.n} at Force ${f}.`:`${it.n} wasn't added: check the Spells and foci card.`; draw();}
function takePower(k){const it=IT(k); const n0=(S.powers||[]).length; SH.adding=true; try{$('addPower').click();}finally{SH.adding=false;} const p=S.powers[S.powers.length-1];
  if((S.powers||[]).length>n0&&p){p.type=it.pk; p.level=1; p.n=1; render(); SH.msg=`Took ${it.n}. Set its level and details on the Spells and powers card.`;} else SH.msg=`${it.n} wasn't added.`; draw();}
function owned(k){return (S.gear||[]).some(g=>g.key===k);}
// Resources left while building (null once established or before a Resources letter is picked)
const left=()=>{const c=S._calc||{}; return creating()&&c.resLeft!=null?c.resLeft:null;};
// a runner in play buying here at list price pays from nuyen on hand, and can't go past it (T-33); null when nothing is charged here
const hand=()=>!creating()&&!mkMode()&&typeof payOn==='function'&&payOn()?(+S.nuyenNow||0):null;
const handWarn=c=>{const h=hand(); return h!=null&&c>h?`<span class="sgwarn">That's ${fmtY(c-Math.max(0,h))} more than you have on hand (${fmtY(h)}). Put it on the Marketplace list, or for loot or a gift use Marketplace › Buy › Add without paying.</span>`:'';};
const handShort=c=>{const h=hand(); return h!=null&&c>h;};
// Cybertechnology limb parts are priced by the cyber body plan (pairs, averages, Essence), so with that book on they open it
var CBSTART={full:[['ra.full','Right arm: cyberarm'],['la.full','Left arm: cyberarm'],['rl.full','Right leg: cyberleg'],['ll.full','Left leg: cyberleg']],
  hand:[['ra.hand','Right arm: cyberhand'],['la.hand','Left arm: cyberhand'],['rl.hand','Right leg: cyberfoot'],['ll.hand','Left leg: cyberfoot']],
  fore:[['ra.fore','Right arm: cyber forearm'],['la.fore','Left arm: cyber forearm'],['rl.fore','Right leg: cyber lower leg'],['ll.fore','Left leg: cyber lower leg']],
  gyro:[['ra.gyro','Right arm: gyromount cyberarm'],['la.gyro','Left arm: gyromount cyberarm']],torso:[['torso','Cybertorso']],skull:[['skull','Cyberskull']]};
var CBPLAN={'body:Cyberarm or Cyberleg':'full','body:Cyberhand or Cyberfoot':'hand','body:Cyber Forearm or Lower Leg':'fore','body:Cyberarm Gyromount':'gyro',
  'body:Cyberlimb Strength Enhancement':'full','body:Cyberlimb Quickness Enhancement':'full','body:Cyberlimb Body Enhancement':'full','body:Magnetic Cyberlimb System':'full',
  'body:Cyber Body Plating, soft':'full','body:Cyber Body Plating, hard':'full','body:Cybertorso':'torso','body:Cyberskull':'skull'};
function cbPlanned(k){return !!(CBPLAN[k]&&typeof cbOn==='function'&&typeof CB!=='undefined'&&typeof CBKEY!=='undefined'&&booksOn().ct);}
function cbGi(){let gi=-1; (S.gear||[]).forEach((g,i)=>{if(typeof CBKEY!=='undefined'&&g.key===CBKEY) gi=i;}); return gi;}
function cbBuyHTML(k){const it=GEARDB[k], has=cbOn()&&cbGi()>=0;
  return `<div class="shp-buy"><span class="shp-pr">From ${fmtY(priceAt(it,it.r?it.r[0]:undefined))} <span class="pg">${H(it.pg||'')}</span></span>`+
    `<p class="note shp-cbn">${has?'This part is set inside your cyber body plan, which works out pairs, averages, Body bonuses and Essence together.':'Cyberlimb parts are planned together as a cyber body, which works out pairs, averages, Body bonuses and Essence for you. Pick where to start; you can change it and add more in the build-out.'}</p>`+
    (has?'':`<label for="shopCbStart">Start with<select id="shopCbStart">${CBSTART[CBPLAN[k]].map(([v,l])=>`<option value="${v}">${H(l)}</option>`).join('')}</select></label>`)+
    handWarn(priceAt(it,it.r?it.r[0]:undefined))+
    `<button type="button" class="primary" data-shopcb="${H(k)}"${!has&&handShort(priceAt(it,it.r?it.r[0]:undefined))?' disabled':''}>${has?'Open your cyber body':'Start a cyber body and build it out'}</button>`+
    `<button type="button" class="ghost" data-shopspare="${H(k)}"${handShort(priceAt(it,it.r?it.r[0]:undefined))?' disabled':''}>Buy a spare (not installed)</button>`+
    (SH.msg?`<span class="note" role="status">${H(SH.msg)}</span>`:'')+`</div>`;}
function cbStartPlan(){if(cbOn()&&cbGi()>=0) return; const v=($('shopCbStart')||{}).value||'ra.full', [w,part]=v.split('.');
  if(!cbOn()) S.cbody=CB.defPlan(); if(w==='torso'||w==='skull') S.cbody[w].on=true; else CBUI.apply(S.cbody,'limbs.'+w+'.part',part);}
// ---------- Body Augment Shop (the player, 2026-12-01: "Left column would be the areas (Left Arm, Left Leg, Right Arm and so on) with two
// filters, Bioware and Cyberware ... Then you have the center with all the parts you can buy. Once you select one, have it open to a screen
// like the add-ons screen for guns") ----------
// The books don't bar bioware and cyberware from the same limb; most bioware works through the whole body, and some of it works less well
// with cyberlimbs (CT p. 56–57). So bioware sits where Shadowtech puts it, mostly Whole body, and each part's page says how it mixes.
const AREAS=[['head','Head and neck'],['torso','Torso'],['la','Left arm'],['ra','Right arm'],['ll','Left leg'],['rl','Right leg'],['body','Whole body']];
const AREAN=Object.fromEntries(AREAS), ARMS=['la','ra'], LEGS=['ll','rl'], LIMBS=['la','ra','ll','rl'];
const isLimb=a=>LIMBS.includes(a), limbK=a=>ARMS.includes(a)?'arm':'leg';
// bioware Shadowtech places in one organ: [area, where, page]
var BIO_AT={'bio:Cerebral Booster':['head','brain','ST p. 23'],'bio:Mnemonic Enhancer':['head','brain','ST p. 25'],'bio:Trauma Damper':['head','brain','ST p. 29'],
 'bio:Suprathyroid Gland':['head','neck','ST p. 20'],'bio:Tracheal Filter':['head','windpipe','ST p. 33'],'bio:Toxin Exhaler':['head','neck','ST p. 32'],
 'bio:Synthacardium':['torso','heart','ST p. 16'],'bio:Adrenal Pump':['torso','abdomen','ST p. 19'],'bio:Toxin Extractor':['torso','liver','ST p. 21'],
 'bio:Pathogenic Defense':['torso','spleen','ST p. 22'],'bio:Nephritic Screen':['torso','kidneys','ST p. 30'],'bio:Extended Volume':['torso','lungs','ST p. 31']};
// limb add-ons that also fit a natural arm, hand or foot as ordinary implants (core p. 261; SSC p. 89; CT p. 29, 34, 36). The other limb
// add-ons are cyberlimb parts: cyberguns are made for cyberarms (SSC p. 86); the shock hand, taser, squirt, replacement hand and neural
// interface are cyberarm options (CT p. 33–36).
var NATOK=new Set(['body:Hand Razors','body:Retractable Hand Razors','body:Improved Hand Razor Blades','body:Spur','body:Retractable Spur','body:Cyberarm Hand Blade',
 'body:Cyberarm Hand Blade, retractable','body:Fingertip Compartment','body:Fingertip ExpertPicks','body:Fingertip Needle','body:Smartlink','body:Smartlink II','body:Foot Anchor']);
// gear lines that need a cyber part where they go: the jack only in a cyberleg (ST p. 43); the external mount on a cyberarm, the tracking
// mount and articulate arm on a cybertorso (CT p. 40)
var NEEDCY={'body:Hydraulic Jack':'leg','body:Cyber Weapon Mount, external':'arm','body:Cyber Weapon Mount, tracking':'torso','body:Articulate Arm':'torso'};
const needPg=k=>k==='body:Hydraulic Jack'?'ST p. 43':'CT p. 40';
const PLATE=k=>/^body:Cyber Body Plating/.test(k);
const cbAvail=()=>typeof CB!=='undefined'&&typeof cbOn==='function'&&typeof CBKEY!=='undefined'&&!!booksOn().ct;
const plan=()=>typeof cbOn==='function'&&cbOn()?S.cbody:null;
const limbOf=a=>{const P=plan(); return P&&P.limbs[a]?P.limbs[a]:CB.defLimb();};
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
function augWhere(k){const c=k.split(':')[0], A=typeof CB!=='undefined'&&CB.ACC[k];
  if(c==='bio') return [(BIO_AT[k]||['body'])[0]];
  if(c==='head') return A?['head','la','ra']:['head'];
  if(c!=='body') return [];
  if(k==='body:Cyberskull') return ['head']; if(k==='body:Cybertorso') return ['torso'];
  if(PLATE(k)) return ['head','torso'].concat(LIMBS);
  if(k==='body:Cyberarm Gyromount') return ARMS;
  if(NEEDCY[k]) return NEEDCY[k]==='leg'?LEGS:NEEDCY[k]==='arm'?ARMS:['torso'];
  if(CBPLAN[k]||k==='body:Cyber Limb'||k==='body:Simple Replacement Limb') return LIMBS;
  if(A) return A.at==='foot'?LEGS:ARMS;
  return ['body'];}
// where an owned line lives when it isn't placed in one limb
function augHome(k){const W=augWhere(k); if(W.length===1) return W[0]; if(W.includes('head')) return 'head'; return null;}
function augAll(){return ['head','body','bio'].flatMap(c=>magList(c).filter(it=>!it.legacy&&itemVisible(it)).map(it=>[c+':'+it.n,it])).filter(([k])=>!(typeof CBKEY!=='undefined'&&k===CBKEY));}
const augPass=k=>k.startsWith('bio:')?!!SH.awf.bio:!!SH.awf.cyber;
// the area a detail is about: the picked area, or with a search the one place the item goes (limb add-ons ask which limb)
function augCtx(k){if(!SH.q) return SH.area; const W=augWhere(k); return W.length>1&&W.every(isLimb)?null:augHome(k);}
function augItems(noFacet){const q=SH.q.trim().toLowerCase(); let L=augAll().filter(([k])=>augPass(k)&&!PLATE(k));
  if(q){const tk=q.split(/\s+/).filter(Boolean); return L.filter(([k,it])=>{const t=(it.n+' '+(typeof it.s==='string'?it.s:'')+' '+((BIO_AT[k]||[])[1]||'')).toLowerCase(); return tk.every(w=>t.includes(w));});}
  const a=SH.area; L=L.filter(([k])=>augWhere(k).includes(a));
  if(isLimb(a)&&cbAvail()) L=L.filter(([k])=>!CBPLAN[k]&&k!=='body:Cyber Limb');
  const G=noFacet?[]:fgroups(L); return G.length?L.filter(([k,it])=>fpass(k,it,G)):L;}
// what is in an area now: the cyber body plan's parts there, and owned lines placed there or that only go there
function augHere(a){const out=[], P=plan();
  if(P){if(isLimb(a)){const L=P.limbs[a]; if(CB.any(L)) out.push({n:cap1(CB.word(a,L))}); (L.acc||[]).forEach(id=>{const it=GEARDB[id]; if(it) out.push({n:it.n});});}
    if(a==='torso'&&P.torso.on) out.push({n:'Cybertorso'}); if(a==='head'&&P.skull.on) out.push({n:'Cyberskull'});}
  (S.gear||[]).forEach((g,gi)=>{const k=g.key||''; if(!/^(head|body|bio):/.test(k)||(typeof CBKEY!=='undefined'&&k===CBKEY)) return; const W=augWhere(k);
    if(g.loc&&W.includes(g.loc)){if(g.loc===a) out.push({n:nm(g),gi}); return;}
    if(W.length>1&&W.every(isLimb)){if(W.includes(a)) out.push({n:nm(g),gi,unplaced:true}); return;}
    if(augHome(k)===a) out.push({n:nm(g),gi});});
  return out;}
// ---------- limb parts as rows of their own: Cyberarm, Cyberhand and so on, priced by the cyber body plan ----------
const partWord=(a,p)=>((CBUI.PARTS[limbK(a)]||[]).find(x=>x[0]===p)||['',''])[1];
function partRow(a,p){const t=CB.defPlan(); CBUI.apply(t,'limbs.'+a+'.part',p); const lab=CB.SIDES.find(x=>x[0]===a)[1], r=CB.calc(t,cbChar(),CBENV), rows=r.rows.filter(x=>x.where===lab);
  return {cost:rows.reduce((s,x)=>s+x.cost,0),ess:Math.round(rows.reduce((s,x)=>s+x.ess,0)*1000)/1000,pg:[...new Set(rows.map(x=>x.pg))].join(', ')};}
// in our own words, from CT p. 30–33 and 49–51
var PART_NOTE={full:{arm:'A whole cyberarm. It starts at Strength 3 (8 for a troll) and can take Strength, Quickness and Body enhancements, plating and the add-ons listed for this arm. Two full cyberarms add 1 Body.',
   leg:'A whole cyberleg. It starts at Strength 3 (8 for a troll) and can take Strength, Quickness and Body enhancements, plating and the add-ons listed for this leg. Two full cyberlegs add 1 Body.'},
 gyro:{arm:'A full cyberarm built around a gyro-stabilised weapon mount: recoil compensation 3 for weapons up to light machine guns. Counts as a full cyberarm for everything else.'},
 fore:{arm:'Replaces the arm below the elbow. It adds grip strength only, and takes the forearm add-ons such as a cybergun.',leg:'Replaces the leg below the knee. It adds grip strength only.'},
 hand:{arm:'A cyberhand. Every cyberhand or cyberfoot you have gives your bare-handed blows +1 Power, up to +2 in all, and this hand takes the hand add-ons.',leg:'A cyberfoot. Every cyberhand or cyberfoot you have gives your bare-handed blows +1 Power, up to +2 in all; a foot anchor needs one.'},
 forehand:{arm:'A cyber forearm and hand together: the forearm and the hand add-ons both fit, and the hand gives bare-handed blows +1 Power (+2 at most in all).',leg:'A cyber lower leg and foot together; the foot gives bare-handed blows +1 Power (+2 at most in all).'},
 none:{arm:'Takes the cyber part out. Add-ons that only fit a cyberlimb come off.',leg:'Takes the cyber part out. Add-ons that only fit a cyberlimb come off.'}};
// ---------- does an add-on fit this limb as it is now? ----------
let AUGC={};
function accList(a){if(AUGC[a]) return AUGC[a]; const P=plan(); AUGC[a]=P?CB.accFor(P,cbChar(),CBENV,a):{yes:[],no:[]}; return AUGC[a];}
const NEEDW={hand:{arm:'a cyberhand',leg:'a cyberfoot'},fore:{arm:'a cyber forearm or a full cyberarm',leg:'a cyber lower leg'},full:{arm:'a full cyberarm',leg:'a full cyberleg'},arm:{arm:'a cyberarm part',leg:'a cyberleg part'},foot:{arm:'a cyberfoot',leg:'a cyberfoot'}};
function fixPart(cur,need){if(need==='hand'||need==='foot') return cur==='fore'?'forehand':cur==='full'||cur==='gyro'||cur==='forehand'?null:'hand';
  if(need==='fore') return cur==='hand'?'forehand':cur==='none'?'fore':null; return cur==='full'||cur==='gyro'?null:'full';}
function augFit(k,a){const kd=limbK(a), L=limbOf(a), cur=CBUI.partOf(L), cy=cbAvail()&&CB.any(L), A=CB.ACC[k];
  if(NEEDCY[k]){if(NEEDCY[k]===kd&&L.full) return {ok:1,how:'gear'}; const w=kd==='leg'?'a cyberleg':'a full cyberarm'; return {ok:0,short:'needs '+w,why:`Goes in ${w} (${needPg(k)})`,fix:cbAvail()?'full':null};}
  // a natural hand on a cyber forearm still takes the ordinary hand implants, and so on
  if(cy&&A&&NATOK.has(k)&&!(A.at==='hand'||A.at==='foot'?CB.hasHand(L):A.at==='fore'?CB.hasFore(L):true)) return {ok:1,how:'gear'};
  if(cy&&A){if((L.acc||[]).includes(k)) return {ok:1,how:'cb',in:1}; const R=accList(a), y=R.yes.find(x=>x.id===k), n=R.no.find(x=>x.id===k);
    if(y) return {ok:1,how:'cb',row:y.row,note:A.why||''};
    const fp=A.at?fixPart(cur,A.at):null; return {ok:0,short:n?n.why.replace(/ \(.*$/,''):'doesn\'t fit',why:n?cap1(n.why):'Doesn\'t fit this limb',fix:fp};}
  if(NATOK.has(k)||!A) return {ok:1,how:'gear'};
  const w=(NEEDW[A.at]||NEEDW.full)[kd]; return {ok:0,short:'needs '+w,why:`Goes in ${w}`,fix:cbAvail()?fixPart(cur,A.at):null};}
// ---------- how a part mixes with the rest of the body (CT p. 49, 56–57; ST p. 17, 43) ----------
function cyCount(){const P=plan(); let full=0,part=0,hands=0; if(P) LIMBS.forEach(s=>{const L=P.limbs[s]; if(L.full) full++; else {if(L.fore) part++; if(L.hand) hands++;}});
  const core=(S.gear||[]).filter(g=>g.key==='body:Cyber Limb').reduce((n,g)=>n+(+g.qty||1),0);
  return {full:full+core,part,hands,torso:!!(P&&P.torso.on),limbs:full+core+(P?LIMBS.filter(s=>{const L=P.limbs[s]; return !L.full&&(L.fore||L.hand);}).length:0)};}
function pumpEff(){const c=cyCount(); return Math.max(0,100-15*c.full-10*c.part-5*c.hands-(c.torso?20:0));}
const hasK=k=>(S.gear||[]).some(g=>g.key===k);
const hasRe=re=>(S.gear||[]).some(g=>re.test(g.key||''));
function augMix(k){const M=[], c=cyCount(), anyCy=c.full+c.part+c.hands>0||c.torso, isPart=/^aug\|/.test(k);
  const eff=typeof cyEff==='function'?cyEff():pumpEff(), cuts='15% off for each cyberlimb, 10% for each partial limb, 5% for each cyberhand or foot, 20% for a cybertorso';
  const pumpTxt=n=>`${n}: its bonuses when it triggers are cut to match how much of you is cyber (${cuts}), rounded down${anyCy?`; your cyber parts leave it at ${eff}%, and the Checklist shows the numbers`:''}. A reaction enhancer halves it, and it doesn't work with move-by-wire (CT p. 56).`;
  const supraTxt=n=>`${n}: cyber parts cut it the same way as an adrenal pump, which leaves its +1s at 0. With a whole cyberlimb or a cybertorso the sheet takes them off; with only hands, feet or partial limbs the book is unclear (its note says only major replacements make it useless), so the sheet keeps them. No move-by-wire (CT p. 56–57).`;
  const mine=re=>isPart&&hasRe(re);
  if(k==='bio:Adrenal Pump'||mine(/^bio:Adrenal Pump/)) M.push(pumpTxt(isPart?'Your adrenal pump':'With cyberware'));
  if(k==='bio:Suprathyroid Gland'||mine(/^bio:Suprathyroid/)) M.push(supraTxt(isPart?'Your suprathyroid gland':'With cyberware'));
  if(k==='bio:Enhanced Articulation'||mine(/^bio:Enhanced Articulation/)) M.push(`${isPart?'Your enhanced articulation':'It'} works through the whole body and can't be built into a cyberlimb. Its +1 Reaction is lost once more than two limbs are partly or wholly cyber, or Quickness-enhanced cyberlimbs raise your Reaction (CT p. 56).`);
  if(k==='bio:Damage Compensator'||mine(/^bio:Damage Compensator/)) M.push(`${isPart?'Your damage compensator':'It'} doesn't work in cyberlimbs or lower damage to them (CT p. 56).`);
  if(k==='bio:Synthacardium'||mine(/^bio:Synthacardium/)) M.push(`${isPart?'Your synthacardium\'s':'Its'} Athletics dice don't add to bonuses from cyberlimbs (CT p. 57).`);
  if(/^(bio:Muscle Augmentation|body:Muscle Replacement)$/.test(k)||mine(/^(bio:Muscle Augmentation|body:Muscle Replacement)/)) M.push(`Muscle work covers every muscle group. Each whole cyberlimb takes 20% off the price per point, and off the Essence for muscle replacement, rounded up; prices here already include it${c.full?` (${c.full} cyberlimb${c.full>1?'s':''}: ${Math.min(100,20*c.full)}% off)`:''}. Muscle augmentation's Body Index isn't cut: the book names Essence. Your limbs can end up at different Strengths (CT p. 50, 56–57).`);
  if(/^body:Bone Lacing/.test(k)||mine(/^body:Bone Lacing/)) M.push(`Bone lacing can't be done in a cyberlimb, and its armor doesn't cover cyberlimbs, only the rest of the body (CT p. 49).`);
  if(k==='bio:Orthoskin'&&(hasK('body:Dermal Plating')||hasRe(/^body:Dermal Sheath/))) M.push('Orthoskin doesn\'t mix with dermal armor you already have (ST p. 17).');
  if(k==='body:Move-by-Wire System'&&hasRe(/^bio:(Adrenal Pump|Suprathyroid)/)) M.push('Move-by-wire doesn\'t work with an adrenal pump or suprathyroid gland (CT p. 56–57).');
  if(/^body:Cyber Weapon Mount|^body:Articulate Arm/.test(k)) M.push(k==='body:Cyber Weapon Mount, external'?'The external mount fits a cyberarm (CT p. 40).':'This mount sits on a cybertorso, off the shoulder or the back (CT p. 40).');
  if(k==='body:Hydraulic Jack') M.push('Hydraulic jacks only go in a cyberleg (ST p. 43).');
  if(/^body:Fingertip (ExpertPicks|Needle)/.test(k)) M.push('Needs a fingertip compartment in the same hand (CT p. 29).');
  return M;}
function augMixHTML(k){const M=augMix(k); return M.length?`<ul class="shp-amix">${M.map(x=>`<li>${H(x)}</li>`).join('')}</ul>`:'';}
// ---------- the detail pane ----------
const aMsg=()=>SH.msg?`<span class="note" role="status">${H(SH.msg)}</span>`:'';
function augPartHTML(a,p){const kd=limbK(a), L=limbOf(a), cur=CBUI.partOf(L), al=AREAN[a].toLowerCase(), R=p==='none'?null:partRow(a,p), here=cur===p;
  const nacc=(L.acc||[]).length, lf=left();
  const act=here?(p==='none'?'':`<button type="button" class="primary" data-augwork="${a}">Build out the ${al}</button>`)
    :`${cur!=='none'&&nacc?`<span class="note">The ${al} has ${nacc} add-on${nacc>1?'s':''}; any that don't fit the new part come off, and the shop says which.</span>`:''}`+
     (R&&lf!=null&&R.cost>lf?`<span class="sgwarn">That's ${fmtY(R.cost-lf)} more than you have left (${fmtY(Math.max(0,lf))}).</span>`:'')+
     `<button type="button" class="primary" data-augpart="${a}|${p}">${p==='none'?`Make the ${al} natural again`:cur==='none'?`Make the ${al} a ${partWord(a,p).toLowerCase()} and build it out`:`Change it to a ${partWord(a,p).toLowerCase()} and build it out`}</button>`;
  return `<div class="shp-d"><div class="shp-dh"><b>${H(p==='none'?'Natural '+kd:partWord(a,p))}</b><span class="note">${H(AREAN[a])}</span>${here?'<span class="own">Installed</span>':''}</div>`+
    (R?`<span class="shp-st">${H(R.pg)}${R.ess?` · Essence ${R.ess}`:''}</span>`:'')+
    `<div class="shp-buy">${R?`<span class="shp-pr">${fmtY(R.cost)}${R.ess?` · Essence ${R.ess}`:''} <span class="pg">${H(R.pg)}</span></span>`:''}${act}${aMsg()}</div>`+
    `<p class="note">${H((PART_NOTE[p]||{})[kd]||'')}</p>`+(p==='none'?'':augMixHTML('aug|'+a+'|'+p))+`</div>`;}
// the buy block for an add-on bought into one limb: into the cyber body plan, or why it doesn't fit and what would make it fit
function augLimbHTML(k,a,f){const it=GEARDB[k], al=AREAN[a].toLowerCase(), lf=left();
  if(f.in) return `<div class="shp-buy"><span class="own">In your ${H(al)}</span><button type="button" class="ghost" data-augwork="${a}">Open the ${H(al)}'s build-out</button>${aMsg()}</div>`;
  if(f.ok){const c=f.row?f.row.cost:0; return `<div class="shp-buy"><span class="shp-pr">${fmtY(c)}${f.row&&f.row.ess?` · Essence ${f.row.ess}`:' · no Essence'} <span class="pg">${H(it.pg||'')}</span></span>`+
    (f.note?`<span class="note">${H(f.note)}</span>`:'')+(lf!=null&&c>lf?`<span class="sgwarn">That's ${fmtY(c-lf)} more than you have left (${fmtY(Math.max(0,lf))}).</span>`:'')+
    `<button type="button" class="primary" data-augacc="${a}|${H(k)}">Put it in the ${H(al)}</button>${aMsg()}</div>`;}
  const cur=CBUI.partOf(limbOf(a));
  return `<div class="shp-buy"><span class="sgwarn">${H(f.why)}. Your ${H(al)}: ${H(CB.word(a,limbOf(a)))}.</span>`+
    (f.fix?`<button type="button" class="primary" data-augpart="${a}|${f.fix}">${cur==='none'?'Make':'Change'} it to a ${H(partWord(a,f.fix).toLowerCase())} first</button>`:'')+aMsg()+`</div>`;}
// the cyberlimb items as rows of the shop's list, and the limb part each one is
var CBPART={'body:Cyberarm or Cyberleg':'full','body:Cyberhand or Cyberfoot':'hand','body:Cyber Forearm or Lower Leg':'fore','body:Cyberarm Gyromount':'gyro'};
// called from detailHTML in place of its usual buy block; '' keeps the usual one
function augBlock(k){if(SH.sect!=='ware'||isMag(k)||!GEARDB[k]) return ''; const W=augWhere(k), a=augCtx(k);
  if(!a&&W.length>1&&W.every(isLimb)){const both=W.some(x=>ARMS.includes(x))&&W.some(x=>LEGS.includes(x));
    return `<div class="shp-buy"><span class="note">This goes in ${both?'an arm or a leg':ARMS.includes(W[0])?'an arm':'a leg'}. Which one?</span>${W.map(x=>`<button type="button" class="ghost" data-auggo="${x}|${H(k)}">${AREAN[x]}</button>`).join('')}</div>`;}
  // a cyberlimb item reached from a search: its part is the limb's own row, and enhancements, plating and the magnetic system are set in
  // the limb's build-out (CT p. 31–32, 37)
  if(a&&isLimb(a)&&CBPLAN[k]&&cbAvail()){const pk=CBPART[k], L=limbOf(a), al=AREAN[a].toLowerCase(), kd=limbK(a);
    if(pk) return `<div class="shp-buy"><span class="note">Cyberlimb parts are set on the ${H(al)}'s own rows.</span><button type="button" class="primary" data-shopsel="aug|${a}|${pk}">${H(partWord(a,pk))} for the ${H(al)}</button></div>`;
    return L.full?`<div class="shp-buy"><span class="note">Set in the ${H(al)}'s build-out.</span><button type="button" class="primary" data-augwork="${a}">Build out the ${H(al)}</button>${aMsg()}</div>`
      :`<div class="shp-buy"><span class="sgwarn">Goes on a full cyber${kd}. Your ${H(al)}: ${H(CB.word(a,L))}.</span><button type="button" class="primary" data-augpart="${a}|full">Make it a cyber${kd} first</button>${aMsg()}</div>`;}
  if(a&&isLimb(a)){const f=augFit(k,a); if(f.how==='cb'||!f.ok) return augLimbHTML(k,a,f);}
  {const it=GEARDB[k], h=[['eye','head:Cybereyes','cybereyes'],['ear','head:Cyberears','cyberears']].find(([f])=>it[f]), gi=h?(S.gear||[]).findIndex(g=>g.key===h[1]):-1;
   if(gi>=0){const r=it.r?it.r[0]:undefined, e=essAt(it,r); return `<div class="shp-buy"><span class="shp-pr">${fmtY(priceAt(it,r))}${e?` · Essence ${e}`:''} <span class="pg">${H(it.pg||'')}</span></span>`+
     `<span class="note">You have ${h[2]}: add-ons like this go inside them, where some of their Essence is covered (core p. 247).</span><button type="button" class="primary" data-shopworkgi="${gi}">Open your ${h[2]} to add it</button>`+
     `<button type="button" class="ghost" data-shopadd="${H(k)}">Add it as a separate implant</button>${aMsg()}</div>`;}}
  if(NEEDCY[k]==='torso'&&!(plan()&&plan().torso.on)) return `<div class="shp-buy"><span class="sgwarn">Goes on a cybertorso (CT p. 40), and you don't have one yet.</span>${cbAvail()?`<button type="button" class="primary" data-augtorso>Add a cybertorso first</button>`:''}${aMsg()}</div>`;
  return '';}
function augNotes(k){return SH.sect==='ware'&&!isMag(k)?augMixHTML(k):'';}
// ---------- the list and the areas column ----------
var HEADG=[['Skull',k=>k==='body:Cyberskull'],['Eyes',(k,it)=>!!it.eye||/^head:(Cybereyes|Eye |Optical|Electronic Magnification|Retinal Clock|Image Link|BrightLight)/.test(k)],
  ['Ears',(k,it)=>!!it.ear||/^head:(Cyberears|Ear |.*Hearing|Select Sound)/.test(k)],['Mouth and teeth',k=>/^head:(Oral |Tooth )/.test(k)],
  ['Data and memory',k=>/jack|Memory|Data |Datasoft|Display Link|Softlink|Encephalon|SPU|Tactical Computer/.test(k)],
  ['Communications and rigging',k=>/Radio|Telephone|Commlink|Subvocal|Subdermal Speakers|Cybercomm|CRD|Snake-Eyes|CCSS/.test(k)],['Senses and other',()=>true]];
var BODYG=[['Reflexes and skills',k=>/Reflex|Reaction|Move-by-Wire|Vehicle Control Rig|VCR|Skill/.test(k)],['Muscle, skin and bone',k=>/Muscle|Dermal|Bone Lacing/.test(k)],['Other cyberware',()=>true]];
function augRowHTML(k,it,a,f){const ba=BIO_AT[k], tg=k.startsWith('bio:')?'Bioware'+(ba?' · '+ba[1]:''):'Cyberware';
  const W=augWhere(k), at=SH.q?(W.length>1&&W.every(isLimb)?(W.some(x=>ARMS.includes(x))&&W.some(x=>LEGS.includes(x))?'Arm or leg':ARMS.includes(W[0])?'Arm':'Leg'):AREAN[augHome(k)]||''):'';
  const cbr=f&&f.how==='cb'&&f.row, st=cbr?(f.row.ess?`In a cyberlimb: Essence ${f.row.ess}`:'In a cyberlimb: no Essence')+(it.pg?' · '+it.pg:''):statLine(k,it);
  return `<button type="button" class="shp-i${SH.sel===k?' on':''}${f&&!f.ok?' dim':''}" data-shopsel="${H(k)}" aria-pressed="${SH.sel===k}"><span class="shp-n">${H(it.n)} <span class="vtag">${H(tg)}</span>${at?` <span class="vtag">${H(at)}</span>`:''}`+
    `${f&&f.in?` <span class="own">in this ${limbK(a)}</span>`:owned(k)?' <span class="own">owned</span>':''}${f&&!f.ok?` <span class="gmchk">${H(f.short)}</span>`:''}${lgTag(k)}</span>`+
    `<span class="shp-s">${H(st)}</span><span class="shp-p">${fmtY(cbr?f.row.cost:priceAt(it,it.r?it.r[0]:undefined))}</span></button>`;}
function augPartRowHTML(a,p){const R=p==='none'?null:partRow(a,p), here=CBUI.partOf(limbOf(a))===p, k='aug|'+a+'|'+p;
  return `<button type="button" class="shp-i${SH.sel===k?' on':''}" data-shopsel="${H(k)}" aria-pressed="${SH.sel===k}"><span class="shp-n">${H(p==='none'?'Natural '+limbK(a)+' (take the cyber part out)':partWord(a,p))}${here?' <span class="own">installed</span>':''}</span>`+
    `<span class="shp-s">${H(R?`${R.pg}${R.ess?` · Essence ${R.ess}`:''}`:'Back to flesh and blood')}</span><span class="shp-p">${R?fmtY(R.cost):''}</span></button>`;}
const grpH=(t,n)=>`<h4 class="shp-ah">${H(t)}${n!=null?` <span>${n}</span>`:''}</h4>`;
function augHereHTML(a){const I=augHere(a); if(!I.length) return `<p class="note shp-ain">Nothing in your ${H(AREAN[a].toLowerCase())} yet.</p>`;
  const placed=I.filter(x=>!x.unplaced), un=I.filter(x=>x.unplaced);
  return `<div class="shp-ain">${placed.length?`<p class="note"><b>In your ${H(AREAN[a].toLowerCase())}:</b> ${placed.map(x=>H(x.n)).join(' · ')}</p>`:''}`+
    (un.length?`<p class="note">Not placed in a limb yet: ${un.map(x=>`${H(x.n)} <button type="button" class="linkish" data-augloc="${x.gi}|${a}">It's in this ${limbK(a)}</button>`).join(' · ')}</p>`:'')+`</div>`;}
function augListHTML(L){if(SH.q) return L.length?L.map(([k,it])=>augRowHTML(k,it,null,null)+(MODE==='A'&&SH.sel===k?detailHTML(k):'')).join(''):'<p class="note">No body augments in your books match.</p>';
  const a=SH.area, row=([k,it],f)=>augRowHTML(k,it,a,f)+(MODE==='A'&&SH.sel===k?detailHTML(k):'');
  let out=augHereHTML(a)+fbarHTML(augItems(true));
  if(isLimb(a)){const kd=limbK(a), cur=CBUI.partOf(limbOf(a));
    if(cbAvail()&&SH.awf.cyber){const P=(kd==='arm'?['full','gyro','fore','hand','forehand']:['full','fore','hand','forehand']).concat(cur==='none'?[]:['none']);
      out+=grpH(`This ${kd}`)+P.map(p=>augPartRowHTML(a,p)+(MODE==='A'&&SH.sel==='aug|'+a+'|'+p?augPartHTML(a,p):'')).join('');}
    else if(SH.awf.cyber&&!cbAvail()) out+=`<p class="note">Cyberlimbs you can build out come from Cybertechnology: turn it on under Rules. The core book's cyberlimb is in the list below.</p>`;
    const WHOLE=new Set(['body:Simple Replacement Limb','body:Cyber Limb']), wl=L.filter(([k])=>WHOLE.has(k)); L=L.filter(([k])=>!WHOLE.has(k));
    if(wl.length) out+=(cbAvail()&&SH.awf.cyber?'':grpH(`This ${kd}`))+wl.map(x=>row(x,{ok:1,how:'gear'})).join('');
    const F=L.map(x=>[x,augFit(x[0],a)]), yes=F.filter(([,f])=>f.ok), no=F.filter(([,f])=>!f.ok);
    if(yes.length) out+=grpH(`Fits your ${AREAN[a].toLowerCase()} now`,yes.length)+yes.map(([x,f])=>row(x,f)).join('');
    if(no.length) out+=grpH('Needs a cyber part first',no.length)+no.map(([x,f])=>row(x,f)).join('');
    if(SH.awf.bio) out+=`<p class="note shp-anote">Looking for bioware? Almost all of it works through the whole body rather than one limb, so it's under Whole body. Nothing in the books stops bioware and cyberware sharing a limb, but some bioware works less well with cyberlimbs (CT p. 56–57).</p>`;
    return out;}
  const G=a==='head'?HEADG:a==='body'?BODYG:[['Cyberware',()=>true]], cy=L.filter(([k])=>!k.startsWith('bio:')), bio=L.filter(([k])=>k.startsWith('bio:'));
  const seen=new Set(); G.forEach(([t,test])=>{const g=cy.filter(([k,it])=>!seen.has(k)&&test(k,it)); g.forEach(([k])=>seen.add(k)); if(g.length) out+=grpH(t,g.length)+g.map(x=>row(x,null)).join('');});
  if(bio.length) out+=grpH(a==='head'?'Bioware: brain and neck':a==='torso'?'Bioware: heart, lungs and organs':'Bioware',bio.length)+bio.map(x=>row(x,null)).join('');
  if(!L.length) out+='<p class="note">Nothing here with those filters.</p>';
  return out;}
function augNavHTML(){const sub=a=>{const P=plan(); if(isLimb(a)&&P&&CB.any(P.limbs[a])) return CB.word(a,P.limbs[a]); const I=augHere(a), n=I.filter(x=>!x.unplaced).length, u=I.length-n; return n?n+' in it':u?u+' to place':'';};
  return `<nav class="shp-nav shp-anav" aria-label="Body areas"><div class="shp-atop"><button type="button" class="ghost shp-aback" data-augback>‹ All gear</button>`+
    `<div class="shp-awf" role="group" aria-label="Show">${[['cyber','Cyberware'],['bio','Bioware']].map(([v,l])=>`<button type="button" class="shp-vc" data-augwf="${v}" aria-pressed="${!!SH.awf[v]}">${l}</button>`).join('')}</div></div>`+
    `<div class="shp-alist">${AREAS.map(([a,l])=>{const s=sub(a), on=!SH.q&&SH.area===a; return `<button type="button" class="shp-c${on?' on':''}" data-augarea="${a}" aria-pressed="${on}"><span>${H(l)}</span>${s?`<span class="shp-asub">${H(s)}</span>`:''}</button>`;}).join('')}</div></nav>`;}
// ---------- actions ----------
function augFocus(a){window.CB_FOCUS=a; requestAnimationFrame(()=>{const c=document.querySelector(`#shopWork .cbr-row[data-cbside="${a}"]`); if(c) c.scrollIntoView({block:'start'});});}
function augWork(a){const gi=cbGi(); if(gi<0) return; window.CB_FOCUS=a; work(gi); augFocus(a);}
function augSetPart(a,p){if(!cbOn()) S.cbody=CB.defPlan(); const al=AREAN[a].toLowerCase(), was=(S.cbody.limbs[a].acc||[]).slice();
  CBUI.apply(S.cbody,'limbs.'+a+'.part',p); render(); const now=cbOn()?(S.cbody.limbs[a].acc||[]):[], off=was.filter(id=>!now.includes(id)).map(id=>(GEARDB[id]||{}).n||id);
  const lf=left(), tail=(off.length?` These no longer fit, so they came off: ${off.join(', ')}.`:'')+(lf!=null&&lf<0?` You're now ${fmtY(-lf)} over your Resources.`:'');
  if(p==='none'){SH.msg=`Your ${al} is natural again.`+tail; SH.sel=null; draw(); return;}
  const gi=cbGi(); if(gi<0){SH.msg='The cyber body could not be started.'; draw(); return;}
  SH.msg=`Your ${al} is now a ${partWord(a,p).toLowerCase()}.`+tail; augWork(a);}
function augAddAcc(a,k){if(!cbOn()) return; const L=S.cbody.limbs[a], it=GEARDB[k]; if(!L||!it) return; L.acc.push(k); render();
  const ok=(S.cbody.limbs[a].acc||[]).includes(k), lf=left(); SH.msg=ok?`Put ${it.n} in your ${AREAN[a].toLowerCase()}.`+(lf!=null&&lf<0?` You're now ${fmtY(-lf)} over your Resources.`:''):`${it.n} doesn't fit there.`; draw();}
// buying choices the page offers on the gear row, offered before Add instead: cyberware grade (CT p. 44) and cultured bioware
function gradeOK(it){return typeof gradeable==='function'&&typeof CYBER_GRADES!=='undefined'&&gradeable(it)&&!!booksOn().ct&&it.bi==null;}
function cultOK(it){return it&&it.bi!=null&&!it.neural;}
function gradeHTML(it){if(!gradeOK(it)) return ''; const g=CYBER_GRADES[SH.grade]?SH.grade:'std';
  return `<label for="shopGrade">Grade<select id="shopGrade">${Object.entries(CYBER_GRADES).map(([k,[l,e,c]])=>`<option value="${k}"${g===k?' selected':''}>${H(l)}${k==='std'?'':` (Essence ×${e}, price ×${c})`}</option>`).join('')}</select></label>`;}
function cultHTML(it){return cultOK(it)?`<label class="shp-ck"><input type="checkbox" id="shopCult"${SH.cult?' checked':''}> Cultured: Body Index ×0.75, price ×4</label>`:'';}
// price and Essence after those choices, worked out as the gear row does
function chosen(it,c,e){const G=gradeOK(it)&&SH.grade&&SH.grade!=='std'&&CYBER_GRADES[SH.grade];
  if(G) return {c:c*G[2],e:e>0?Math.max(.05,Math.ceil(e*G[1]*100-1e-9)/100):e};
  if(cultOK(it)&&SH.cult) return {c:c*4,e};
  return {c,e};}
function detailHTML(k){if(isMag(k)) return magDetailHTML(k); const it=GEARDB[k]; if(!it) return ''; const lo=it.r?it.r[0]:undefined, hi=it.r?Math.min(it.r[1],creating()?6:it.r[1]):undefined;
  const r=it.r?Math.min(hi,Math.max(lo,+SH.rate||lo)):undefined, C0=chosen(it,priceAt(it,r),essAt(it,r)), c=C0.c, e=C0.e, bad=over6(it), g0={key:k,cat:k.split(':')[0]}, build=['deck','veh','gun','hb','arm','cb'].includes(kind(g0))||!!DSTAT[k];
  return `<div class="shp-d">`+
    `<div class="shp-dh"><b>${H(it.n)}</b>${owned(k)?'<span class="own">You own one</span>':''}</div>`+
    `<span class="shp-st">${H(statLine(k,it))}</span>`+tpFold(k,it,r,c)+
    // buying comes first, right under the stat line; the write-up follows, so a long description never pushes Add out of reach
    (mkMode()?mkBuyHTML(k,it,r,c,e,lo,hi):augBlock(k)||(cbPlanned(k)?cbBuyHTML(k):(`<div class="shp-buy">`+
    (it.r&&!bad?`<label for="shopRate">${H(it.r[2]||'Rating')}<select id="shopRate">${Array.from({length:hi-lo+1},(_,i)=>lo+i).map(v=>`<option${v===r?' selected':''}>${v}</option>`).join('')}</select></label>`:'')+
    gradeHTML(it)+cultHTML(it)+softHTML(k,it)+
    // ammo and spare clips say what they're for before Add (2026-11-30): a class of gun for rounds, a gun model for clips (core p. 241)
    (typeof FOCUS_TO!=='undefined'&&FOCUS_TO[k]?`<label for="shopBond">Bonded to<select id="shopBond" data-shopbond="${H(k)}"><option value="">Name it later</option>${focusToOptsHTML(k,(SH.bondv||{})[k]||'')}</select></label>`:'')+
    (typeof forGunItem==='function'&&forGunItem(k)&&typeof forOptsHTML==='function'?`<label for="shopFor">For<select id="shopFor" data-shopfor="${H(k)}">${k==='ammo:Spare Clip'?forOptsHTML(k,shopForDef(k)).replace('>Not set<','>Pick a gun…<'):forOptsHTML(k,shopForDef(k))}</select></label>`:'')+
    `<span class="shp-pr">${fmtY(c)}${e?` · Essence ${e}`:''} <span class="pg">${H(it.pg||'')}</span></span>`+
    (MODE==='B'&&build&&owned(k)?`<button type="button" class="ghost" data-shopwork="${H(k)}">Build out the one you own</button>`:'')+
    (creating()&&left()!=null&&c>left()?`<span class="sgwarn">That's ${fmtY(c-left())} more than you have left (${fmtY(Math.max(0,left()))}). You can still add it, but the Checklist will show Resources overspent until you free up the money.</span>`:'')+
    handWarn(c)+
    (bad?`<span class="sgwarn">Over rating 6, so not while you're building (p. 46).</span>`:`<button type="button" class="primary" data-shopadd="${H(k)}"${handShort(c)?' disabled':''}>${build?'Add and build it out':'Add to runner'}</button>`)+
    // an established runner can also send it to the Marketplace, where availability and the street price are rolled
    (S.established&&!S.entering&&window.SR2MK&&!bad?`<button type="button" class="ghost" data-shopmk="${H(k)}">Put it on the Marketplace list</button>`:'')+
    (typeof spareOK==='function'&&spareOK(k)&&!bad?`<button type="button" class="ghost" data-shopspare="${H(k)}"${handShort(c)?' disabled':''}>Buy a spare (not installed)</button>`:'')+
    (mpcpCheck(it)?`<span class="sgwarn">MPCP ${it.mpcp} is above 6. Check with your GM, since gear is capped at rating 6 at creation (p. 46).</span>`:'')+
    (SH.msg?`<span class="note" role="status">${H(SH.msg)}</span>`:'')+`</div>`)))+augNotes(k)+
    ((typeof itemDescHTML==='function'&&itemDescHTML(k))||(it.s&&!DSTAT[k]?`<span class="note">${H(it.s)}</span>`:''))+`</div>`;}
function rowHTML(k,it){if(isMag(k)) return magRowHTML(k,it); return `<button type="button" class="shp-i${SH.sel===k?' on':''}${over6(it)?' dim':''}" data-shopsel="${H(k)}" aria-pressed="${SH.sel===k}"><span class="shp-n">${H(it.n)}${(t=>t?` <span class="vtag${t.dr?' dr':''}">${H(t.tag)}</span>`:'')(tagOf(k,it))}${owned(k)?' <span class="own">owned</span>':''}${lgTag(k)}${mpcpCheck(it)?' <span class="gmchk">GM check</span>':''}${(left()!=null&&priceAt(it,it.r?it.r[0]:undefined)>left())||handShort(priceAt(it,it.r?it.r[0]:undefined))?' <span class="gmchk">more than you have</span>':''}</span><span class="shp-s">${H(statLine(k,it))}</span><span class="shp-p">${fmtY(priceAt(it,it.r?it.r[0]:undefined))}</span></button>`;}
// what a redraw keeps: the scroll of the list, the build-out and the sections, unless the view, section or search changed
const SCROLLERS=['.shp-l','#shopWork','.shp-nav','.shp-d'];
function viewKey(){return SH.work!=null?'work:'+SH.work:'list:'+(SH.q?'q:'+SH.q:SH.sect==='ware'?'ware:'+SH.area:SH.sect);}
// going into a build-out remembers where the list was, so Back to the list returns there
function keepScroll(p){const k=viewKey(), old=SH.lastView, at={}; if(p) SCROLLERS.forEach(q=>{const e=p.querySelector(q); if(e) at[q]=e.scrollTop;});
  if(p&&/^list:/.test(old)&&/^work:/.test(k)) SH.listMem={key:old,at};
  return ()=>{const sh=$('b2shop'); SH.lastView=k; let use=null;
    if(p&&old===k) use=at; else if(/^list:/.test(k)&&SH.listMem&&SH.listMem.key===k){use=SH.listMem.at; SH.listMem=null;}
    if(use&&sh) SCROLLERS.forEach(q=>{const e=sh.querySelector(q); if(e&&use[q]) e.scrollTop=use[q];});};}
// the shop control that had focus, found again after a redraw (the search box looks after itself)
function focusKey(p){const a=document.activeElement; if(!p||!a||!p.contains(a)||a.id==='shopQ'||a.closest('#b2item')) return null;
  for(const n of ['shopmk','shopworkgi','augarea','augwf','augpart','augacc','augwork','auggo','augback','augloc','augtorso','shopsel','shopsect','shopadd','shopspare','shopspell','shoppower','shopwork','shopgo','shop','vf','kf','ff','ffopen','ffoff']) if(a.dataset&&a.dataset[n]!=null) return '[data-'+n+'="'+CSS.escape(a.dataset[n])+'"]';
  return a.id?'#'+CSS.escape(a.id):null;}
// building out inside the shop: a redraw of the sheet (a program or option ticked) only updates the money and the name, so the build-out stays put
function drawLight(p){const c=S._calc||{}, pill=p.querySelector('.shp-h .pill'); if(pill&&c.resLeft!=null){pill.textContent=fmt(c.resLeft)+'¥ left'; pill.classList.toggle('bad',c.resLeft<0);}
  const b=p.querySelector('.shp-wh b'), g=S.gear[SH.work]; if(b&&g) b.textContent=nm(g);}
function draw(){let p=$('b2shop');
  // a purchase the Builder refused (T-33) replaces whatever the Shop was about to say
  {const R=window.PAYREF; if(R&&R.n!==(SH.refN||0)){SH.refN=R.n; SH.refT=Date.now();} if(R&&SH.refT&&Date.now()-SH.refT<500) SH.msg=R.msg;}
  if(SH.open&&SH.work!=null&&p&&!p.hidden&&IPS().open&&IPS().gi===SH.work){const w=$('shopWork'), P=$('b2item'); if(w&&P&&w.contains(P)){drawLight(p); return;}}
  const restore=keepScroll(p&&!p.hidden?p:null), fk=focusKey(p);
  const P0=$('b2item'); if(P0&&p&&p.contains(P0)) document.body.appendChild(P0);
  if(SH.work!=null&&!(IPS().open&&IPS().gi===SH.work)){SH.work=null; panelHome();}
  if(!SH.open){if(p) p.hidden=true; document.body.classList.remove('b2shopon'); panelHome(); SH.lastView=''; SH.listMem=null; return;}
  if(!p){p=document.createElement('div'); p.id='b2shop'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','Shop'); p.className='shop-'+MODE; document.body.appendChild(p);}
  AUGC={}; if(!sects().some(x=>x[0]===SH.sect)) SH.sect='weap';
  const aug=SH.sect==='ware', L=aug?augItems():items(), shown=L.slice(0,120), c=S._calc||{};
  const nav=aug?augNavHTML():sects().map(([k,l])=>`<button type="button" class="shp-c${!SH.q&&SH.sect===k?' on':''}" data-shopsect="${k}">${l}</button>`).join('');
  const list=aug?augListHTML(L):shown.map(([k,it])=>rowHTML(k,it)+(MODE==='A'&&SH.sel===k?detailHTML(k):'')).join('')||(!SH.q&&(SH.sect==='rig'||(SH.kf[SH.sect]||'all')!=='all')?'<p class="note">Nothing of that kind in your books. Try another filter.</p>':'<p class="note">Nothing in your books matches.</p>');
  const magS=!SH.q&&(SH.sect==='spells'||SH.sect==='powers'), bp=budgetPill();
  const ny=S.nuyenNow===''||S.nuyenNow==null?null:+S.nuyenNow;
  const res=magS?(bp?`<span class="pill">${H(bp)} ${SH.sect==='powers'?'Power Points':(S.established&&!S.entering?'':'Force Points')}</span>`:''):S.established?(ny!=null?`<span class="pill${ny<0?' bad':''}">${fmt(ny)}¥ on hand</span>`:''):c.resLeft!=null?`<span class="pill${c.resLeft<0?' bad':''}">${fmt(c.resLeft)}¥ left</span>`:'';
  const qv=$('shopQ'), hadQ=qv&&document.activeElement===qv, pos=hadQ?qv.selectionStart:0;
  const qph=aug?'Search body augments':'Search every item in your books';
  p.innerHTML=`<div class="shp-h${aug||mkMode()?' shp-hw':''}"><h2>${aug?'Body Augment Shop':magS?(SH.sect==='powers'?'Adept powers':'Spells'):mkMode()?'Shop for the Marketplace':'Shop'}</h2><input id="shopQ" type="search" aria-label="${qph}" placeholder="${qph}" value="${H(SH.q)}">${res}<button type="button" class="ghost shp-x" data-shop="close" aria-label="Close the shop">×</button></div>`+
    `<p class="note shp-f">Books in play${mkMode()?' · what you pick goes on the Marketplace list, where availability and street prices are rolled':''}${magS?(creating()&&SH.sect==='spells'?' · Force 6 at most while you build':''):(creating()?' · ratings 6 at most · list prices while you build':'')}</p>`+
    `<div class="shp-b"><nav class="shp-nav" aria-label="Kinds of gear">${nav}</nav><div class="shp-l${aug?' shp-augl':''}">${suggHTML(L)}${aug?'':vfHTML(SH.sect==='rig'&&!SH.q?rigAll():[])+kfHTML()}${list}${SH.sect==='spells'?`<p class="note shp-conj">Looking for summoning? In SR2 spirits aren't called with a spell: a magician summons them with the Conjuring skill (shamans nature spirits, mages elementals; core p. 139–144). Add Conjuring on the Skills step; Game night's Magic tab has Spirits.</p>`:''}${!aug&&L.length>shown.length?`<p class="note">Showing ${shown.length} of ${L.length}: search to narrow it down.</p>`:''}</div>${MODE==='B'?(SH.sel?(/^aug\|/.test(SH.sel)?(mkMode()?`<div class="shp-d">${mkCbNote()}</div>`:augPartHTML(...SH.sel.split('|').slice(1))):detailHTML(SH.sel)):`<div class="shp-d${aug?' shp-dempty':''}"><span class="note">${aug?'Pick a part to see what it costs, where it goes and how it mixes with the rest of the body.':'Pick an item to see its numbers and add it.'}</span></div>`):''}</div>`;
  // game terms in the item's write-up are tappable, as in the build-outs (glossApply, b2item.js)
  if(window.SR2IP&&SR2IP.gloss) SR2IP.gloss(p);
  if(SH.work!=null){const body=p.querySelector('.shp-b'); if(body) body.outerHTML=workHTML(); const P=$('b2item'), w=$('shopWork'); if(P&&w){w.appendChild(P); P.classList.add('ip-inline'); document.body.classList.add('b2shopwork');}}
  p.hidden=false; document.body.classList.add('b2shopon'); restore();
  if(fk){const e=p.querySelector(fk); if(e&&document.activeElement!==e) e.focus({preventScroll:true});}
  if(hadQ){const n=$('shopQ'); n.focus(); try{n.setSelectionRange(pos,pos);}catch(e){}}}
// table prices (2026-12-04; rulings T-24): the player sets the price their table uses for this item on this runner, with a note;
// the book price stays beside it and in the catalogue. A fold, not a popover: it's a small form (popover rule 3).
function tpFold(k,it,r,c){if(typeof tpOf!=='function') return ''; const rr=it.r?r:'', tp=tpOf(k,rr), book=typeof gv==='function'?gv(it.c,it.r?r:0):c;
  return (tp?`<span class="shp-tp">Table price ${fmtY(tp.p)} · book ${fmtY(book)}${tp.note?' · '+H(tp.note):''}</span>`:'')+
   `<details class="shp-tpf"${SH.tpOpen===k?' open':''} data-shoptpd="${H(k)}"><summary>Table price${tp?'':' (your GM’s ruling)'}</summary><div class="shp-tpg"><label for="shopTp">Price at your table, each${it.r?' at '+H(it.r[2]||'Rating')+' '+r:''} (¥)<input id="shopTp" type="number" min="0" step="1" value="${tp?tp.p:''}" placeholder="${book}"></label>`+
   `<label for="shopTpN">Why (the ruling)<input id="shopTpN" maxlength="80" value="${H(tp?tp.note:'')}" placeholder="GM: uses the SSC table price"></label>`+
   `<button type="button" class="primary" data-shoptp="${H(k)}" data-r="${H(rr)}">Use this price</button>${tp?`<button type="button" class="ghost" data-shoptpclr="${H(k)}" data-r="${H(rr)}">Back to the book price</button>`:''}</div>`+
   `<p class="note">On this runner only: nothing in the catalogue or on any other runner changes. Gear already bought keeps what was paid.</p></details>`;}
document.addEventListener('toggle',e=>{const d=e.target; if(d&&d.dataset&&d.dataset.shoptpd!=null){SH.tpOpen=d.open?d.dataset.shoptpd:null;}},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-shoptp],[data-shoptpclr]'); if(!b||!b.closest('#b2shop')) return;
  const k=b.dataset.shoptp||b.dataset.shoptpclr, r=b.dataset.r, key=typeof tpKey==='function'?tpKey(k,r):k+'|'+r;
  if(b.dataset.shoptpclr){if(S.tprice) delete S.tprice[key]; SH.msg='Back to the book price on this runner.';}
  else {const v=Math.round(+((document.getElementById('shopTp')||{}).value)); if(!isFinite(v)||v<0||(document.getElementById('shopTp')||{}).value===''){SH.msg='Type a price of 0 or more first.'; draw(); return;}
    const d=new Date(); S.tprice=S.tprice&&typeof S.tprice==='object'?S.tprice:{}; S.tprice[key]={p:v,note:String((document.getElementById('shopTpN')||{}).value||'').trim().slice(0,80),d:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}; SH.msg='Table price set on this runner.';}
  render(); draw(); const f=document.querySelector('#b2shop [data-shoptpd] summary'); if(f) f.focus({preventScroll:true});});
function open(sect,q){SH.open=true; SH.fopen=false; if(sect&&sect!==SH.sect){SH.ff={}; if(sect==='ware') SH.prevSect=SH.sect;} if(sect) SH.sect=sect; SH.q=q||''; SH.sel=null; SH.msg=''; if(window.SR2IP&&SR2IP.state&&SR2IP.state.open) SR2IP.close(); draw(); const f=$('shopQ'); if(f) f.focus();}
function close(){leaveWork(); SH.open=false; const mkt=SH.to==='market'; SH.to=null; draw(); if(mkt&&typeof render==='function') render(); const b=$(SH.from||'shopOpen')||$('shopOpen'); if(b&&!b.hidden) b.focus();}
// opened from a Suggested gear card: say it's a suggestion and offer everything in the section (the player, 2026-12-01)
function suggHTML(L){if(!SH.sugg) return ''; const narrowed=!!SH.q||(SH.kf[SH.sect]&&SH.kf[SH.sect]!=='all'); if(!narrowed) return '';
  const tot=SH.sect==='ware'?augAll().length:SH.sect==='rig'&&typeof rigAll==='function'?rigAll().length:secAll(SH.sect).length, sn=(sects().find(x=>x[0]===SH.sect)||['',''])[1];
  return `<div class="shp-sugg" role="note"><span>Suggested for <b>${H(SH.sugg)}</b>: ${L.length} of ${tot} in ${H(sn)}. There's more to choose from.</span><button type="button" class="ghost" data-shopsuggall>Show everything in ${H(sn)}</button></div>`;}
function shopForDef(k){SH.forv=SH.forv||{}; if(SH.forv[k]!=null) return SH.forv[k]; const O=forOpts(k); return O.mine.length===1?O.mine[0][0]:'';}
function add(k,o){o=o||{}; const it=GEARDB[k]; if(!it) return; const cat=k.split(':')[0];
  if(k==='ammo:Spare Clip'&&!shopForDef(k)){SH.msg='Pick the gun this clip is for first (For): a clip only fits its own model (core p. 241). You can change it later on the Gear row.'; draw(); const f=$('shopFor'); if(f) f.focus({preventScroll:true}); return;}
  if(typeof forGunItem==='function'&&forGunItem(k)){const v=shopForDef(k); window.ADDLINK=v?{[k==='ammo:Spare Clip'?'forKey':'forCls']:v}:null;}
  if(typeof FOCUS_TO!=='undefined'&&FOCUS_TO[k]&&(SH.bondv||{})[k]) window.ADDLINK={bondTo:SH.bondv[k]};
  // grade and cultured go on with the purchase itself, so a runner in play pays for them in the one charge (until 2027-01-01 they were
  // set after it, and only the standard price was paid)
  {const L={}; if(gradeOK(it)&&SH.grade&&SH.grade!=='std') L.grade=SH.grade; if(cultOK(it)&&SH.cult) L.cultured=true; if(Object.keys(L).length) window.ADDLINK=Object.assign({},window.ADDLINK||{},L);}
  if(softStop(k,it)) return;
  $('gCat').value=cat; fillGearItems(); $('gItem').value=k; gearRateReset(); gearWarn(''); gearPreview();
  if(softIs(it)){const st=softSpec(it.n); GSOFT=Object.assign({sk:'',cc:'',cs:''},SH.soft[k],{t:st.t,k:st.k});}   // hand the Shop's pick to the Builder's own Add
  const r=$('shopRate'); if(r&&$('gRate')) $('gRate').value=r.value;
  // the shop presses the Builder's own Add; that click must not count as a click outside the shop
  const before=JSON.stringify(S.gear||[]); SH.adding=true; try{$('gAdd').click();}finally{SH.adding=false; window.ADDLINK=null;}
  if(JSON.stringify(S.gear||[])===before){SH.msg=($('gWarn')&&$('gWarn').textContent)||($('saveState')&&$('saveState').textContent)||'Not added.'; draw(); return;}
  let gi=-1; (S.gear||[]).forEach((g,i)=>{if(g.key===k) gi=i;}); if(softIs(it)) delete SH.soft[k];
  // a spare (rulings T-15): the same purchase under its spare key, so it has no Essence or effects
  if(gi>=0&&o.spare&&typeof spareKey==='function'){S.gear[gi].key=spareKey(k); render(); const lf2=left(); SH.msg=`Added a spare ${it.n}, not installed: no Essence or effects until it is.`+(lf2!=null&&lf2<0?` You're now ${fmtY(-lf2)} over your Resources.`:''); draw(); return;}
  if(gi>=0&&SH.sect==='ware'){const a=augCtx(k), W=augWhere(k); if(a&&isLimb(a)&&W.length>1&&W.includes(a)){S.gear[gi].loc=a; render();}}
  if(gi>=0){const g1=S.gear[gi]; let ch=false; if(gradeOK(it)&&SH.grade&&SH.grade!=='std'){g1.grade=SH.grade; ch=true;} if(cultOK(it)&&SH.cult){g1.cultured=true; ch=true;} if(ch) render();}
  const g=S.gear[gi], lf=left(); SH.msg=`Added ${it.n} to Your gear.`+(lf!=null&&lf<0?` You're now ${fmtY(-lf)} over your Resources.`:'');
  if(g&&window.SR2IP&&['deck','veh','gun','hb','arm','cb'].includes(kind(g))){if(MODE==='B'){work(gi);} else {close(); SR2IP.open(gi,'build');}} else draw();}
function work(gi){SH.work=gi; SR2IP.open(gi,'build'); draw(); const t=document.querySelector('#shopWork [data-ipsec][aria-selected="true"]'); if(t) t.focus({preventScroll:true});}
// ---------- events ----------
// the Filters drop-down tucks itself away on any click outside it, and that click still does what it was for
function fclose(focus){SH.fopen=false; const p=$('shpFpop'), sc=document.querySelector('#b2shop .shp-fscrim'), b=document.querySelector('#b2shop [data-ffopen]');
  if(p) p.hidden=true; if(sc) sc.hidden=true; if(b){b.setAttribute('aria-expanded','false'); if(focus) b.focus({preventScroll:true});}}
document.addEventListener('click',e=>{const t=e.target; if(!t||!t.closest||SH.adding) return;
  if(SH.fopen&&!t.closest('#shpFpop')&&!t.closest('#b2shop [data-ffopen]')&&!t.closest('#b2shop [data-ffclose]')) fclose(false);
  const dq=t.closest('#b2shop [data-dk]'); if(dq&&typeof descToggle==='function'){descToggle(dq.dataset.dk); draw(); return;}
  const go=t.closest('[data-shopgo]'); if(go){SH.from=go.id||'shopOpen'; open(go.dataset.shopgo||SH.sect,go.dataset.shopq||''); SH.sugg=go.dataset.shopsugg||''; if(go.dataset.shopkf){SH.kf[SH.sect]=go.dataset.shopkf;} if(SH.sugg) draw(); return;}
  if(t.closest('#b2shop [data-shopsuggall]')){SH.sugg=''; SH.q=''; SH.kf[SH.sect]='all'; SH.ff={}; const q=$('shopQ'); if(q) q.value=''; draw(); const f=document.querySelector('#b2shop .shp-l .shp-i'); if(f) f.focus({preventScroll:true}); return;}
  if(!SH.open) return;
  const a=t.closest('[data-shop]'); if(a&&a.dataset.shop==='close'){close(); return;}
  if(a&&(a.dataset.shop==='back'||a.dataset.shop==='done')){leaveWork(); if(a.dataset.shop==='done'){close(); return;} draw(); const f=document.querySelector('#b2shop .shp-i.on')||$('shopQ'); if(f) f.focus(); return;}
  const ls=t.closest('#b2shop [data-shopspell]'); if(ls){learnSpell(ls.dataset.shopspell); return;}
  const tp=t.closest('#b2shop [data-shoppower]'); if(tp){takePower(tp.dataset.shoppower); return;}
  const sp=t.closest('#b2shop [data-shopspare]'); if(sp){add(sp.dataset.shopspare,{spare:true}); return;}
  const mkb=t.closest('#b2shop [data-shopmk]'); if(mkb){mkPut(mkb.dataset.shopmk); return;}
  const cbb=t.closest('#b2shop [data-shopcb]'); if(cbb){cbStartPlan(); render(); const gi=cbGi();
    if(gi<0){SH.msg='The cyber body could not be started.'; draw(); return;}
    const lf=left(); SH.msg='Your cyber body is ready to build out.'+(lf!=null&&lf<0?` You're now ${fmtY(-lf)} over your Resources.`:'');
    if(MODE==='B') work(gi); else {close(); SR2IP.open(gi,'build');} return;}
  const ab=t.closest('#b2shop [data-augback]'); if(ab){SH.sect=SH.prevSect&&SH.prevSect!=='ware'?SH.prevSect:'weap'; SH.q=''; SH.sel=null; SH.msg=''; SH.ff={}; SH.sugg=''; draw(); const f=document.querySelector('#b2shop .shp-c.on'); if(f) f.focus({preventScroll:true}); return;}
  const awf=t.closest('#b2shop [data-augwf]'); if(awf){const v=awf.dataset.augwf, o=v==='bio'?'cyber':'bio'; SH.awf[v]=!SH.awf[v]; if(!SH.awf[v]&&!SH.awf[o]) SH.awf[o]=true; if(SH.sel&&!/^aug\|/.test(SH.sel)&&!augItems().some(([k])=>k===SH.sel)) SH.sel=null; draw(); return;}
  const aa=t.closest('#b2shop [data-augarea]'); if(aa){SH.area=aa.dataset.augarea; SH.q=''; SH.sel=null; SH.msg=''; SH.ff={}; SH.fopen=false; SH.sugg=''; draw(); return;}
  const ag=t.closest('#b2shop [data-auggo]'); if(ag){const i=ag.dataset.auggo.indexOf('|'), k=ag.dataset.auggo.slice(i+1); SH.area=ag.dataset.auggo.slice(0,i); SH.sel=CBPART[k]&&cbAvail()?'aug|'+SH.area+'|'+CBPART[k]:k; SH.q=''; SH.ff={}; SH.sugg=''; SH.msg=''; draw(); return;}
  const ap=t.closest('#b2shop [data-augpart]'); if(ap){const [a,pt]=ap.dataset.augpart.split('|'); augSetPart(a,pt); return;}
  const aw=t.closest('#b2shop [data-augwork]'); if(aw){augWork(aw.dataset.augwork); return;}
  const ac=t.closest('#b2shop [data-augacc]'); if(ac){const i=ac.dataset.augacc.indexOf('|'); augAddAcc(ac.dataset.augacc.slice(0,i),ac.dataset.augacc.slice(i+1)); return;}
  const al=t.closest('#b2shop [data-augloc]'); if(al){const [gi,a]=al.dataset.augloc.split('|'); if(S.gear[+gi]){S.gear[+gi].loc=a; render(); SH.msg=`${nm(S.gear[+gi])}: placed in your ${AREAN[a].toLowerCase()}.`;} draw(); return;}
  if(t.closest('#b2shop [data-augtorso]')){if(!cbOn()) S.cbody=CB.defPlan(); S.cbody.torso.on=true; render(); const lf=left(); SH.msg='Added a cybertorso.'+(lf!=null&&lf<0?` You're now ${fmtY(-lf)} over your Resources.`:''); draw(); return;}
  const wg=t.closest('#b2shop [data-shopworkgi]'); if(wg){const gi=+wg.dataset.shopworkgi; if(S.gear[gi]) work(gi); return;}
  const wk=t.closest('[data-shopwork]'); if(wk){let gi=-1; (S.gear||[]).forEach((g,i)=>{if(g.key===wk.dataset.shopwork) gi=i;}); if(gi>=0) work(gi); return;}
  if(SH.work!=null&&!IPS().open){draw(); return;}
  if(SH.work!=null) return;
  const kf=t.closest('#b2shop [data-kf]'); if(kf){SH.kf[SH.sect]=kf.dataset.kf; SH.ff={}; SH.fopen=false; SH.sugg=''; SH.sel=null; draw(); return;}
  // spell filters: one choice per group, tap it again to drop it; the picked spell stays open while it's still in the list
  const fo=t.closest('#b2shop [data-ffopen]'); if(fo){SH.fopen=!SH.fopen; draw(); const b=document.querySelector(SH.fopen?'#shpFpop [data-ff]':'#b2shop [data-ffopen]'); if(b) b.focus({preventScroll:true}); return;}
  const fc=t.closest('#b2shop [data-ffclose]'); if(fc){fclose(true); return;}
  const fx=t.closest('#b2shop [data-ffoff]'); if(fx){const id=fx.dataset.ffoff; if(id==='vwhere') SH.vwhere='all'; else delete SH.ff[id.slice(3)]; if(SH.sel&&!/^aug\|/.test(SH.sel)&&!(SH.sect==='ware'?augItems():items()).some(([k])=>k===SH.sel)) SH.sel=null; draw();
    const b=document.querySelector('#b2shop [data-ffoff]')||document.querySelector('#b2shop [data-ffopen]'); if(b) b.focus({preventScroll:true}); return;}
  const ff=t.closest('#b2shop [data-ff]'); if(ff){const v=ff.dataset.ff; if(v==='clear') SH.ff={}; else {const [g,x]=v.split(':'); SH.ff[g]=SH.ff[g]===x?'':x;}
    if(SH.sel&&!/^aug\|/.test(SH.sel)&&!(SH.sect==='ware'?augItems():items()).some(([k])=>k===SH.sel)) SH.sel=null; draw();
    if(v==='clear'){const b=document.querySelector('#b2shop [data-kf][aria-pressed="true"]'); if(b) b.focus({preventScroll:true});} return;}
  const vf=t.closest('#b2shop [data-vf]'); if(vf){const [a,v]=vf.dataset.vf.split(':'); if(a==='who'){SH.ff={}; SH.fopen=false;} SH['v'+a]=v; SH.sel=null; draw(); return;}
  const s=t.closest('[data-shopsect]'); if(s){if(s.dataset.shopsect==='ware'&&SH.sect!=='ware') SH.prevSect=SH.sect; SH.sect=s.dataset.shopsect; SH.q=''; SH.ff={}; SH.fopen=false; SH.sugg=''; SH.sel=null; SH.msg=''; draw(); return;}
  const i=t.closest('[data-shopsel]'); if(i){const k=i.dataset.shopsel; SH.sel=SH.sel===k&&MODE==='A'?null:k; SH.rate=null; SH.grade='std'; SH.cult=false; SH.msg=''; draw();
    if(e.detail===0&&SH.sel){const d=document.querySelector('#b2shop .shp-d #shopRate,#b2shop .shp-d [data-shopadd]'); if(d) d.focus();} return;}
  const ad=t.closest('[data-shopadd]'); if(ad){add(ad.dataset.shopadd); return;}
  if(MODE==='B'&&!t.closest('#b2shop')) close();});
// the panel's own close (×) or a click outside it ends the build-out view
document.addEventListener('click',()=>{if(SH.open&&SH.work!=null&&!IPS().open) draw();});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='shopQ'){SH.q=e.target.value; SH.sel=null; SH.msg=''; SH.sugg=''; draw();}});
// a typed chip field (a language, an unlisted Knowledge skill) is kept as it is typed, with no redraw, so the Add press that follows is never lost
document.addEventListener('input',e=>{const t=e.target; if(!t||!t.dataset||t.dataset.sfp!=='shop'||t.tagName!=='INPUT'||!SH.sel) return; SH.soft=SH.soft||{}; SH.soft[SH.sel]=softSet(SH.soft[SH.sel],t.dataset.sff,t.value);});
document.addEventListener('change',e=>{const t=e.target; if(!t) return;
  if(t.dataset&&t.dataset.shopfor){SH.forv=SH.forv||{}; SH.forv[t.dataset.shopfor]=t.value; return;}
  if(t.dataset&&t.dataset.shopbond){SH.bondv=SH.bondv||{}; SH.bondv[t.dataset.shopbond]=t.value; return;}
  if(t.id==='shopRate'){SH.rate=+t.value; draw(); return;}
  if(t.dataset&&t.dataset.sfp==='shop'&&SH.sel&&t.tagName==='SELECT'){SH.soft=SH.soft||{}; SH.soft[SH.sel]=softSet(SH.soft[SH.sel],t.dataset.sff,t.value); SH.msg=''; const f=t.dataset.sff; draw(); const n=document.querySelector(`#b2shop .shp-soft [data-sff="${f}"]`); if(n) n.focus({preventScroll:true}); return;}
  if(t.id==='shopGrade'){SH.grade=t.value; draw(); return;}
  if(t.id==='shopForce'){SH.force=+t.value; draw(); return;}
  if(t.id==='shopCult'){SH.cult=t.checked; draw(); return;}
  if(t.dataset&&t.dataset.shoprole){const R=roles().slice(), k=t.dataset.shoprole; S.shopRoles=t.checked?[...new Set([...R,k])]:R.filter(x=>x!==k); render(); return;}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SH.open){e.preventDefault(); if(SH.fopen){fclose(true); return;} close();}});
// a tick inside the build-out keeps that control where it was on screen: the panel redraws its contents (more or fewer items fit,
// a level line appears), so the shop finds the same control again and scrolls by however far it moved
let ANCH=null;
const rowOf=c=>c.closest('label')||c;
const txtOf=e=>(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60);
function anchorOf(t){const w=$('shopWork'); if(SH.work==null||!w||!t||!t.closest||!w.contains(t)) return null;
  const lab=t.closest('label'), c=(lab&&lab.querySelector('input,select'))||t.closest('input,select,button,summary'); if(!c) return null;
  return {tag:c.tagName.toLowerCase(), ds:[...c.attributes].filter(a=>/^data-/.test(a.name)).map(a=>[a.name,a.value]), txt:txtOf(rowOf(c)), top:rowOf(c).getBoundingClientRect().top, at:Date.now()};}
function findAnchor(A){const w=$('shopWork'); if(!w) return null; const q=ds=>A.tag+ds.map(([n,v])=>'['+n+'="'+CSS.escape(v)+'"]').join('');
  for(const ds of [A.ds, A.ds.filter(([n])=>/id$/.test(n))]){if(!ds.length) continue; const L=[...w.querySelectorAll(q(ds))];
    if(L.length===1) return L[0]; const m=L.find(e=>txtOf(rowOf(e))===A.txt); if(m) return m;}
  return null;}
function holdAnchor(){if(!ANCH) return; if(Date.now()-ANCH.at>1200){ANCH=null; return;} const w=$('shopWork'), e=findAnchor(ANCH); if(!w||!e) return;
  const d=rowOf(e).getBoundingClientRect().top-ANCH.top; if(Math.abs(d)>1) w.scrollTop+=d;}
document.addEventListener('pointerdown',e=>{ANCH=anchorOf(e.target);},true);
document.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter') ANCH=anchorOf(e.target);},true);
// the player scrolling by hand lets go of the anchor
['wheel','touchmove'].forEach(ev=>document.addEventListener(ev,()=>{ANCH=null;},{passive:true,capture:true}));
let anchorQueued=false;
new MutationObserver(()=>{if(!ANCH||anchorQueued) return; anchorQueued=true; requestAnimationFrame(()=>{anchorQueued=false; holdAnchor();});}).observe(document.body,{childList:true,subtree:true});
// ---------- mount: the Gear card gets the suggested row and the shop; the old menus stay hidden for the add flow ----------
function mount(){const bi=$('biLine'); if(!bi||$('shopTop')) return; const t=document.createElement('div'); t.id='shopTop'; bi.after(t);
  // #menus in the address keeps the old menus on screen, for the older checks that add gear through them
  const fr=$('gFindRow'); if(fr&&!/(^#|,)menus\b/.test(location.hash)){fr.classList.add('shop-hide'); let n=fr.nextElementSibling; while(n&&!n.classList.contains('picker')) n=n.nextElementSibling; if(n) n.classList.add('shop-hide'); ['gPreview','gWarn','gSoft'].forEach(id=>{const x=$(id); if(x) x.classList.add('shop-hide');});}
  document.body.classList.add('b2shopmode','b2shop-'+MODE);
  const spk=$('spellPick'); if(spk&&!$('spellShopRow')){const r=document.createElement('div'); r.className='row'; r.id='spellShopRow';
    r.innerHTML='<button type="button" class="primary" id="spellShop" data-shopgo="spells">Browse spells</button><button type="button" class="primary" id="powerShop" data-shopgo="powers">Browse adept powers</button>'; spk.before(r);
    if(!/(^#|,)menus\b/.test(location.hash)) spk.classList.add('shop-hide');}}
// the browse buttons show only for runners who can use them
function magButtons(){const a=$('spellShop'), b=$('powerShop'); if(a) a.hidden=!canCast(); if(b) b.hidden=!isAdept(); const r=$('spellShopRow'); if(r) r.hidden=!canCast()&&!isAdept();}
const R0=render; render=function(){R0.apply(this,arguments); try{mount(); drawTop(); magButtons(); if(SH.open) draw();}catch(e){console.error(e);}};
// set before the first render, so the Gear step's Body Augment Shop button shows from the start. refresh(): for checks that change the
// sheet through window.__sr2.render, which skips the wrapped render
window.SR2SHOP={open,close,SH,vkind,openMarket:()=>{SH.to='market'; SH.from='mkShop'; open(['spells','powers'].includes(SH.sect)?'weap':null);},fxLine,workOn:gi=>{open('ware'); work(gi);},openArea:a=>{SH.area=a; open('ware');},augWhere,NEEDCY,augFit:(k,a)=>{AUGC={}; return augFit(k,a);},augHere,pumpEff,cbGi,data:()=>({CAT,GCATS,DESC,WSTAT,MSTAT,ASTAT,ACC:GB.ACC}),refresh:()=>{mount(); drawTop(); magButtons(); if(SH.open) draw();}};
mount(); render();
window.SR2IP_GUNS=true;
})();

