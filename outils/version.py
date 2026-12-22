#!/usr/bin/env python3
"""Prépare la version publiée : liste et empreinte des fichiers gardés hors ligne (repush-serv/sw.js)."""
import hashlib,json,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');P=os.path.join(R,'repush-serv')
files=[]
for d,_,n in os.walk(P):
    if os.path.relpath(d,P).split(os.sep)[0]=='media':continue # images : gardées au fur et à mesure
    for f in n:
        p=os.path.relpath(os.path.join(d,f),P).replace(os.sep,'/')
        if f=='sw.js' or f.endswith('.apk'):continue
        files.append(p)
files.sort();h=hashlib.sha256()
for f in files:h.update(f.encode());h.update(open(os.path.join(P,f),'rb').read())
v=h.hexdigest()[:12]
s=open(os.path.join(R,'outils/sw_modele.js'),encoding='utf8').read().replace('__VERSION__',v).replace('__FILES__',json.dumps(['./'+f for f in files]))
open(os.path.join(P,'sw.js'),'w',encoding='utf8').write(s);print('version',v,len(files),'fichiers')
