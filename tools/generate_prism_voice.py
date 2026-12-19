from generate_assistant_voice import records
from generate_narration import ROOT, download
from voice_engine import NeuralVoice
import tempfile
from pathlib import Path

def main():
    download('kokoro-v1.0.onnx'); download('voices-v1.0.bin')
    engine=NeuralVoice('af_bella',.92)
    dest=ROOT/'audio'/'assistant'
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        clips=[c for c in records() if c['file'].startswith('danke-')]
        for c in clips:
            path=Path(tmp)/c['file'];path.write_bytes(engine.wav(c['text'].replace('Danke!', 'Dahn kuh!',1)));print(path.name,flush=True)
        for c in clips:(Path(tmp)/c['file']).replace(dest/c['file'])
if __name__=='__main__':main()
