#!/usr/bin/env python3
"""Make SR2_Runner_Builder_2.html (the redesigned Runner Builder) from SR2_Runner_Builder.html.
Adds three modes (Build / Game night / After the session), a pinned budget strip and checklist drawer.
The new code goes inside the Builder's own script (so it reads S and the rules helpers, and is kept in
'builder with character' exports) and its CSS inside the Builder's own style. Run from the scratchpad folder."""
import sys
s=open('SR2_Runner_Builder.html').read()
js=open('builder2/b2ui.js').read()+'\n'+open('builder2/b2steps.js').read(); css=open('builder2/b2ui.css').read()+'\n'+open('builder2/b2steps.css').read()  # Phase 4: the Build tab in steps
mjs=open('builder2/b2market.js').read()  # the Marketplace tab (2026-11-23), with the Gear Locker's Availability and Street Index table
if mjs.count('/*AVAIL*/{}')!=1: sys.exit('b2market.js: AVAIL placeholder not found once')
js+='\n'+mjs.replace('/*AVAIL*/{}',open('gear/avail_data.json').read().strip()); css+='\n'+open('builder2/b2market.css').read()
js+='\n'+open('builder2/b2prog.js').read(); css+='\n'+open('builder2/b2prog.css').read()  # the Progression tab (2026-12-04): every Good Karma spend in one place
js+='\n'+open('builder2/b2item.js').read(); css+='\n'+open('builder2/b2item.css').read()
js+='\n'+open('builder2/b2work.js').read(); css+='\n'+open('builder2/b2work.css').read()
js+='\n'+open('builder2/b2wallet.js').read(); css+='\n'+open('builder2/b2wallet.css').read(); js+='\n'+open('builder2/b2check.js').read(); css+='\n'+open('builder2/b2check.css').read()  # Nuyen and Karma quick fixes and their log (2026-12-05)  # the Workshop tab (2026-12-04): fit, swap and remove parts on what the runner owns  # one home for each item, stage 1: decks (2026-11-24)
import os as _os
# Gear shop prototype (walkthrough item 17): only the preview builds, SHOP=A (docked) or SHOP=B (wide); normal builds leave it out
_SHOP=_os.environ.get('SHOP','B')  # Shop A retired 2026-11-28; B is the Builder's gear shop
if _SHOP in ('A','B'):
    # plain-words descriptions (2026-11-28): the write-ups and rules key from builder2/desc, then the code that shows them
    import json as _json, glob as _glob
    _K=_json.load(open('builder2/desc/key.json')); _W={}
    for _f in sorted(_glob.glob('builder2/desc/*.json')):
        if not _f.endswith('key.json'): _W.update(_json.load(open(_f)))
    # spell facts for the spell filters and row summaries (2026-11-29): range, area, damage, what it hits
    _FX={k:v for k,v in _json.load(open('builder2/spellfx.json')).items() if not k.startswith('_')}
    # legality per item, worked out by the Gear Locker's own code (builder2/mklegal.js; Shadowtech p. 103-104) so both tools agree
    import subprocess as _sp; _sp.run(['node','builder2/mklegal.js'],check=True,stdout=_sp.DEVNULL)
    _LG=_json.load(open('builder2/legal.json'))
    js+='\nvar DESCKEY='+_json.dumps(_K,ensure_ascii=False)+';\nvar DESCW='+_json.dumps(_W,ensure_ascii=False)+';\nvar SPELLFX='+_json.dumps(_FX,ensure_ascii=False)+';\nvar LEGALMAP='+_json.dumps(_LG,ensure_ascii=False)+';\n'+open('builder2/b2desc.js').read()
    js+='\n'+open('builder2/b2shop.js').read().replace('/*SHOPMODE*/',_SHOP); css+='\n'+open('builder2/b2shop.css').read()
end='\n})();\n</script>'
if s.count(end)!=1: sys.exit('builder script end not found once')
s=s.replace(end,'\n/*@b2*/\n'+js+'\n/*@end:b2*/'+end)
st='<style id="appCss">'
if s.count(st)!=1: sys.exit('appCss not found once')
i=s.index(st); j=s.index('</style>',i)
s=s[:j]+'\n/*@b2css*/\n'+css+'\n/*@end:b2css*/\n'+s[j:]
s=s.replace('<title>SR2 Runner Builder</title>','<title>SR2 Runner Builder</title>',1)
open('SR2_Runner_Builder_2.html','w').write(s)
print('SR2_Runner_Builder_2.html', len(s))
