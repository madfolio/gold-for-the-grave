"""Render the repository's original Markdown documents as static, dependency-free web pages."""
from pathlib import Path
import re, html
ROOT=Path(__file__).resolve().parent.parent
DOCS=[ROOT/'players/briefing.md',*(ROOT/'dm').glob('*.md'),ROOT/'maps/battlefields.md']
def inline(s):
    # Escape all document text first; only the following known Markdown constructs become HTML.
    s=html.escape(s,quote=True)
    def link(m):
        label,href=m.groups()
        if href.endswith('.md'): href=href[:-3]+'.html'
        return f'<a href="{href}">{label}</a>'
    s=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',link,s)
    s=re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
    s=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',s)
    s=re.sub(r'(?<!\*)\*([^*]+)\*(?!\*)',r'<em>\1</em>',s)
    return s
def cells(line):return [c.strip() for c in line.strip().strip('|').split('|')]
def table_separator(line):return bool(re.match(r'^\s*\|?\s*:?-{3,}',line))
def render(md):
    lines=md.splitlines();out=[];i=0
    while i<len(lines):
        line=lines[i]
        if not line.strip():i+=1;continue
        match=re.fullmatch(r'\[!\[([^\]]+)\]\(([^)]+)\)\]\(([^)]+)\)',line)
        if match:
            alt,src,href=map(lambda v:html.escape(v,quote=True),match.groups())
            out.append(f'<p><a href="{href}" target="_blank" rel="noopener"><img src="{src}" alt="{alt}" style="width:100%;height:auto" /></a></p>')
            i+=1;continue
        if line.startswith('```'):
            i+=1;code=[]
            while i<len(lines) and not lines[i].startswith('```'):code.append(lines[i]);i+=1
            i+=1;out.append('<pre><code>'+html.escape('\n'.join(code))+'</code></pre>');continue
        if re.match(r'^#{1,6} ',line):
            n=len(line)-len(line.lstrip('#'));out.append(f'<h{n}>'+inline(line[n+1:])+f'</h{n}>');i+=1;continue
        if line.strip()=='---':out.append('<hr>');i+=1;continue
        if line.startswith('|') and i+1<len(lines) and table_separator(lines[i+1]):
            head=cells(line);i+=2;rows=[]
            while i<len(lines) and lines[i].startswith('|'):rows.append(cells(lines[i]));i+=1
            out.append('<div class="table-scroll"><table><thead><tr>'+''.join('<th scope="col">'+inline(c)+'</th>' for c in head)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+inline(c)+'</td>' for c in r)+'</tr>' for r in rows)+'</tbody></table></div>');continue
        if line.startswith('>'):
            quote=[]
            while i<len(lines) and lines[i].startswith('>'):quote.append(lines[i].lstrip('>').strip());i+=1
            parts='\n'.join(quote).split('\n\n');out.append('<blockquote>'+''.join('<p>'+inline(p.replace('\n',' '))+'</p>' for p in parts if p.strip())+'</blockquote>');continue
        if re.match(r'^\s*(?:[-*] |\d+\. )',line):
            ordered=bool(re.match(r'^\s*\d+\. ',line));tag='ol' if ordered else 'ul';items=[]
            while i<len(lines) and bool(re.match(r'^\s*(?:\d+\. )' if ordered else r'^\s*[-*] ',lines[i])):
                items.append(re.sub(r'^\s*(?:[-*] |\d+\. )','',lines[i]));i+=1
            out.append(f'<{tag}>'+''.join('<li>'+inline(t)+'</li>' for t in items)+f'</{tag}>');continue
        para=[line];i+=1
        while i<len(lines) and lines[i].strip() and not re.match(r'^(?:#{1,6} |>|\|\s*|```|---\s*$|\s*[-*] |\s*\d+\. )',lines[i]):
            para.append(lines[i]);i+=1
        out.append('<p>'+inline(' '.join(para))+'</p>')
    return '\n'.join(out)
for src in DOCS:
    text=src.read_text();title=text.splitlines()[0].lstrip('# ')
    dm=src.parent.name!='players'
    nav='<a href="../dm/">DM panel</a><a href="../dm/adventure.html">Adventure</a><a href="../dm/run-sheet.html">Quick sheet</a>' if dm else '<a href="../players/characters.html">Characters</a><a href="../players/clock.html">Countdown</a>'
    page=f'''<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)} — Gold for the Grave</title><link rel="stylesheet" href="../style.css"></head>
<body><header class="wrap nav"><a class="brand" href="../">Gold for the Grave</a><nav aria-label="Navigation">{nav}</nav></header>
<main class="narrow doc">{render(text)}</main><footer class="wrap footer"><a href="../">Adventure home</a><span>{'DM material — spoilers' if dm else 'Player briefing'}</span></footer></body></html>'''
    src.with_suffix('.html').write_text(page)
    print(src.with_suffix('.html').relative_to(ROOT))
