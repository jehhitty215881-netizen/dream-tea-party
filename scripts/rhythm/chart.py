# 節奏舞台譜面產生器(在 scripts/rhythm/ 裡執行;需要 librosa)。先跑 prep.py 抓拍子,再跑這個。
#   song_idol 16 4 1 | bgm2 16 4 0 | battle_pz 16 4 0 | battle_auto 16 4 0 | battle_ev / battle_ev2 / battle_ev3 / summon 16 4 1 | battle / battle_pz2 / battle_tp / boss / fever 16 4 0 | boss3 / boss2 / battle_auto2 / battle_ch / battle_ch2 / bgm 12 2 0
# 用法 chart.py <歌> <每段格數 16|12> <一拍幾格 4|2> <1=搖擺> → site/charts/<歌>.json
import numpy as np,librosa,json,sys,glob
OUT=dict(song_idol='idol',bgm2='lullaby',battle_ev='sparkles',battle_pz='clock',battle_auto='elegance',boss3='winding',battle='whimsy',battle_auto2='elegance2',battle_ch='waltz',battle_ch2='waltz2',battle_ev2='sparkles2',battle_ev3='sparkles3',battle_pz2='clock2',battle_tp='pulse',bgm='flecks',boss='thorns',boss2='winding1',summon='pastel').get(sys.argv[1],sys.argv[1])
KEY,M,BD,SW=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); g=np.load(f'w/{KEY}.npy')
y,sr=librosa.load(glob.glob(f'../../audio/{KEY}.*.mp3')[0],sr=44100,mono=True); y=np.tile(y,3 if KEY=='fever' else 1); hop=256; S=np.abs(librosa.stft(y,n_fft=1024,hop_length=hop)); fr=librosa.fft_frequencies(sr=sr,n_fft=1024)
def fl(a,b):
    X=np.log1p(20*S[(fr>=a)&(fr<b)]); return np.r_[0,np.maximum(0,X[:,1:]-X[:,:-1]).mean(0)]
B=[fl(30,150),fl(300,3500),fl(6000,14000)]; B=[b/b.std() for b in B]
# 16 分格:g 是 8 分,1 mod 8 = 小節第一拍
N=len(g); G=np.interp(np.arange(0,(N-1)*2+1)/2,np.arange(N),g)
if SW: G[1::2]=G[:-1:2]+(G[2::2]-G[:-1:2])*2/3   # 搖擺:後半拍的小音符落在 2/3 的位置
pk=lambda e,t:float(e[max(0,int((t-.025)*sr/hop)):int((t+.035)*sr/hop)+1].max(initial=0)) if t*sr/hop<len(e)-5 else 0
sc=np.array([.8*pk(B[0],t)+1.2*pk(B[1],t)+.35*pk(B[2],t) for t in G])
loc=np.array([np.mean(sc[max(0,i-32):i+33]) for i in range(len(sc))]); st=sc/loc
# 音高:300~1400Hz 內最強諧波
pit,mag=librosa.piptrack(y=y,sr=sr,n_fft=4096,hop_length=hop,fmin=220,fmax=1300)
def pitch(t):
    a=int((t+.03)*sr/hop); P=pit[:,max(0,a):max(0,a)+14]; M=mag[:,max(0,a):max(0,a)+14]
    if M.size==0 or M.max()<=0: return np.nan
    k=np.unravel_index(M.argmax(),M.shape); return 12*np.log2(P[k]/440)
pc=np.array([pitch(t) for t in G]); rms=librosa.feature.rms(y=y,hop_length=hop)[0]
def en(t,d):
    z=rms[max(0,int(t*sr/hop)):max(0,int((t+d)*sr/hop)+1)]; return float(z.mean()) if len(z) else 0.
