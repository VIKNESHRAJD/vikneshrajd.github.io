#!/usr/bin/env python3
"""Generate consistent, local neural narration. Run from any directory."""
import argparse, json, os, tempfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/'
CACHE = Path.home() / '.cache' / 'vikneshraj-portfolio' / 'kokoro-v1.0'

def download(name):
    CACHE.mkdir(parents=True, exist_ok=True)
    dest = CACHE / name
    if dest.is_file() and dest.stat().st_size > 100000:
        return dest
    print(f'Downloading {name} ...', flush=True)
    tmp = dest.with_suffix(dest.suffix + '.part')
    try:
        urllib.request.urlretrieve(BASE + name, tmp)
        if tmp.stat().st_size < 100000:
            raise RuntimeError(f'Incomplete model download: {name}')
        tmp.replace(dest)
    finally:
        tmp.unlink(missing_ok=True)
    return dest

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--voice', default='am_puck', help='Kokoro voice ID (af_heart, af_bella, af_nicole, am_michael, etc.)')
    parser.add_argument('--speed', type=float, default=.92)
    parser.add_argument('--chapter', type=int, choices=range(1,6), help='Regenerate only the selected cinematic chapter.')
    parser.add_argument('--sample', action='store_true', help='Generate only a sample outside the website, for auditioning.')
    parser.add_argument('--lang', default='en-us')
    args = parser.parse_args()
    if not .6 <= args.speed <= 1.3:
        parser.error('Choose speed between .6 and 1.3')
    from kokoro_onnx import Kokoro
    import numpy as np
    import soundfile as sf
    model = Kokoro(str(download('kokoro-v1.0.onnx')), str(download('voices-v1.0.bin')))
    lines = json.loads((ROOT/'tools'/'narration.json').read_text())
    assert len(lines)==5
    def make(line, dest):
        # Pronounce acronyms and allow a brief silence at scene boundaries.
        line = line.replace('LLM', 'L L M').replace('MBA', 'M B A').replace('DataPilot AI', 'Data Pilot A I').replace('Vikneshraj D.', 'Vikneshraj D. ')
        samples, sr = model.create(line, voice=args.voice, speed=args.speed, lang=args.lang)
        samples = np.asarray(samples, dtype=np.float32).reshape(-1)
        if len(samples)==0 or not np.isfinite(samples).all():
            raise RuntimeError('Invalid synthesized audio')
        peak=float(np.max(np.abs(samples)))
        if peak>0: samples=samples*(.82/peak)
        samples=np.concatenate([np.zeros(int(sr*.20),dtype=np.float32),samples,np.zeros(int(sr*.35),dtype=np.float32)])
        sf.write(dest, samples, sr, subtype='PCM_16')
        print(f'{dest.name}: {len(samples)/sr:.1f} seconds')
    if args.sample:
        dest=CACHE/f'sample-{args.voice}.wav'
        make(lines[(args.chapter or 1)-1],dest)
        print(f'Listen: open "{dest}"')
        return
    audio=ROOT/'audio'; audio.mkdir(exist_ok=True)
    # Generate all chapters before replacing any existing narration.
    with tempfile.TemporaryDirectory(dir=audio) as directory:
        tmp=Path(directory)
        for i,line in enumerate(lines,1):
            if args.chapter is None or i==args.chapter: make(line,tmp/f'chapter-{i:02d}.wav')
        for f in tmp.glob('*.wav'): os.replace(f,audio/f.name)
    print('Narration ready. Reload the portfolio and play the cinematic intro.')

if __name__=='__main__': main()
