# 一拍裡面哪些細分位置有聲音:確認是 4 等分還是 3 等分
import librosa,numpy as np,glob
from tempo import oenv
import sys
for k in sys.argv[1:]:
    y,sr=librosa.load(glob.glob(f'../../audio/{k}.*.mp3')[0],sr=44100); y=np.tile(y,3 if k=='fever' else 1); e=oenv(y,sr); fps=sr/256; g=np.load(f'w/{k}.npy'); w=int(.02*fps)
    v=lambda t:np.mean([e[max(0,int(x*fps)-w+1):int(x*fps)+w+2].max(initial=0) for x in t if x*fps<len(e)-5 and x>0]); q=g[1::2]; d=np.diff(q); q=q[:-1]
    print(k.ljust(13),{n:round(float(v(q+d*f)),2) for n,f in(('0',0),('1/6',1/6),('1/4',.25),('1/3',1/3),('1/2',.5),('2/3',2/3),('3/4',.75),('5/6',5/6))})
