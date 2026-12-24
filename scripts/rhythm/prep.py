# 任何一首歌 → 8 分格線 w/<key>.npy,index ≡ 1 (mod 8) 是小節第一拍
import librosa,numpy as np,glob,sys
from scipy.ndimage import gaussian_filter1d as gf
hop=256; A='../../audio/'
TILE={'fever':3}   # 太短的循環曲接成 3 遍
def go(key,bpm,M=8):
    f=glob.glob(A+key+'.*.mp3')[0]; y,sr=librosa.load(f,sr=44100,mono=True); y=np.tile(y,TILE.get(key,1))
    S=np.abs(librosa.stft(y,n_fft=1024,hop_length=hop)); fr=librosa.fft_frequencies(sr=sr,n_fft=1024)
    def fl(a,b): X=np.log1p(20*S[(fr>=a)&(fr<b)]); d=np.r_[0,np.maximum(0,X[:,1:]-X[:,:-1]).mean(0)]; return d/d.std()
    k,m,h=fl(30,150),fl(150,2500),fl(6000,14000); mix=k+m+.7*h; t=np.arange(len(mix))*hop/sr
    b8=librosa.beat.beat_track(onset_envelope=mix,sr=sr,hop_length=hop,bpm=bpm*2,tightness=800,units='time',trim=False)[1]
    i=np.arange(len(b8)); pf=np.polyfit(i,b8,1); g=gf(b8-np.polyval(pf,i),6)+np.polyval(pf,i)
    pk=librosa.onset.onset_detect(onset_envelope=mix,sr=sr,hop_length=hop,units='time',backtrack=False,delta=.25)
    near=lambda x,w:(lambda q:q[np.argmin(abs(q-x))]-x if len(q) else np.nan)(pk[np.abs(pk-x)<w])
    for _ in range(5): g=g+gf(np.nan_to_num(np.array([near(x,.05) for x in g])),4)
    d=np.array([near(x,.08) for x in g]); iv=np.diff(gf(g,4))
    val=lambda e,z:np.array([e[max(0,int((x-.03)*sr/hop)):int((x+.04)*sr/hop)+1].max(initial=0) for x in z])
    C=librosa.feature.chroma_cqt(y=y,sr=sr,hop_length=512); ct=np.arange(C.shape[1])*512/sr
    cb=np.array([C[:,(ct>=a)&(ct<b)].mean(1) if ((ct>=a)&(ct<b)).any() else np.zeros(12) for a,b in zip(g[:-1],g[1:])])
    cos=lambda a,b:1-np.dot(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)+1e-9)
    nv=np.array([cos(cb[j-2:j].mean(0),cb[j:j+2].mean(0)) if 2<=j<len(cb)-2 else 0 for j in range(len(cb))]); vk,vm,va=val(k,g),val(m,g),val(mix,g)
    print('==',key,'BPM',round(60/np.median(np.diff(g))/2,2),'範圍',round(60/iv.max()/2,1),round(60/iv.min()/2,1),'誤差ms 中位',round(np.nanmedian(np.abs(d))*1000,1),'p80',round(np.nanpercentile(np.abs(d),80)*1000,1),'偏',round(np.nanmedian(d)*1000,1),'有起音',round(np.isfinite(d).mean(),2))
    for Q in(6,8): print('  拍號',Q,'和弦',[round(float(nv[p::Q].mean()/nv.mean()),2) for p in range(Q)],'鼓',[round(float(vk[p::Q].mean()/vk.mean()),2) for p in range(Q)],'中頻',[round(float(vm[p::Q].mean()/vm.mean()),2) for p in range(Q)])
    s=[nv[p::M].mean()/nv.mean()*1.0+.6*vk[p::M].mean()/vk.mean()+.5*vm[p::M].mean()/vm.mean()+.3*nv[(p+M//2)%M::M].mean()/nv.mean() for p in range(M)]; p=int(np.argmax(s))
    st=np.median(np.diff(g[:9])); need=(1-p)%M; g2=np.r_[g[0]-st*np.arange(need,0,-1),g]; assert (p+need)%M==1
    np.save(f'w/{key}.npy',g2); print('  第一拍位置',p,'分數',[round(float(x),2) for x in s])
for a in sys.argv[1:]: q=a.split(':'); go(q[0],float(q[1]),int(q[2]) if len(q)>2 else 8)
