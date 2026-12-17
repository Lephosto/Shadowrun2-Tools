#!/usr/bin/env python3
"""Turns RULES_DECISIONS.md into rules-decisions.html, the page on the site.
Run from anywhere:  python3 dev/mkdecisions.py   (reads ../RULES_DECISIONS.md, writes ../rules-decisions.html)
The Markdown file stays the source: edit it, then run this."""
import html, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'RULES_DECISIONS.md'), encoding='utf8').read().split('\n')

def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    t = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<a href="\2">\1</a>', t)
    return t

out, i, n, toc, count = [], 0, len(src), [], {'B': 0, 'M': 0}
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
title = 'Rules decisions'
while i < n:
    l = src[i]
    if l.startswith('# '):
        title = l[2:].strip(); i += 1
    elif l.startswith('## '):
        h = l[3:].strip(); toc.append((slug(h), h)); out.append(f'<h2 id="{slug(h)}">{inline(h)}</h2>'); i += 1
    elif l.startswith('### '):
        h = l[4:].strip(); out.append(f'<h3>{inline(h)}</h3>'); i += 1
    elif l.startswith('|'):
        rows = []
        while i < n and src[i].startswith('|'):
            rows.append([c.strip() for c in src[i].strip().strip('|').split('|')]); i += 1
        head, body = rows[0], [r for r in rows[2:] if len(r) >= 4]
        out.append('<div class="entries">')
        for r in body:
            code = r[0]; kind = code[:1] if code[:1] in count else 'M'; count[kind] += 1
            m = re.match(r'\*\*(.+?)\*\*\s*(.*)', r[1], re.S)
            name, rest = (m.group(1).rstrip('.'), m.group(2)) if m else ('', r[1])
            out.append(f'<article class="e" id="{html.escape(code)}" data-k="{kind}"><header><a class="code" href="#{html.escape(code)}">{html.escape(code)}</a><h4>{inline(name)}</h4></header>'
                       f'<dl><dt>{inline(head[1])}</dt><dd>{inline(rest)}</dd><dt>{inline(head[2])}</dt><dd class="use">{inline(r[2])}</dd><dt>{inline(head[3])}</dt><dd>{inline(r[3])}</dd></dl></article>')
        out.append('</div>')
    elif re.match(r'\d+\. ', l):
        out.append('<ol>')
        while i < n and re.match(r'\d+\. ', src[i]):
            out.append('<li>' + inline(re.sub(r'^\d+\. ', '', src[i])) + '</li>'); i += 1
        out.append('</ol>')
    elif l.startswith('- '):
        out.append('<ul>')
        while i < n and src[i].startswith('- '):
            out.append('<li>' + inline(src[i][2:]) + '</li>'); i += 1
        out.append('</ul>')
    elif l.strip():
        cls = ' class="upd"' if l.startswith('Last updated') else ''
        out.append(f'<p{cls}>{inline(l)}</p>'); i += 1
    else:
        i += 1

