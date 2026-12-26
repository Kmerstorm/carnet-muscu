#!/usr/bin/env python3
"""Démarrer une séance et ouvrir l'historique, version A contre version B, tours alternés : python3 outils/controle/demarrer.py 7 /dossier/A /dossier/B   (6 min)
Du toucher à l'image (ms, processeur ralenti 4×, médiane (min-max)), puis la plus longue tâche des 2 s suivantes."""
import os,sys,statistics,functools,http.server,threading;N=int(sys.argv[1]);D=sys.argv[2:];sys.argv=['x','--sortie','/tmp/demarrer'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
JS="""async g=>{const f=()=>new Promise(r=>requestAnimationFrame(()=>{const m=new MessageChannel;m.port1.onmessage=r;m.port2.postMessage(0)}));let L=0;const o=new PerformanceObserver(l=>{for(const e of l.getEntries())L=Math.max(L,e.duration)});o.observe({entryTypes:['longtask']});const t=performance.now();(0,eval)(g);await new Promise(r=>setTimeout(r,0));await f();const d=performance.now()-t;await new Promise(r=>setTimeout(r,2000));o.disconnect();return [d,L]}"""
def srv(d):
  s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(c.Muet,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port
R={}
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox'])
  for peau in('core','gympt'):
    Q={d:srv(d) for d in D}
    for i in range(N):
      for d in (D if i%2 else D[::-1]): # appli rouverte à chaque tour : c'est la première fois qui compte
        p=c.ouvrir(nav,Q[d],'athlete',peau,frein=4);p.wait_for_timeout(2500)
        R.setdefault((peau,'historique'),{}).setdefault(d,[]).append(p.evaluate(JS,"location.hash='historique'"))
        p.evaluate("location.hash='seance'");p.wait_for_timeout(700);p.evaluate("document.querySelector('#nav [data-a=navSeance]').click()");p.wait_for_timeout(1200)
        R.setdefault((peau,'démarrer'),{}).setdefault(d,[]).append(p.evaluate(JS,"document.querySelector('.qs-go').click()"))
        if p.erreurs:print(p.erreurs)
        p.context.close()
for k,v in R.items():print(k,'  →  '.join(' | '.join(f"{statistics.median(x[j] for x in v[d]):.0f} ({min(x[j] for x in v[d]):.0f}-{max(x[j] for x in v[d]):.0f})" for j in(0,1)) for d in D))
