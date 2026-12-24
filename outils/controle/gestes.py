#!/usr/bin/env python3
"""Gestes en séance et coût du chrono, version A contre version B, passages alternés :
  python3 outils/controle/gestes.py 3 /dossier/A /dossier/B [progres historique …]   (8 min pour 3 passages ; écrans en option)
Chaque geste : image suivante | travail total | script, style, mise en page (ms, processeur ralenti 4×). Repos et grand minuteur : travail et style cumulés sur 6 s."""
import sys,os,functools,http.server,threading,statistics
A=sys.argv[1:];sys.argv=['x','--sortie','/tmp/g'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
N=int(A[0]);D=[x for x in A[1:] if x[0]=='/']
def srv(d):
  s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(c.Muet,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port
P={d:srv(d) for d in D}
F=[x for x in A[1:] if x[0]!='/'];V=[v for v in ['progres','historique','corps','seance','reglages','profil','exercices'] if not F or v in F]
JS="async g=>{const f=()=>new Promise(r=>requestAnimationFrame(()=>{const m=new MessageChannel;m.port1.onmessage=r;m.port2.postMessage(0)}));const t=performance.now();(0,eval)(g);await new Promise(r=>setTimeout(r,0));await f();return performance.now()-t}"
G=[('décocher',"document.querySelector('#workout .chk').click()"),('cocher',"document.querySelector('#workout .chk').click()"),('+ kg',"[...document.querySelectorAll('#workout button')].filter(e=>e.offsetWidth&&e.innerText.trim()=='+')[0].click()"),('exercice suivant',"[...document.querySelectorAll('#workout button')].find(e=>e.offsetWidth&&/^Suivant/.test(e.innerText.trim())).click()"),]
R={d:{} for d in D}
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox'])
  for peau in('core','gympt'):
    for i in range(N):
      for d in (D if i%2 else D[::-1]):
        p=c.ouvrir(nav,P[d],'athlete',peau,frein=4);p.wait_for_timeout(3500);s=p.context.new_cdp_session(p);s.send('Performance.enable')
        m=lambda:{x['name']:x['value']*1000 for x in s.send('Performance.getMetrics')['metrics'] if 'Duration' in x['name']}
        def g(n,js,w=1000):
          a=m();t=p.evaluate(JS,js);p.wait_for_timeout(w);b=m();R[d].setdefault(peau+' '+n,[]).append([t,b['TaskDuration']-a['TaskDuration'],b['ScriptDuration']-a['ScriptDuration'],b['RecalcStyleDuration']-a['RecalcStyleDuration'],b['LayoutDuration']-a['LayoutDuration']])
        for k in range(2):
          for v in V:
            p.evaluate("location.hash='%s'"%('seance' if v!='seance' else 'profil'));p.wait_for_timeout(1000);g(v,"location.hash='%s'"%v)
        p.evaluate("location.hash='seance'");p.wait_for_timeout(900)
        for k in range(4):g('ouvrir le menu',"document.querySelector('#hub').click()",1100);g('fermer le menu',"document.querySelector('#drawer button[data-dr=close]').click()")
        p.evaluate("document.querySelector('#nav [data-a=navSeance]').click()");p.wait_for_timeout(1500);g('démarrer',"document.querySelector('.qs-go').click()",5500)
        p.evaluate("document.querySelector('#workout .chk').click()");p.wait_for_timeout(1500)
        for k in range(3):g(*G[0]);g(*G[1])
        g(*G[2]);g(*G[2]);g(*G[3])
        g('réduire',"[...document.querySelectorAll('#workout button')].find(e=>e.offsetWidth&&/r.duire/i.test((e.getAttribute('aria-label')||'')+e.title))?.click()");g('rouvrir',"openWorkout()")
        p.evaluate("startRest(180)");p.wait_for_timeout(1500);g('repos 6 s',"0",6000);p.evaluate("restBig(true)");p.wait_for_timeout(1500);g('grand minuteur 6 s',"0",6000)
        if p.erreurs:print(p.erreurs)
        p.context.close()
  nav.close()
md=lambda l,k:round(statistics.median(x[k] for x in l))
print('geste : image | travail | script style mise-en-page')
for k in R[D[0]]:print(f'{k:26}','   →   '.join(f"{md(R[d][k],0):4} | {md(R[d][k],1):4} | {md(R[d][k],2)} {md(R[d][k],3)} {md(R[d][k],4)}" for d in D))
