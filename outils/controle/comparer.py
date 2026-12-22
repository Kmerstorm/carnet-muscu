#!/usr/bin/env python3
"""Compare deux dossiers d'images du contrôle : python3 outils/controle/comparer.py AVANT APRES → écrans changés et image avant/après (diff-*.jpg dans APRES)."""
import glob,os,sys
from PIL import Image,ImageChops
A,B=sys.argv[1:3];n=0
for f in sorted(glob.glob(B+'/*-*.png')):
    a=os.path.join(A,os.path.basename(f))
    if not os.path.exists(a):print('nouveau',os.path.basename(f));continue
    x,y=Image.open(a).convert('RGB'),Image.open(f).convert('RGB');note=''
    if x.size!=y.size:note=f' taille {x.size}→{y.size}';w,h=max(x.width,y.width),max(x.height,y.height);x2=Image.new('RGB',(w,h));x2.paste(x);y2=Image.new('RGB',(w,h));y2.paste(y);x,y=x2,y2
    m=ImageChops.difference(x,y).convert('L').point(lambda v:255 if v>5 else 0);b=m.getbbox();p=m.histogram()[255]/(m.width*m.height)*100
    if p<.02:continue
    n+=1;print(f'{os.path.basename(f)[:-4]:40} {p:5.1f} % zone {b}{note}')
    o=Image.new('RGB',(x.width*2+8,x.height),'#f0f');o.paste(x);o.paste(y,(x.width+8,0));o.save(f'{B}/diff-{os.path.basename(f)[:-4]}.jpg',quality=80)
print(n,'écran(s) changé(s)')
