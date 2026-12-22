#!/usr/bin/env python3
"""Planches-contact des images du contrôle : python3 outils/controle/planche.py athlete-core-390 [/tmp/controle] → planche-<préfixe>-N.jpg"""
import glob,os,sys
from PIL import Image,ImageDraw
pre=sys.argv[1];D=sys.argv[2] if len(sys.argv)>2 else '/tmp/controle'
F=sorted(glob.glob(f'{D}/{pre}-*.png'));N=6
for k in range(0,len(F),N):
    ims=[Image.open(f).convert('RGB') for f in F[k:k+N]];ims=[i.crop((0,0,i.width,min(i.height,1500))) for i in ims];H=max(i.height for i in ims)
    o=Image.new('RGB',(sum(i.width+8 for i in ims),H+22),'#888');d=ImageDraw.Draw(o);x=0
    for f,i in zip(F[k:k+N],ims):o.paste(i,(x,22));d.text((x+4,5),os.path.basename(f)[len(pre)+1:-4],fill='white');x+=i.width+8
    n=f'{D}/planche-{pre}-{k//N+1}.jpg';o.save(n,quality=82);print(n,o.size)
