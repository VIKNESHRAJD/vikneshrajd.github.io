#!/usr/bin/env python3
"""Offline structural validation. Does not test browser or neural inference."""
from pathlib import Path
from html.parser import HTMLParser
import json, re, subprocess, shutil, ast
ROOT=Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self): super().__init__(); self.ids=[];self.assets=[];self.anchors=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if len(a)!=len(attrs):raise AssertionError(f'Duplicate attribute: {tag}')
        if 'id' in a:self.ids.append(a['id'])
        if tag=='script' and 'src' in a:self.assets.append(a['src'])
        if tag=='link' and a.get('rel') in ('stylesheet','icon'):self.assets.append(a['href'])
        if tag=='a' and a.get('href','').startswith('#'):self.anchors.append(a['href'][1:])
p=Page();p.feed((ROOT/'index.html').read_text())
assert len(set(p.ids))==len(p.ids),'Duplicate IDs'
for asset in p.assets:assert (ROOT/asset.split('?')[0]).is_file(),asset
for anchor in p.anchors:assert anchor in p.ids,anchor
for f in ROOT.glob('*.js'):
    for dep in re.findall(r"^import .*? from ['\"](\./[^'\"]+)['\"]",f.read_text(),re.M):assert (ROOT/dep.split('?')[0]).is_file(),dep
    if shutil.which('node'):subprocess.run(['node','--check','--input-type=module'],input=f.read_bytes(),check=True,capture_output=True)
for f in (ROOT/'tools').glob('*.py'):ast.parse(f.read_text(),filename=str(f))
knowledge=json.loads((ROOT/'knowledge.js').read_text().split('=',1)[1].strip().removesuffix(';'));assert len({r['id'] for r in knowledge})==len(knowledge)
for n in ('favicon.svg','social-card.png','robots.txt','sitemap.xml','.nojekyll'):assert (ROOT/n).is_file(),n
print(f'PASS: {len(p.ids)} unique HTML IDs, local assets and imports, anchors, Python syntax, {len(knowledge)} knowledge records and SEO files.')
print('JavaScript syntax: '+('passed' if shutil.which('node') else 'skipped (Node not installed)'))
clips=[ROOT/'audio'/f'chapter-{i:02d}.wav' for i in range(1,6)]
print(f'Cinematic WAVs: {sum(f.is_file() for f in clips)}/5; assistant manifest: {"present" if (ROOT/"audio/assistant/manifest.json").is_file() else "missing"}. Missing audio is expected in the upgrade archive.')
# V3.1: validate all showcase pages, images, relative navigation and fragment targets.
from urllib.parse import urlsplit, unquote
class ShowcasePage(HTMLParser):
    def __init__(self): super().__init__();self.ids=[];self.refs=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        for key in ('href','src'):
            if key in a and tag in ('a','link','script','img'):self.refs.append(a[key])
pages={}
for f in [ROOT/'thank-you.html',ROOT/'contact.html',ROOT/'index.html',ROOT/'intelligence.html',ROOT/'immersive.html',*(ROOT/'projects').glob('*.html'),*(ROOT/'research').glob('*.html')]:
    p=ShowcasePage();p.feed(f.read_text());assert len(set(p.ids))==len(p.ids),f;pages[f.resolve()]=p
for f,p in pages.items():
    for ref in p.refs:
        u=urlsplit(ref)
        if u.scheme or u.netloc:continue
        target=(f.parent/unquote(u.path)).resolve() if u.path else f
        if target.is_dir():target=target/'index.html'
        assert target.is_file(),(f,ref)
        if u.fragment and target in pages:assert u.fragment in pages[target].ids,(f,ref)
assert len(pages)==19
print('PASS: 7 project case studies, project directory, 6 research pages, home page, intelligence observatory, immersive laboratory, local page links, fragments and images.')
