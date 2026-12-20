#!/usr/bin/env python3
"""Slice assets/equipment/source/equipment-sets-sheet.png (the framed 6x6 art sheet with header row and set-name column)
into 36 icons without frame edges: crop inside each gold frame (inset px), pad to square with the cell's dark background
(feathered), round the corners (radius px) to hide corner ornaments, 256x256 WebP q90.
Usage: python3 scripts/slice_equipment_framed.py [inset=9] [radius=44] [outdir] [sheet]
XL/XR/YT/YB are the measured inner frame lines of that sheet; re-measure if the sheet layout changes."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os, sys
src=Image.open((sys.argv[4] if len(sys.argv)>4 else 'assets/equipment/source/equipment-sets-sheet.png')).convert('RGB')
XL=[229,413,587,782,959,1126]; XR=[402,575,770,947,1114,1294]
YT=[165,326,481,638,796,954]; YB=[315,465,626,785,943,1107]
SETS=['moonflower','ember','starmetal','rose','butterfly','whiteTea']; SLOTS=['head','necklace','clothing','ring','earrings','relic']
INS=int(sys.argv[1]) if len(sys.argv)>1 else 6; RAD=int(sys.argv[2]) if len(sys.argv)>2 else 40
out=sys.argv[3] if len(sys.argv)>3 else 'assets/equipment/sets'
os.makedirs(out,exist_ok=True)
mask=Image.new('L',(1024,1024),0); ImageDraw.Draw(mask).rounded_rectangle((0,0,1023,1023),radius=RAD*4,fill=255); mask=mask.resize((256,256),Image.LANCZOS)
for r,s in enumerate(SETS):
    for c,sl in enumerate(SLOTS):
        box=(XL[c]+INS,YT[r]+INS,XR[c]-INS,YB[r]-INS); cell=src.crop(box); w,h=cell.size; S=max(w,h)
        a=np.array(cell).astype(float); edge=np.concatenate([a[:4].reshape(-1,3),a[-4:].reshape(-1,3),a[:,:4].reshape(-1,3),a[:,-4:].reshape(-1,3)])
        lum=edge.mean(1); dark=edge[lum<=np.percentile(lum,50)]; bg=tuple(int(x) for x in np.median(dark,0))
        sq=Image.new('RGB',(S,S),bg)
        F=10; m=np.ones((h,w)); ramp=np.minimum(1,np.arange(1,F+1)/F)
        if h<S: m[:F,:]*=ramp[:,None]; m[-F:,:]*=ramp[::-1][:,None]
        if w<S: m[:,:F]*=ramp[None,:]; m[:,-F:]*=ramp[::-1][None,:]
        sq.paste(cell,((S-w)//2,(S-h)//2),Image.fromarray((m*255).astype('uint8')))
        im=sq.resize((256,256),Image.LANCZOS).convert('RGBA'); im.putalpha(mask)
        os.makedirs(f'{out}/{s}',exist_ok=True); im.save(f'{out}/{s}/{s}-{sl}.webp','WEBP',quality=90,method=6)
