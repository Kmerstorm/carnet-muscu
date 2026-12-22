#!/usr/bin/env python3
"""Ouverture, version A contre version B, passages alternés (seule mesure fiable pour un écart de 0,1 s) :
  python3 outils/controle/duel.py 11 /dossier/A /dossier/B   chaque dossier contient repush-serv/ ; lignes : pret = appli prête, fini = écran visible (ms)"""
import sys,os,json,statistics,functools,http.server,threading
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));A=sys.argv[1:];sys.argv=['x','--sortie','/tmp/duel']
import controle as c
from playwright.sync_api import sync_playwright
N=int(A[0]);D=A[1:]
def srv(d):
  s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(c.Muet,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port
ports={d:srv(d) for d in D}
INIT="""window.__m={o:performance.timeOrigin};const app=/app.html/.test(location.href);try{if(!app&&/repush-serv\\/$/.test(location.pathname))sessionStorage.setItem('__o',performance.timeOrigin)}catch{}
const T=()=>Math.round(performance.timeOrigin+performance.now()-(+sessionStorage.getItem('__o')))
if(app){__m.app=T();let d;Object.defineProperty(window,'done78',{configurable:true,get(){return d},set(f){__m.boot=T();d=function(){__m.pret??=T();return f.apply(this,arguments)}}});
let b=0;const o=new MutationObserver(()=>{const x=document.getElementById('boot78');if(x)b=1;else if(b){__m.fini=T();o.disconnect()}});o.observe(document,{childList:true,subtree:true});
__m.lt=0;new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lt+=e.duration-50}).observe({entryTypes:['longtask']})
const an=Element.prototype.animate;Element.prototype.animate=function(k,o){if(this.id=='boot78')__m.part??=T();return an.apply(this,arguments)}}"""
R={d:[] for d in D}
FI=dict(c.FICHE)
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox'])
  for i in range(N):
    for d in (D if i%2 else D[::-1]):
      p=c.ouvrir(nav,ports[d],'athlete','core');p.wait_for_timeout(1300) # carnet et cache déjà en place : cas d'une réouverture
      q=p.context.new_page();q.add_init_script(INIT);s=p.context.new_cdp_session(q);p.close();s.send('Emulation.setCPUThrottlingRate',{'rate':4})
      q.goto(f'http://127.0.0.1:{ports[d]}/repush-serv/');q.wait_for_function("window.__m&&__m.fini",timeout=30000);q.wait_for_timeout(300);R[d].append(q.evaluate("__m"));q.context.close()
  nav.close()
for d in D:
  print(d);[print('  ',k,round(statistics.median(r.get(k,0) for r in R[d])),[round(x) for x in sorted(r.get(k,0) for r in R[d])]) for k in('app','boot','pret','part','fini','lt')]
