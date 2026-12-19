#!/usr/bin/env python3
"""Prepare public-site narration clips for all knowledge records and standard replies."""
import argparse, ast, html, re
import json
import tempfile
from pathlib import Path
from voice_engine import NeuralVoice
from generate_narration import ROOT, download

UNKNOWN='I don’t have a matching source in the portfolio. Ask about Vikneshraj’s projects, academic background, technical skills, conferences or collaboration.'
UNVERIFIED='The public portfolio does not establish a verified value for that question. I can describe the listed project methods, status and research objectives, but will not invent results or personal details.'

def records():
    docs=json.loads((ROOT/'knowledge.js').read_text().split('=',1)[1].strip().removesuffix(';'))
    clips=[{'text':d['title']+'\n'+d['text'],'file':d['id'].lower()+'.wav'} for d in docs]
    projects=[d for d in docs if d['id'].startswith('P')]
    overview='Selected projects:\n'+'\n'.join('• '+d['title']+' — '+(d['text'].split(' Status:',1)[1].split('. Technologies:',1)[0].strip() if ' Status:' in d['text'] else 'undefined') for d in projects)
    for folder in ('projects','research'):
        for path in sorted((ROOT/folder).glob('*.html')):
            match=re.search(r'<p class="case-description">(.*?)</p>',path.read_text(),re.S)
            if match:
                text=html.unescape(re.sub('<[^>]+>','',match[1])).strip()
                clips.append({'text':text,'file':f'{folder}-{path.stem}.wav'})
    phrases=ast.literal_eval((ROOT/'gift-messages.mjs').read_text().split('Object.freeze(',1)[1].split(');',1)[0])
    clips.extend({'text':'Danke! '+phrase,'file':f'danke-{i}.wav'} for i,phrase in enumerate(phrases))
    return clips+[{'text':overview,'file':'projects.wav'},{'text':UNKNOWN,'file':'unknown.wav'},{'text':UNVERIFIED,'file':'unverified.wav'}]

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--voice',default='af_bella');p.add_argument('--speed',type=float,default=.92);a=p.parse_args()
    if a.voice!='af_bella' or not .6<=a.speed<=1.3:p.error('Choose af_bella and speed .6–1.3')
    download('kokoro-v1.0.onnx');download('voices-v1.0.bin')
    engine=NeuralVoice(a.voice,a.speed);clips=records();dest=ROOT/'audio'/'assistant';dest.mkdir(parents=True,exist_ok=True)
    # Preserve existing files until every new clip has been generated.
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        tmp=Path(tmp)
        for c in clips:
            (tmp/c['file']).write_bytes(engine.wav(c['text']));print('Generated',c['file'],flush=True)
        (tmp/'manifest.json').write_text(json.dumps({'version':1,'voice':a.voice,'speed':a.speed,'clips':clips},ensure_ascii=False,indent=2))
        for c in clips:(tmp/c['file']).replace(dest/c['file'])
        (tmp/'manifest.json').replace(dest/'manifest.json')
    print(f'Prepared {len(clips)} public clips in {dest}. Cinematic narration is unchanged.')
if __name__=='__main__':main()