page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rules decisions · Shadowrun 2 Tools</title>
<meta name="description" content="Where the Shadowrun Second Edition books disagree or leave a gap, and which reading the tools use, with book and page.">
<style>
:root{{--bg:#eef1f4;--card:#fbfcfd;--ink:#18202b;--muted:#5c6776;--line:#d3d9e1;--accent:#9c1d58;--use:#f3f6fa}}
@media (prefers-color-scheme:dark){{:root{{--bg:#12161c;--card:#1a2029;--ink:#e3e8ef;--muted:#97a2b1;--line:#2e3744;--accent:#f07aa8;--use:#212936}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}}
main{{max-width:860px;margin:0 auto;padding:32px 16px 64px}}
a{{color:var(--accent)}}h1{{margin:8px 0 4px;font-size:1.75rem}}h2{{margin:40px 0 8px;font-size:1.3rem;scroll-margin-top:84px}}h3{{margin:28px 0 8px;font-size:1.05rem;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}}
p,li{{max-width:72ch}}p.upd{{color:var(--muted);font-size:.9rem}}ol,ul{{padding-left:22px}}li{{margin:4px 0}}
.back{{font-size:.95rem}}
.bar{{position:sticky;top:0;z-index:2;background:var(--bg);padding:10px 0;margin:16px 0 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-bottom:1px solid var(--line)}}
.bar input{{flex:1 1 220px;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit}}
.bar button{{min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit;cursor:pointer}}
.bar button[aria-pressed="true"]{{background:var(--accent);border-color:var(--accent);color:#fff}}
@media (prefers-color-scheme:dark){{.bar button[aria-pressed="true"]{{color:#12161c}}}}
.bar output{{color:var(--muted);font-size:.9rem;flex:1 1 100%}}
nav.toc{{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:.95rem;margin:10px 0 0}}
.e{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:0 0 12px;scroll-margin-top:84px}}
.e:target{{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}}
.e header{{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}}.e h4{{margin:0;font-size:1.05rem}}
.code{{font:600 .85rem ui-monospace,SFMono-Regular,Menlo,monospace;text-decoration:none;border:1px solid var(--line);border-radius:6px;padding:1px 7px;white-space:nowrap}}
dl{{margin:10px 0 0}}dt{{font-size:.72rem;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin-top:10px}}dd{{margin:2px 0 0}}
dd.use{{background:var(--use);border-left:3px solid var(--accent);border-radius:0 8px 8px 0;padding:6px 10px}}
code{{font:.9em ui-monospace,SFMono-Regular,Menlo,monospace}}
[hidden]{{display:none!important}}footer{{margin-top:40px;color:var(--muted);font-size:.8125rem}}
</style></head><body><main>
<a class="back" href="index.html">← Shadowrun 2nd Edition Tools</a>
<h1>{html.escape(title)}</h1>
<nav class="toc" aria-label="On this page">{''.join(f'<a href="#{s}">{html.escape(h)}</a>' for s, h in toc)}</nav>
<div class="bar"><input id="q" type="search" placeholder="Search: a rule, a book, a page, a code like M-12" aria-label="Search the decisions">
<button type="button" data-k="" aria-pressed="true">All {count['B'] + count['M']}</button><button type="button" data-k="B" aria-pressed="false">Conflicts in print {count['B']}</button><button type="button" data-k="M" aria-pressed="false">Unclear or silent {count['M']}</button>
<output id="n" aria-live="polite"></output></div>
{chr(10).join(out)}
<footer>Unofficial fan tools. No book text is copied here; page references point to the FASA sourcebooks. This page is made from <a href="https://github.com/Lephosto/Shadowrun2-Tools/blob/main/RULES_DECISIONS.md">RULES_DECISIONS.md</a>.</footer>
</main>
<script>
(function(){{var q=document.getElementById('q'),n=document.getElementById('n'),es=[].slice.call(document.querySelectorAll('.e')),k='';
function run(){{var t=q.value.trim().toLowerCase(),c=0;es.forEach(function(e){{var ok=(!k||e.dataset.k===k)&&(!t||e.textContent.toLowerCase().indexOf(t)>=0);e.hidden=!ok;if(ok)c++;}});
 [].forEach.call(document.querySelectorAll('.entries'),function(d){{var any=d.querySelector('.e:not([hidden])');d.hidden=!any;var h=d.previousElementSibling;while(h&&h.tagName==='P')h=h.previousElementSibling;if(h&&h.tagName==='H3')h.hidden=!any;}});
 n.textContent=(t||k)?c+' of '+es.length+' shown':'';}}
q.addEventListener('input',run);
[].forEach.call(document.querySelectorAll('.bar button'),function(b){{b.addEventListener('click',function(){{k=b.dataset.k;[].forEach.call(document.querySelectorAll('.bar button'),function(x){{x.setAttribute('aria-pressed',x===b?'true':'false');}});run();}});}});
}})();
</script>
</body></html>
'''
open(os.path.join(ROOT, 'rules-decisions.html'), 'w', encoding='utf8').write(page)
print('wrote rules-decisions.html:', count, 'entries')
