#!/usr/bin/env python3
"""Écrans ajoutés depuis V112 : questions de première connexion, « Ajouter », programmes, filtres d'exercices.
  python3 outils/controle/premier.py [/tmp/premier] [core|gympt] [390x844]   → une image par état, défauts repérés en texte"""
import os,sys
A=sys.argv[1:];D=next((a for a in A if a[0]=='/'),'/tmp/premier');PX=[a for a in A if a in('core','gympt')] or ['core','gympt'];TL=[tuple(map(int,a.split('x'))) for a in A if 'x' in a and a[0].isdigit()] or [(390,844)]
sys.argv=['x','--sortie',D];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
ETATS=[('ajouter',"add117()"),('ajouter-seance',"add117('seance')"),('ajouter-programme',"add117('programme')"),('ajouter-pretes',"add117('pretes')"),('ajouter-voir',"add117('voir','full')"),
 ('modeles',"closeModal();models41()"),('nouveau-programme',"closeModal();planForm(false)"),('nouvelle-seance',"closeModal();editRoutine(null)"),('modifier-programme',"closeModal();editRoutine(S.routines[0])"),
 ('choisir-exercice',"closeModal();pickExercise(()=>{})"),('filtre-muscle',"document.querySelector('#sheet .fil113-b button')?.click()"),('filtre-materiel',"document.querySelectorAll('#sheet .fil113-b button')[1]?.click()"),
 ('eau',"closeModal();edit62('water')"),('eau-saisie',"document.querySelector('#sheet [data-fix]').click()"),('sommeil',"closeModal();edit62('sleep')"),('pas',"closeModal();edit62('steps')"),('mes-programmes',"closeModal();location.hash='seance';setTimeout(()=>document.querySelector('#app .hw-name,#app .hw-n115')?.click(),700)")]
if __name__=='__main__':
  port=c.servir()
  with sync_playwright() as pw:
    nav=pw.chromium.launch(args=['--no-sandbox'])
    for peau in PX:
      for l,h in TL:
        p=c.ouvrir(nav,port,'athlete',peau,l,h,fige=True);p.wait_for_timeout(1500)
        def vue(n):
          pb=p.evaluate(c.AUDIT);p.screenshot(path=f'{D}/{peau}-{l}-{n}.png')
          for x in pb:print(f'{peau}-{l}-{n}',x['type'],x['el'],x['detail'],'«',x.get('texte','')[:40],'»')
          for x in dict.fromkeys(p.erreurs):print(f'{peau}-{l}-{n}','ERREUR',x)
          p.erreurs.clear()
        for n,js in ETATS:
          try:p.evaluate(js);p.wait_for_timeout(1700);vue(n)
          except Exception as e:print(peau,l,n,'PANNE',str(e).split('\n')[0][:160])
        p.evaluate("closeModal()");p.wait_for_timeout(500);p.evaluate("window.IL_FRESH=true;first115()");p.wait_for_timeout(1500)
        for i in range(9):
          vue(f'q{i}')
          if i==1:p.locator('#first115 .f-nm').fill('Camille')
          if not p.locator('#first115 .f-cta').count():break
          p.evaluate("document.querySelector('#first115 .f-cta').click()");p.wait_for_timeout(1500)
        p.context.close()
    nav.close()
