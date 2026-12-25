"""Gestes répétés, version A contre version B, tours alternés : python3 outils/controle/repetes.py 9 /dossier/A /dossier/B   (4 min ; processeur ralenti 4×, médiane (min-max) en ms ; plus fiable que gestes.py pour réduire, rouvrir, cocher, eau)."""
import os,sys,statistics,functools,http.server,threading;N=int(sys.argv[1]);D=sys.argv[2:];sys.argv=['x','--sortie','/tmp/repetes'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
JS="async g=>{const f=()=>new Promise(r=>requestAnimationFrame(()=>{const m=new MessageChannel;m.port1.onmessage=r;m.port2.postMessage(0)}));const t=performance.now();(0,eval)(g);await new Promise(r=>setTimeout(r,0));await f();return performance.now()-t}"
def srv(d):
  s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(c.Muet,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port
R={}
CD={}
def M(p):
  if p not in CD:CD[p]=p.context.new_cdp_session(p);CD[p].send('Performance.enable')
  return sum(x['value']*1000 for x in CD[p].send('Performance.getMetrics')['metrics'] if x['name'] in('RecalcStyleDuration','LayoutDuration'))
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox'])
  for peau in('core','gympt'):
    P=[]
    for d in D:
      p=c.ouvrir(nav,srv(d),'athlete',peau,frein=4);p.wait_for_timeout(2500);p.evaluate("document.querySelector('#nav [data-a=navSeance]').click()");p.wait_for_timeout(1200);p.evaluate("document.querySelector('.qs-go').click()");p.wait_for_timeout(5500);P.append((d,p))
    G=[('cocher',"document.querySelector('#workout .chk').click()",900),('réduire',"document.querySelector('#workout [data-w=min]').click()",800),('eau +250',"document.querySelector('#app .ob62-btn').click()",800),('rouvrir',"openWorkout()",800),('décocher',"document.querySelector('#workout .chk').click()",800)]
    for i in range(N):
      for d,p in (P if i%2 else P[::-1]):
        p.bring_to_front();[q.evaluate("clearInterval(rest.iv)") for _,q in P if q is not p]
        for n,g,w in G:m0=M(p);v=p.evaluate(JS,g);R.setdefault((peau,n),{}).setdefault(d,[]).append(v);p.wait_for_timeout(250);R.setdefault((peau,n+' style+mise en page'),{}).setdefault(d,[]).append(M(p)-m0);p.wait_for_timeout(w)
    for d,p in P:print(p.erreurs);p.context.close()
for k,v in R.items():print(k,'  →  '.join(f"{statistics.median(v[d]):.0f} ({min(v[d]):.0f}-{max(v[d]):.0f})" for d in D))
