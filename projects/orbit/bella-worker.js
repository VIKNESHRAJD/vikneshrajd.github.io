// Load synthesis only after a visitor requests narration.
import {KokoroTTS} from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';
const engine=KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
  device:'wasm',dtype:'q8'
});
self.onmessage=async ({data})=>{
  try{
    const result=await (await engine).generate(data,{voice:'af_bella',speed:.96});
    self.postMessage(result.toBlob());
  }catch{self.postMessage(null)}
};
