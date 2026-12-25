#!/usr/bin/env python3
"""Messages courts, erreurs et confirmations encore en français quand l’appli est en anglais : python3 outils/controle/messages.py $PWD   (30 s)"""
import os,re,sys,functools,http.server,threading,json
D=sys.argv[1];sys.argv=['x','--sortie','/tmp/messages'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
src=open(D+'/repush-serv/app.html').read()
S=set()
for m in re.finditer(r"(?:toast|undoToast|confirm\w*|confirmBox|ask\w*|alert)\(\s*(?:[^()'\"`]{0,60}\?)?\s*(['\"`])((?:\\.|(?!\1).)*?)\1",src):S.add(re.sub(r'\\(.)',r'\1',m[2]))
for m in re.finditer(r"(?:error\w*|err|msg)\s*=\s*(['\"`])((?:\\.|(?!\1).){8,}?)\1",src):S.add(m[2])
for m in re.finditer(r"throw (?:new )?Error\((['\"`])((?:\\.|(?!\1).)*?)\1",src):S.add(m[2])
S=[re.sub(r'\$\{[^}]*\}+','7',x) for x in S if re.search('[A-Za-zé]{3}',x)]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(c.Muet,directory=D));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
  n=pw.chromium.launch(args=['--no-sandbox']);p=c.ouvrir(n,s.server_port,'athlete','core');p.wait_for_timeout(1000)
  p.evaluate("()=>{storage52.setItem('repush.lang','en')}");p.reload();p.wait_for_timeout(4000);print(p.evaluate("eng29"))
  r=p.evaluate("""async L=>{const o=[];for(const x of L){toast(x,60);await new Promise(r=>setTimeout(r,25));const t=document.querySelector('#toast').innerText.trim();o.push([x,t])}return o}""",S)
  for a,b in r:
    if a.replace('✓','').strip()==b.replace('✓','').strip() or re.search('[éèàùçê]| (le|la|les|des|une?|est|pas|sur|ton|ta|de)\\b',b):print(repr(a),'=>',repr(b) if b!=a else '=')
  print(len(r))
