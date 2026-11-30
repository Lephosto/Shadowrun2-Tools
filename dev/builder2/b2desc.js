// Plain-words descriptions (2026-11-28; the player: a new player shouldn't need the book).
// Every number on an item's stat line is explained from the Builder's own tables (WSTAT, MSTAT, ASTAT, RANGES, RT_SKILL),
// so those sentences are exact. The write-ups (DESCW) and the rules key (DESCKEY) come from builder2/desc/*.json, written
// fresh and never from the books' wording; SR2-Books tests/descs/wordcheck.py checks every entry against the library.
// The tables are var, not const: the Builder can draw before this part of the script has run, and a const read that early throws.
function HD(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// which rules-key entry is open in the item box (one at a time; it stays open across redraws until another item is picked)
var SHD={k:null,item:null};
var LVN={L:'Light',M:'Moderate',S:'Serious',D:'Deadly'}, LVB={L:1,M:3,S:6,D:10};
var TYN={holdout:'hold-out pistol',light:'light pistol',heavy:'heavy pistol',smg:'submachine gun',taser:'taser',shotgun:'shotgun',
  sport:'sport rifle',sniper:'sniper rifle',assault:'assault rifle',lmg:'light machine gun',mmg:'medium machine gun',hmg:'heavy machine gun',
  cannon:'assault cannon',gl:'grenade launcher',missile:'missile launcher'};
var MODEN={SS:'SS, single shot: one shot, and that is your only shot this phase',SA:'SA, semi-automatic: up to two shots a phase',
  BF:'BF, burst: three rounds per trigger pull, hitting 3 Power harder and one wound level worse',FA:'FA, full auto: hold the trigger for three or more rounds as one Complex Action'};
var RELOAD={c:'a removable clip: a fresh clip goes in with one Simple Action',m:'an internal magazine: you load rounds equal to your Quickness per Complex Action',
  cy:'a revolver cylinder: rounds equal to your Quickness per Complex Action',b:'a break action: 2 rounds per Complex Action'};
function dkq(id){const e=(DESCKEY||{})[id]; return e?` <button type="button" class="dkq" data-dk="${id}" aria-expanded="${SHD.k===id}" aria-label="What does ${HD(e.t.toLowerCase())} mean?">?</button>`:'';}
function dkBox(id){const e=(DESCKEY||{})[id]; return e&&SHD.k===id?`<div class="dkb" role="note"><b>${HD(e.t)}.</b> ${HD(e.x)} <span class="pg">${HD(e.pg)}</span></div>`:'';}
function dmgParse(d){const m=String(d||'').match(/^\s*(\(Str[^)]*\)|\d+)\s*([LMSD])(\(f\))?(\s*Stun)?/i); return m?{p:m[1],l:m[2].toUpperCase(),f:!!m[3],stun:!!m[4]}:null;}
function strNow(){try{return typeof attrNow==='function'?attrNow('str'):null;}catch(e){return null;}}
function dmgSentence(d,armor){const x=dmgParse(d); if(!x) return `Damage ${HD(d)}.`;
  let pw=x.p;
  if(/^\(Str/i.test(pw)){const add=+((pw.match(/[+-]\s*\d+/)||['0'])[0].replace(/\s/g,'')), s=strNow();
    pw=`your Strength${add>0?' plus '+add:add<0?' minus '+(-add):''}`+(s!=null&&s>0?` (${s+add} with this runner's Strength of ${s})`:'');}
  return `Damage ${HD(d)}: the Power is ${pw}, so whoever is hit rolls Body against that minus ${armor}. It starts as a ${LVN[x.l]} wound, filling ${LVB[x.l]} box${LVB[x.l]>1?'es':''}${x.stun?' on the Stun track':''}, before successes move it.`+(x.f?' The (f) means flechette rounds.':'');}
function concealSentence(c){return (c==null||c==='—'||c==='NA'||c==='')?'It can\'t be hidden on your person.':`Concealability ${c}: anyone looking has to roll Perception against ${c} to spot it.`;}
// the numbers, one sentence each, with the rules-key entry that explains the idea behind it
// spells: every number from the Builder's own spell table (SPELLDB), worked out at the Force being looked at (o.force)
function spellNumbers(k,o){const n=k.slice(6), sp=typeof SPELLDB!=='undefined'&&SPELLDB[n], L=[]; if(!sp) return L; const f=Math.max(1,+(o&&o.force)||3);
  L.push([`${HD(sp.cat)} spell.`,'spellcat']);
  if(sp.ty==='M') L.push(['Mana: it works on minds, living things and magic, never on objects or machines. The target resists with Willpower.','mana']);
  else if(sp.ty==='P') L.push(['Physical: it affects objects and machines too. A living target resists with Body; an object by its own rating.','physspell']);
  // range, area and damage from the spell facts (builder2/spellfx.json), where they're in
  const x=typeof SPELLFX!=='undefined'&&SPELLFX[n];
  if(x){L.push([x.r==='T'?'Touch: you have to touch the target; if they don’t want you to, land an unarmed attack first.':x.r==='L'?'Limited range: it doesn’t reach everything you can see; how far it goes depends on the spell.':x.r==='S'?'Self only: it works on the caster and nobody else.':x.r==='X'?'Extended range: a farther-reaching version of a Limited-range spell, built with the spell design rules (GR p. 110).':'Line of sight: it reaches anything you can see with your own eyes, however far away.','range']);
    // the radius rule (Magic in meters, core p. 130) is for combat spells; other area spells say how much they cover in their own write-up
    if(x.a) L.push([sp.cat==='Combat'?'Area effect: it hits everyone within your Magic in meters, friend or foe. Hold back dice to shrink or widen that circle.':'Area effect: it covers an area instead of one target; its write-up says how much.','area']);
    if(x.d) L.push([x.d==='A'?'Damage: Stun, as bad as the attack it turns back.':`Damage: starts at ${LVN[x.d]} ${x.st?'Stun':'Physical'} before the target resists.`,'stun']);}
  L.push([sp.dur==='I'?'Instant: cast in one Complex Action, then it’s over, though what it did stays.':sp.dur==='P'?'Permanent: you sustain it for a set time, then its effect stays for good.':'Sustained: it lasts while you concentrate, and each spell you keep going makes your other tests 2 harder.','duration']);
  const tn=Math.max(2,Math.floor(f/2)+(+sp.m||0)), lvT=LVN[sp.lv]?LVN[sp.lv]:sp.lv==='W'?'as bad as the wound being treated':sp.lv==='X'?'one level below the damage the spell does':HD(sp.lv);
  L.push([`Drain ${HD(typeof drainText==='function'?drainText(sp):'')}: at Force ${f} you roll Willpower against ${tn} to resist it, starting at ${lvT}. It’s Stun damage unless the Force is higher than your Magic.`,'drain']);
  L.push([`Force ${f}: you roll ${f} dice to cast it, plus any Magic Pool dice you add.`,'force']);
  try{const T=typeof TOTEMS!=='undefined'&&TOTEMS[S.totem], tb=typeof tradOf==='function'&&tradOf()==='shamanic'&&T?(T.b[sp.cat]||0):0;
    if(tb) L.push([`Your totem ${tb>0?'adds':'takes away'} ${Math.abs(tb)} ${Math.abs(tb)===1?'die':'dice'} on ${HD(sp.cat.toLowerCase())} spells.`,'force']);}catch(e){}
  return L;}
function numbersFor(k,o){if(/^spell:/.test(k)) return spellNumbers(k,o); const L=[];
  if(typeof WSTAT!=='undefined'&&WSTAT[k]){const [ty,con,am,md,dg]=WSTAT[k], sk=(typeof RT_SKILL!=='undefined'&&RT_SKILL[ty])||null;
    if(TYN[ty]) L.push([`${TYN[ty][0].toUpperCase()+TYN[ty].slice(1)}${sk?`: fire it with the ${sk[0]} skill${sk[1]?` (its ${sk[1]} concentration)`:''}`:''}.`,'skill']);
    if(dg) L.push([dmgSentence(dg,ty==='taser'?'half their Impact armor (rounded down)':'their Ballistic armor'),ty==='taser'?'shock':'dmg']);
    // a few high-velocity guns fire six-round bursts (FoF p. 31, 34, 38); their write-ups give the burst damage
    const six=/SuperMach 100|Ares HVAR|HV MP-LMG/.test(k);
    const modes=String(md||'').split('/').filter(m=>MODEN[m]); if(modes.length) L.push([`Fires ${modes.map(m=>m==='BF'&&six?'BF, burst: six rounds per trigger pull (see Keep in mind for the damage)':MODEN[m]).join('; ')}.`,'mode']);
    const a=String(am||'').match(/^\s*(\d+)\s*(?:\((\d+)\)\s*)?\((c|m|cy|b)\)/i);
    if(a) L.push([`${a[1]} rounds${a[2]?` (${a[2]} with its long clip)`:''} in ${RELOAD[a[3].toLowerCase()]}.`,'ammo']); else if(/belt/i.test(am||'')) L.push(['Belt-fed: a Complex Action to feed in a new belt.','ammo']);
    L.push([concealSentence(con),'conceal']);
    const rg=(typeof RANGES!=='undefined'&&RANGES[ty]); if(rg) L.push([`Range in meters: short ${rg[0]} (target number 4), medium ${rg[1]} (5), long ${rg[2]} (6), extreme ${rg[3]} (9).`,'range']);
  } else if(typeof MSTAT!=='undefined'&&MSTAT[k]){const [con,reach,dg,sk]=MSTAT[k], shock=/stun baton|shock glove/i.test(k), mono=/monofilament whip/i.test(k);
    if(sk) L.push([`Fight with the ${sk} skill.`,'skill']);
    if(dg) L.push([dmgSentence(dg,shock||mono?'half their Impact armor (rounded down)':'their Impact armor'),shock?'shock':mono?'mono':/Str/.test(dg)?'str':'dmg']);
    L.push([reach?`Reach ${reach}: ${reach} point${reach>1?'s':''} off your target number against someone with no reach.`:'Reach 0: no edge over a bare fist.','reach']);
    L.push([concealSentence(con),'conceal']);
  } else if(/^armor:/.test(k)){const it=(typeof GEARDB!=='undefined'&&GEARDB[k])||{}, st=String(it.s||''); let b=null,i=null,kd=null;
    if(typeof ASTAT!=='undefined'&&ASTAT[k]) [b,i,kd]=ASTAT[k];
    else{const m=st.match(/^\s*(\+?\d+)\s*\/\s*(\+?\d+)/), sb=st.match(/^\s*\+(\d+)\s*Ballistic/i), si=st.match(/^\s*\+(\d+)\s*Impact/i);
      if(m){b=m[1]; i=m[2];} if(sb) b='+'+sb[1]; if(si) i='+'+si[1];}
    if(/Military Armor$/.test(k)) kd='mil'; else if(/Helmet$/.test(k)) kd='helmet'; else if(/Riot Shield$/.test(k)) kd='shield'; else if(/Forearm Guards/.test(k)) kd='guard'; else if(/Form-Fitting/.test(k)) kd='form';
    if(b==null&&i==null) return L;
    const top=v=>kd==='helmet'||kd==='shield'||/^\+/.test(String(v)), sg=v=>'+'+String(v).replace('+','');
    if(b!=null&&+String(b).replace('+','')>0) L.push([top(b)?`${sg(b)} Ballistic, added on top of the armor you wear.`:`Ballistic ${b}: comes off the Power of bullets and other fast projectiles before you roll Body.`,'armor']);
    if(i!=null&&+String(i).replace('+','')>0) L.push([kd==='guard'?`${sg(i)} Impact on top of your armor, in melee and unarmed fights only.`:top(i)?`${sg(i)} Impact, added on top of the armor you wear.`:`Impact ${i}: comes off the Power of blows, blades, blasts, gel rounds and (at half) shock weapons.`,'armor']);
    let q=null; try{q=typeof attrNow==='function'?attrNow('quick'):null;}catch(e){}
    const nb=+String(b||0).replace('+','');
    if(kd==='heavy') L.push([`Heavy armor: you lose a Combat Pool die for each point of Ballistic above your Quickness${q?` (with Quickness ${q}, that's ${Math.max(0,nb-q)})`:''}.`,'heavy']);
    if(kd==='mil'){L.push([`Military armor: you lose a Combat Pool die for each 2 points of Ballistic above your Quickness${q?` (with Quickness ${q}, that's ${Math.max(0,Math.floor((nb-q)/2))})`:''}.`,'heavy']); L.push(['Hardened: an attack whose base Power is no higher than the armor\'s rating doesn\'t get through at all.','hardened']);}
    if(kd==='helmet'||kd==='shield') L.push([kd==='helmet'?'A helmet adds on top of the armor you wear.':'At this table a riot shield adds on top of your armor and helmet.','layer']);
    else if(kd==='form') L.push(['Worn on its own: it can\'t be combined with other body armor.','layer']);
    else if(kd!=='guard') L.push(['Pieces of body armor don\'t add together; you wear one, plus a helmet or shield.','layer']);
    if(/Camouflage/.test(k)) L.push(['Camouflage: +4 to the target number of anyone trying to spot you in matching terrain, −2 in the wrong terrain.','camo']);
  }
  return L;}
// named apart from the page's own descHTML(id) (the old one-line descriptions), which shares this scope
function itemDescHTML(k,o){if(!SHD||!LVN||!MODEN) return ''; const old=!(DESCW&&DESCW[k])&&typeof DESC!=='undefined'&&DESC[k], w=(DESCW&&DESCW[k])||(old?{w:old[0],pg:/^p\./.test(old[1])?'core '+old[1]:old[1]}:null), N=numbersFor(k,o);
  if(SHD.item!==k){SHD.item=k; SHD.k=null;}
  if(!w&&!N.length) return '';
  return `<div class="dsc" data-glctx="${HD(k)}">`+
    (w&&w.w?`<p class="dsc-w">${HD(w.w)}</p>`:'')+(w&&w.u?`<p>${HD(w.u)}</p>`:'')+(w&&w.c?`<p class="dsc-c"><b>Keep in mind:</b> ${HD(w.c)}</p>`:'')+
    (N.length?`<h4 class="dsc-h">What the numbers mean</h4><ul class="dsc-n">${N.map(([t,id])=>`<li>${t}${dkq(id)}${dkBox(id)}</li>`).join('')}</ul>`:'')+
    (w&&w.pg?`<span class="pg">In the book: ${HD(w.pg)}</span>`:'')+`</div>`;}
// the ? beside a number opens its rules-key entry right under it; a second press closes it
function descToggle(id){SHD.k=SHD.k===id?null:id;}
