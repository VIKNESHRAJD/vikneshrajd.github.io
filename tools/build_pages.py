#!/usr/bin/env python3
"""Publish only known web assets; never copy virtualenvs, models or source tools."""
from pathlib import Path
import shutil
from intelligence import collect, atomic
ROOT=Path(__file__).resolve().parents[1]
atomic(ROOT/'intelligence-data.json',collect(ROOT))
if not (ROOT/'vendor/contact-phone.mjs').is_file():raise SystemExit('Run npm install in visitor-backend and node tools/prepare_contact_phone.mjs first.')
DEST=ROOT/'_site'
if DEST.exists():shutil.rmtree(DEST)
DEST.mkdir()
allowed={'.html','.css','.js','.mjs','.json','.svg','.png','.jpg','.jpeg','.webp','.ico','.wav','.mp3','.ogg','.m4a','.txt','.xml','.woff2','.woff','.bib'}
root_assets='vr-refinement.css vr-refinement-stars.js vr-refinement.js showcase.html showcase.css showcase.mjs showcase-models.mjs showcase-resume.txt showcase-resume.pdf vr-design-public.css vr-appearance.js contact-premium.css contact-validation.mjs public-refine.css thank-you.html gift.js gift.css gift-messages.mjs contact.html contact.js visitor.js visitor.css visitor-config.js index.html style.css app.js assistant.js multilingual.js tamil-data.js experience.js graphics.js github-sync.js knowledge.js portrait.js research.css research.js scene-geometry.js showcases.css showcases.js universe.js voice.js favicon.svg robots.txt sitemap.xml social-card.png github-data.json .nojekyll CNAME scroll-story.js scroll-story.css vr-opening.js vr-opening.css public-ai-config.js twin-context.mjs immersive.html immersive.css immersive.js immersive-model.mjs intelligence.html intelligence.css intelligence.js intelligence-data.json'.split()
for name in root_assets:
    path=ROOT/name
    if path.is_file() and not path.is_symlink():shutil.copy2(path,DEST/path.name)
for folder in ('projects','research','audio','vendor'):
    for path in (ROOT/folder).rglob('*'):
        rel=path.relative_to(ROOT)
        if path.is_symlink() or not path.is_file() or path.suffix not in allowed or any(p.startswith('.') for p in rel.parts):continue
        if folder=='audio' and not (len(rel.parts)==2 and path.name in {f'chapter-{i:02d}.wav' for i in range(1,6)} or len(rel.parts)==3 and rel.parts[1]=='assistant' and (path.suffix=='.wav' or path.name=='manifest.json')):continue
        if folder=='vendor' and path.suffix not in ('.js','.mjs'):continue
        dest=DEST/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(path,dest)
print(f'Prepared {sum(p.is_file() for p in DEST.rglob("*"))} public website files.')
