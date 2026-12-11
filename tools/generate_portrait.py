from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter, binary_fill_holes, label
from pathlib import Path
import base64
import argparse
parser=argparse.ArgumentParser(description="Generate photo-derived portrait point data. Crop parameters are tuned to the supplied portrait.")
parser.add_argument("photo",type=Path)
args=parser.parse_args()
root=Path(__file__).resolve().parent.parent
im=Image.open(args.photo).convert('RGB')
a=np.asarray(im.resize((1101,1376)),dtype=np.float32)/255
# Crop head and upper neck; omit shirt and original background.
a=a[15:815,195:785]; h,w=a.shape[:2]; yy,xx=np.mgrid[:h,:w]; lum=a@np.array([.2126,.7152,.0722]); sat=a.max(2)-a.min(2)
fg=~((lum>.86)&(sat<.13)); fg=binary_fill_holes(fg); lab,n=label(fg); counts=np.bincount(lab.ravel()); counts[0]=0; fg=lab==counts.argmax()
# Neck fades to black; dark hair remains visible via local edge enhancement.
fade=np.clip((800-yy)/105,0,1); contrast=np.abs(lum-gaussian_filter(lum,3)); tone=np.clip(.07+1.32*(lum-.16)+2.3*(lum-gaussian_filter(lum,12))+contrast*1.0,.045,1)*fade
weights=fg*(.6+.4*fade)*(1+contrast*2); rng=np.random.default_rng(220); flat=rng.choice(h*w,24000,replace=False,p=(weights/weights.sum()).ravel()); y,x=np.unravel_index(flat,(h,w)); X=(x+rng.uniform(-.5,.5,len(x))-(w/2))/390; Y=(y+rng.uniform(-.5,.5,len(y))-h*.49)/390
# A shallow relief derived from frontal geometry, not reconstructed 3D anatomy.
Z=.22*np.sqrt(np.maximum(0,1-(X/.76)**2-(Y/1.2)**2))+.12*np.exp(-((X+.01)/.15)**2-((Y-.22)/.26)**2)+.04*(lum[y,x]-.5)
# Undo front-view perspective to maintain the photo's original proportions.
X*= (3.5-Z)/3.5; Y*= (3.5-Z)/3.5
p=np.stack([X,Y,Z,rng.uniform(.35,1,len(x)),tone[y,x]],axis=1).astype('<f4')
b64=base64.b64encode(p.tobytes()).decode()
(root/'portrait.js').write_text('// Photo-derived point cloud, 24,000 samples; no original photograph bundled.\nconst encoded="'+b64+'";\nconst bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));\nconst data=new Float32Array(bytes.buffer);\nexport function portraitPoints(n){if(n>data.length/5)throw new RangeError("Portrait capacity exceeded");return Array.from({length:n},(_,i)=>Array.from(data.subarray(i*5,i*5+5)));}\n')
print('foreground',fg.sum(),'points',len(p),'tone',p[:,4].min(),p[:,4].max())
