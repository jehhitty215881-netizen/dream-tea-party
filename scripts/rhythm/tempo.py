import librosa,numpy as np,glob,sys,os
from scipy.ndimage import gaussian_filter1d as gf
hop=256
def oenv(y,sr):
    S=np.abs(librosa.stft(y,n_fft=1024,hop_length=hop)); fr=librosa.fft_frequencies(sr=sr,n_fft=1024)
    def fl(a,b): X=np.log1p(20*S[(fr>=a)&(fr<b)]); d=np.r_[0,np.maximum(0,X[:,1:]-X[:,:-1]).mean(0)]; return d/d.std()
    return fl(30,150)+fl(150,2500)+.7*fl(6000,14000)
if __name__=='__main__':
    for f in sorted(glob.glob('../../audio/*.mp3')):
        y,sr=librosa.load(f,sr=44100,mono=True); e=oenv(y,sr); e=e-gf(e,60); fps=sr/hop; n=len(e)
        ac=np.correlate(e[:n],e[:n],'full')[n-1:] if n<40000 else np.fft.irfft(np.abs(np.fft.rfft(e,2*n))**2)[:n]; ac/=ac[0]
        # 用多個倍數加總找拍速
        b=np.arange(70,181,.05); sc=[]
        for x in b:
            L=60/x*fps; sc.append(np.mean([np.interp(L*k,np.arange(n),ac) for k in(1,2,4,8,16)])+.5*np.mean([np.interp(L*k/2,np.arange(n),ac) for k in(1,3,5)]))
        sc=np.array(sc); top=[]
        for i in np.argsort(-sc):
            if all(abs(b[i]-t[0])>3 for t in top): top.append((round(float(b[i]),2),round(float(sc[i]),2)))
            if len(top)==4: break
        r=librosa.feature.rms(y=y,hop_length=2048)[0]
        print(os.path.basename(f).split('.')[0].ljust(16),round(len(y)/sr),'s',top,'能量變化',round(float(r.std()/r.mean()),2),flush=True)
