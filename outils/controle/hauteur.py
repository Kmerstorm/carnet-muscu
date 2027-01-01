#!/usr/bin/env python3
"""Pages qui défilent encore, et de combien, sur quatre tailles de téléphone : python3 outils/controle/hauteur.py [core|gympt]   (4 min)
Par écran et par taille : défilement restant en px, puis le resserrement appliqué (--f de 0 à 1, puis réduction ; « - » = espaces normaux, page trop longue)."""
import os,sys
PX=[a for a in sys.argv[1:] if a in('core','gympt')] or ['core'];sys.argv=['x','--sortie','/tmp/hauteur'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
T=[(360,740),(390,844),(412,870),(430,932)];R={}
J="()=>{const a=document.querySelector('#app');return [document.documentElement.scrollHeight-innerHeight,a.dataset.fit?a.style.getPropertyValue('--f').slice(0,4)+'·'+a.style.getPropertyValue('--z').slice(0,5):'-']}"
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox']);port=c.servir()
  for peau in PX:
    for role,V in (('athlete',c.ATHLETE),('coach',[v for v in c.COACH if v not in('studio','diet82','@invite')])):
      for l,h in T:
        p=c.ouvrir(nav,port,role,peau,l=l,h=h);p.wait_for_timeout(1500)
        for v in V:
          try:c.aller(p,v,role);p.wait_for_timeout(600);r=p.evaluate(J)
          except Exception as e:r=['?',str(e)[:20]]
          R.setdefault((peau,role,v),[]).append(r)
        p.context.close()
  nav.close()
print('écran'.ljust(24),'   '.join(f'{l}×{h}'.ljust(14) for l,h in T))
for k,v in R.items():print(f'{k[0][:2]} {k[1][:3]} {k[2] or "accueil"}'.ljust(24),'   '.join(f'{a:>5} {b}'.ljust(14) for a,b in v))
