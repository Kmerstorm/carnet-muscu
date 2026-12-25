#!/usr/bin/env python3
"""Ouverture des panneaux et espace coach, version A contre version B, tours alternés : python3 outils/controle/panneaux.py 5 /dossier/A [/dossier/B]
Du toucher à l'image (ms, processeur ralenti 4×, médiane), puis style + mise en page sur 0,9 s."""
import os,sys,statistics,functools,http.server,threading;N=int(sys.argv[1]);D=sys.argv[2:];sys.argv=['x','--sortie','/tmp/panneaux'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
JS="async g=>{const f=()=>new Promise(r=>requestAnimationFrame(()=>{const m=new MessageChannel;m.port1.onmessage=r;m.port2.postMessage(0)}));const t=performance.now();(0,eval)(g);await new Promise(r=>setTimeout(r,0));await f();return performance.now()-t}"
def srv(d):
  s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(c.Muet,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port
F="closeModal()"
ATH=[('écran Démarrer',"document.querySelector('#nav [data-a=navSeance]').click()",F),('ajouter une mesure',"[...document.querySelectorAll('#app button')].find(e=>/Ajouter/.test(e.innerText)).click()",F,'corps'),('filtres exercices',"[...document.querySelectorAll('#app button')].find(e=>/Filtres/.test(e.innerText)).click()",F,'exercices'),
 ('nouvelle séance (+)',"document.querySelector('#app .hw-add,#app [data-a=newR],#app [aria-label*=Ajouter]').click()",F,'seance'),('bilan de l’année',"openWrapped()","history.back()"),('aide',"trainer()",F)]
COA=[(v,"goto50('%s','a1')"%v if v[0]!='@' else "goto50('%s','a1')"%v[1:],"goto50('accueil')") for v in ('@','@metrics','@food','@chat','athletes','programs','agenda68','cprofile')]
R={};E={}
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox'])
  for role,peau,L in(('athlete','core',ATH),('athlete','gympt',ATH),('coach','core',COA)):
    P=[]
    for d in D:
      p=c.ouvrir(nav,srv(d),role,peau,frein=4);p.wait_for_timeout(2500);s=p.context.new_cdp_session(p);s.send('Performance.enable');P.append((d,p,s))
    M=lambda s:sum(x['value']*1000 for x in s.send('Performance.getMetrics')['metrics'] if x['name'] in('RecalcStyleDuration','LayoutDuration'))
    for i in range(N):
      for d,p,s in (P if i%2 else P[::-1]):
        p.bring_to_front()
        for n,g,f,*v in L:
          k=(role+' '+peau,n)
          try:
            if v:p.evaluate("v=>{location.hash=v}",v[0]);p.wait_for_timeout(700)
            m=M(s);t=p.evaluate(JS,g);p.wait_for_timeout(900);R.setdefault(k,{}).setdefault(d,[]).append((t,M(s)-m));p.evaluate(f);p.wait_for_timeout(600)
          except Exception as x:E[k]=str(x)[:160]
    for d,p,s in P:print(p.erreurs) if p.erreurs else 0;p.context.close()
for k,v in R.items():print(' · '.join(k).ljust(44),'  →  '.join(' | '.join(f"{statistics.median(q[j] for q in v[d]):.0f}" for j in(0,1)) for d in D if d in v))
for k,v in E.items():print('ÉCHEC',k,v)
