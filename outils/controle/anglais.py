#!/usr/bin/env python3
"""Textes encore en français quand l'appli est en anglais : python3 outils/controle/anglais.py   (2 min)
Compare chaque écran en français et en anglais et liste les textes identiques d'au moins 4 lettres. Restent normalement : noms propres, marques, mots communs, textes écrits par les personnes."""
import os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));sys.argv+=['--sortie','/tmp/anglais']
import controle as c
from playwright.sync_api import sync_playwright
TXT="""()=>{const o=new Set(),w=document.createTreeWalker(document.body,4);while(w.nextNode()){const p=w.currentNode.parentElement,t=w.currentNode.data.trim();if(!t||p.closest('script,style,textarea,[data-usertext]')||!p.checkVisibility())continue;o.add(t)}for(const e of document.querySelectorAll('[placeholder],[aria-label]'))if(e.checkVisibility())for(const k of ['placeholder','aria-label'])if(e.getAttribute(k))o.add('@'+e.getAttribute(k));return [...o]}"""
GESTES=["openDrawer()","closeDrawer();location.hash='seance'","document.querySelector('#nav [data-a=navSeance]').click()","document.querySelector('.qs-go').click()","document.querySelector('#workout [data-w=menu]')?.click()","closeModal();startRest(90);restBig(true)","stopRest();closeWorkout();openWrapped()",*["wrGo(WR.i+1)"]*7]
Z={'fr':set(),'en':set()}
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox']);port=c.servir()
  for l in Z:
    for role in('athlete','coach'):
      p=c.ouvrir(nav,port,role,'core');p.evaluate("l=>storage52.setItem('repush.lang',l)",l);p.reload();p.wait_for_function("typeof render=='function'&&!document.getElementById('boot78')&&document.querySelector('#app')?.innerText.length>20");p.wait_for_timeout(1500)
      if role=='coach':p.evaluate("[...document.querySelectorAll('.portal53')].find(e=>/Coach/.test(e.innerText))?.click()");p.wait_for_timeout(1000)
      for v in (c.ATHLETE if role=='athlete' else c.COACH):c.aller(p,v,role);p.wait_for_timeout(350);Z[l].update(p.evaluate(TXT))
      for js in (GESTES if role=='athlete' else []):p.evaluate(js);p.wait_for_timeout(5000 if 'qs-go' in js else 900);Z[l].update(p.evaluate(TXT))
      if p.erreurs:print(p.erreurs)
      p.context.close()
print('\n'.join(sorted(t for t in Z['fr']&Z['en'] if re.search('[a-zà-ÿ]{4}',t))))
