"""Local, cached Kokoro model; no downloads during an HTTP request."""
import io
import re
from generate_narration import CACHE

class NeuralVoice:
    def __init__(self, voice='af_bella', speed=.92):
        self.voice=voice
        self.speed=speed
        self.model=None

    def load(self):
        if self.model is None:
            from kokoro_onnx import Kokoro
            model, voices = CACHE/'kokoro-v1.0.onnx', CACHE/'voices-v1.0.bin'
            if not model.is_file() or not voices.is_file():
                raise RuntimeError('Generate narration first to download the Kokoro model')
            self.model=Kokoro(str(model),str(voices))
        return self.model

    def wav(self,text):
        import numpy as np
        import soundfile as sf
        text=re.sub(r'\[[A-Z]\d+\]', '', text)
        text=re.sub(r'[*`#_]', '', text).replace('•','; ')
        text=re.sub(r'https?://\S+', ' website ', text)
        for old,new in [('DataPilot AI','Data Pilot A I'),('LLMs','L L Ms'),('MBA','M B A'),('CNN','C N N'),('HMM','H M M'),('GRU','G R U'),('LSTM','L S T M'),('DNA','D N A'),('RAG','R A G')]:
            text=text.replace(old,new)
        samples,sr=self.load().create(text,voice=self.voice,speed=self.speed,lang='en-gb' if self.voice.startswith('bm_') else 'en-us')
        samples=np.asarray(samples,dtype=np.float32).reshape(-1)
        if not len(samples) or not np.isfinite(samples).all(): raise ValueError('Invalid generated audio')
        peak=float(np.max(np.abs(samples)))
        if peak>0:samples*=.82/peak
        output=io.BytesIO();sf.write(output,samples,sr,format='WAV',subtype='PCM_16');return output.getvalue()