bar=lambda i:(i-2)//M; pos=lambda i:(i-2)%M   # i:16 分索引;g[1]→i=2
nb=bar(len(G)-1); BL=float(np.median(G[M+2::M]-G[2:-M:M])); be=np.array([en(G[min(len(G)-1,2+M*b)],BL) for b in range(nb)]); lvl=np.array([(be<x).mean() for x in be]); QUIET=min(.03,.25*np.median(be)); K0=BL/2.64
# 三種難度。用「兩隻拇指」來排:左手 0,1 右手 2,3。hand = 同一隻手兩下至少隔幾個 16 分
CFG={'easy':dict(seed=7,want=(4,3),off=False,hand=3,chord=(.7,(0,8)),cgap=4,flick=0,side=0,hold=2),
     'normal':dict(seed=11,want=(7,4),off=True,run=3,hand=2,chord=(.45,(0,4,8,12)),cgap=2,flick=2,side=3,hold=2),
     'hard':dict(seed=23,want=(12,4),off=True,run=16,hand=2,chord=(.0,(0,4,6,8,12,14)),cgap=2,flick=1,side=2,hold=2)}
HE=2 if BL>2.2 else 3
def build(kind):
    K=CFG[kind]; rng=np.random.default_rng(K['seed']); out=[]; hl=[-99,-99]; ll=[None,None]; hold_to=[-1,-1]; prev=1; same=0
    hard=kind=='hard'; easy=kind=='easy'
    for b in range(1,nb):
        if be[b]<QUIET: continue
        hot=lvl[b]; idx=[2+M*b+k for k in range(M) if 2+M*b+k<len(G)]
        w=lambda p:.55 if p==0 else .4 if p==M//2 else .3 if p%BD==0 else 0 if p%2==0 else (-.35 if hard else -.8-.3*SW)
        c=sorted(((st[i]+w(pos(i))-(.3 if easy and pos(i)%4 and BD==4 else 0),i) for i in idx if K['off'] or pos(i)%2==0),reverse=True)
        want=round((K['want'][0]+K['want'][1]*hot)*K0); pick=sorted(i for v,i in c[:want] if pos(i)%2==0 or st[i]>(.45 if hard else 1.0))
        if not hard:   # 普通:16 分最多連 3 顆
            q=[]
            for i in pick:
                if len(q)>=2 and i-q[-1]==1 and q[-1]-q[-2]==1: continue
                q.append(i)
            pick=q
        H=None
        if b%HE==1:
            best=max((st[i]-np.mean(st[i+1:i+6])+.6*en(G[min(len(G)-1,i+4)],.15)/max(1e-6,en(G[i],.15)),i) for i in idx if pos(i)%BD==0 and pos(i)<=M//2)
            H=(best[1],best[1]+(6 if best[0]>1.3 or hard else 4)); pick=sorted(set(pick)|{H[0]})
        fl=set()
        if K['flick'] and b%K['flick']==0 and hot>.3 and pick: fl.add(pick[-1])
        if hard and hot>.5 and b%2==0: fl|={i for i in pick if pos(i)==M//2}
        for n,i in enumerate(pick):
            nx=pick[n+1] if n+1<len(pick) else i+4; held=[h for h in(0,1) if hold_to[h]>=i-1]
            isH=bool(H and i==H[0])
            if held:
                if isH: continue
                h=1-held[0]
                if K['side']==0 or i-hl[h]<K['side'] or (kind=='normal' and pos(i)%2): continue
            else:
                win=pc[max(0,i-40):i+41]; win=win[np.isfinite(win)]; r=(win<pc[i]).mean() if len(win) and np.isfinite(pc[i]) else rng.random()
                want_h=int(r>=.5); fast=i-max(hl)<=(2 if not easy else 3)
                h=1-prev if fast or same>=2 else want_h
                if i-hl[h]<K['hand']: h=1-h
                if i-hl[h]<K['hand']: continue
            win=pc[max(0,i-24):i+25]; win=win[np.isfinite(win)]; r2=(win<pc[i]).mean() if len(win) and np.isfinite(pc[i]) else rng.random()
            x=int((r2*2)%1>=.5) if not hard else int(rng.random()<.5 if i-max(hl)>1 else (ll[h] is not None and ll[h]%2==0))   # 困難的連打:同手換軌
            L=2*h+x
            if ll[h]==L and rng.random()<(.35 if easy else .6): L=2*h+1-x
            ty='h' if isH else 'f' if i in fl else 't'
            # 雙押:兩手前後都要有空
            q,ps=K['chord']; free=i-hl[1-h]>=K['cgap'] and nx-i>=2 and i-hl[h]>=K['cgap']
            ch=not held and free and (pos(i) in ps if BD==4 else pos(i)%2==0 and (not easy) and (hard or pos(i)%(M//2)==0)) and hot>=q and st[i]>(1.0 if hard else 1.05) and (not easy or (pos(i)==0 and b%2==0)) and not (isH and easy)
            out.append([i,L,ty,H[1] if isH else None])
            if ch:
                m2=3-L if rng.random()<.6 else 2*(1-h)+int(rng.random()<.5); out.append([i,m2,'f' if ty=='f' and hard else 't',None]); hl[1-h]=i+(1 if ty=='f' else 0); ll[1-h]=m2
            if isH: hold_to[h]=H[1]; hl[h]=H[1]
            else: hl[h]=i+(1 if ty=='f' else 0)
            ll[h]=L; same=same+1 if h==prev else 0; prev=h
    out=[n for n in out if .8<G[n[0]] and G[n[3] or n[0]]<len(y)/sr-.7]
    out.sort(key=lambda n:(n[0],n[1])); return [[round(float(G[n[0]]),3),n[1],n[2]]+([round(float(G[n[3]]),3)] if n[3] else []) for n in out]
# 地獄:16 分連打 + 雙押混排。一樣只用兩隻拇指,但同一隻手可以短連點
#   同手最短 FAST 秒;短連點(< .2 秒)最多連 3 下就要休息;上滑後要留 .24 秒收手
_sl=float(np.median(np.diff(G))); FAST,RUN=(.1,1) if SW else (.12,1) if _sl<.136 else (.136,2)   # 搖擺歌的短音只隔 .11 秒:同手最多點兩下
def hell():
    rng=np.random.default_rng(31); out=[]; last=[-9.,-9.]; run=[0,0]; hold=[-1.,-1.]; ll=[1,2]; prev=1
    sm=np.array([lvl[max(0,b-1):b+2].mean() for b in range(nb)]); T=G
    can=lambda h,t:hold[h]<t-.12 and t-last[h]>=FAST and not (t-last[h]<.2 and run[h]>=RUN)
    def put(h,i,ty,end=None,x=None):
        t=T[i]; run[h]=run[h]+1 if t-last[h]<.2 else 0
        if x is None: x=ll[h]%2 if run[h] and rng.random()<.45 else 1-ll[h]%2
        L=2*h+x; out.append([i,L,ty,end]); ll[h]=L; last[h]=T[end] if end else t+(.1 if ty=='f' else 0)
        if end: hold[h]=T[end]; run[h]=0
    for b in range(1,nb):
        if be[b]<QUIET: continue
        hot=sm[b]; idx=[2+M*b+k for k in range(M) if 2+M*b+k<len(G)-1]
        thr=.55-.35*hot; pick=[i for i in idx if st[i]>(thr if pos(i)%2 else .3)]
        H=None
        if b%HE==1:   # 長按:另一隻手照樣要打
            best=max((st[i]-np.mean(st[i+1:i+6]),i) for i in idx if pos(i)%BD==0 and pos(i)<=M//2); H=(best[1],min(len(G)-2,best[1]+(8 if hot>.5 else 6))); pick=sorted(set(pick)|{H[0]})
        pick=[i for i in pick if not (pos(i)%2 and (i+1) in pick and T[i+1]-T[i]<FAST and (pos(i)+1)%BD==0 and st[i+1]>.75 and hot>.3)]   # 太快的歌:拍點前的短音讓給雙押
        for n,i in enumerate(pick):
            t=T[i]; p=pos(i); nx=T[pick[n+1]] if n+1<len(pick) else t+.4; ok=[h for h in(0,1) if can(h,t)]
            if not ok: continue
            if H and i==H[0] and len([1 for h in(0,1) if hold[h]>t])==0:
                h=ok[0] if len(ok)==1 else 1-prev; put(h,i,'h',H[1]); prev=h
                if can(1-h,t) and hot>.35: put(1-h,i,'t'); prev=1-h
                continue
            fl=(n==len(pick)-1 or p==M//2 and hot>.5) and nx-t>.13
            # 雙押:越熱鬧越密;高潮連八分的位置都有
            two=len(ok)==2 and p%2==0 and st[i]>.75 and (p%BD==0 or hot>.6) and (p%(2*BD)==0 or hot>.3)
            if two:
                x=int(rng.random()<.5); same=rng.random()<.35; ty='f' if fl else 't'; put(0,i,ty,x=x); put(1,i,ty,x=x if same else 1-x); prev=int(rng.random()<.5); continue
            h=1-prev if (1-prev) in ok else ok[0]; put(h,i,'f' if fl else 't'); prev=h
    out=[n for n in out if .8<G[n[0]] and G[n[3] or n[0]]<len(y)/sr-.7]; out.sort(key=lambda n:(n[0],n[1]))
    return [[round(float(G[n[0]]),3),n[1],n[2]]+([round(float(G[n[3]]),3)] if n[3] else []) for n in out]
C={'beats':[round(float(x),3) for x in (g[1::2] if BD==4 else g[1:])],'bars':[round(float(x),3) for x in (g[1::8] if BD==4 else g[1::3])],'dur':round(len(y)/sr,2)}
cut=[x for x in C['bars'] if x>=60]; C['short']=cut[0] if cut else C['dur']
for k in('easy','normal','hard','hell'):
    c=hell() if k=='hell' else build(k); C[k]=c; T=np.array([n[0] for n in c]); u=np.unique(T); d=np.diff(u)
    print(k,len(c),'首',T[0],'尾',T[-1],'NPS',round(len(c)/(T[-1]-T[0]),2),'型',{t:sum(n[2]==t for n in c) for t in 'thf'},'雙押',len(T)-len(u),'最短間隔',round(d.min(),3),'每10秒',[int(((T>=a)&(T<b)).sum()) for a,b in zip(np.arange(0,C['dur'],10),np.arange(10,C['dur']+10,10))])
    # 可玩性檢查:同一時間最多兩指;長按同軌不重疊
    bad=0
    for n in c:
        act=[m for m in c if m is not n and m[2]=='h' and m[0]<=n[0]<=m[3]+.05]; same=[m for m in c if m[0]==n[0]]
        if any(m[1]==n[1] for m in act): bad+=1
        if len({m[1] for m in act}|{m[1] for m in same})>2: bad+=1
    hand=[[],[]]; [hand[n[1]//2].append((n[0],n[3] if len(n)>3 else n[0])) for n in c]
    print('  需要三指或重疊:',bad,'同手最短間隔',[round(min(b[0]-a[1] for a,b in zip(h,h[1:])),3) for h in hand],'同手同時兩顆',sum(b[0]<=a[1] for h in hand for a,b in zip(h,h[1:])),'最忙 5 秒',max(((T>=x)&(T<x+5)).sum() for x in T)/5)
json.dump(C,open(f'../../rhythm/charts/{OUT}.json','w'),separators=(',',':'))

q=np.concatenate([[n[0]] for k in('hell',) for n in C[k]]); 
from tempo import oenv
e=oenv(y,sr); f2=sr/256; pkv=lambda t:float(e[max(0,int((t-.02)*f2)):int((t+.025)*f2)+1].max(initial=0))
off={round(float(G[i]),3) for i in range(1,len(G),2)}; A=[pkv(t) for t in q if t in off]; B=[pkv(t+.055) for t in q if t in off]; print('  小音符落點強度',round(np.mean(A),2),'往後55ms',round(np.mean(B),2),'往前55ms',round(np.mean([pkv(t-.055) for t in q if t in off]),2))
