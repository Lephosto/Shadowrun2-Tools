// Legality for the Builder's shop, worked out by the Gear Locker's own code so the two tools always agree (2026-11-29, the player:
// "legal, illegal and so forth"). The Locker places each item by the restricted-item categories (Shadowtech p. 103–104) in
// gear/template.html (subtype, LEGAL_LV, LCAT, LPERMIT, lg, legalOf, legalLv). This script slices those pieces out of the template,
// runs them over gear_data.json (the Builder's items, written by extract.js earlier in the build) and writes builder2/legal.json:
// { "<item key>": [best level, level at the lowest rating, category code, judgment call] } for every item that isn't plain legal.
// Levels: 0 legal, 1 permit, 2 restricted, 3 illegal.
const fs=require('fs'), vm=require('vm'), path=require('path');
const root=path.join(__dirname,'..');
const T=fs.readFileSync(path.join(root,'gear/template.html'),'utf8').split('\n');
const line=re=>{const i=T.findIndex(l=>re.test(l)); if(i<0) throw new Error('not found in gear/template.html: '+re); return i;};
const one=name=>T[line(new RegExp('^const '+name+'='))];
const span=(from,to)=>T.slice(line(from),line(to)).join('\n');
const code=[one('WTYPE'),one('VR2KIND'),one('DRONE_RE'),one('VSHORT'),
  span(/^function subtype\(i\)\{/,/^ITEMS\.forEach\(i=>\{/),
  span(/^const LEGAL_LV=/,/^function legalShows/)].join('\n')+'\n;this.subtype=subtype; this.legalOf=legalOf; this.legalLv=legalLv; this.LEGAL_LV=LEGAL_LV;';
const ctx={}; vm.createContext(ctx); vm.runInContext(code,ctx);
const data=JSON.parse(fs.readFileSync(path.join(root,'gear_data.json'),'utf8'));
const out={}; let n=0;
for(const i of data.items){
  i._={sub:ctx.subtype(i)};
  const best=ctx.legalLv(i), L=ctx.legalOf(i), at=L?ctx.LEGAL_LV[L.lv][0]:0;
  if(best||at||L){out[i.id]=[best,at,L&&L.code||null,L&&L.gm?1:0]; n++;}
}
fs.writeFileSync(path.join(__dirname,'legal.json'),JSON.stringify(out));
console.log(`legal.json: ${n} of ${data.items.length} items need paperwork or are banned`);
