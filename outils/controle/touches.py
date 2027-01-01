#!/usr/bin/env python3
"""Touche chaque bouton de chaque écran et de chaque volet (carnet fictif, serveur simulé) et relève erreurs et textes cassés.
  python3 outils/controle/touches.py athlete|coach|volets [ecran,ecran…]     (athlète 12 min, coach 5 min, volets 4 min)
« E » = erreur JavaScript, « ! » = undefined ou NaN à l'écran, « ~ » = le banc a perdu la page (rechargement voulu : changement d'espace…)."""
import os,sys
A=sys.argv[1:];Q=A[0] if A else 'athlete';sys.argv=['x','--sortie','/tmp/touches'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from playwright.sync_api import sync_playwright
V=A[1].split(',') if len(A)>1 else {'athlete':c.ATHLETE,'coach':[x for x in c.COACH if x not in('@invite','@chat')]}.get(Q,[])
SEANCE="S.active||startWorkout('PULL',S.routines[1].items.map(i=>newExEntry(i.exId,i.sets,i.min,i.max,i.rest,i.group)),S.routines[1].id);openWorkout()"
VOLETS={'ajouter':"add117()",'ajouter une séance':"add117('seance')",'ajouter un programme':"add117('programme')",'séances toutes faites':"add117('pretes')",'aperçu toute faite':"add117('voir','full')",'mes programmes':"plans()",'aperçu séance':"routineSheet(S.routines[1].id)",'éditeur':"editRoutine(S.routines[0])",'fiche':"exSheet('bench')",'eau':"edit62('water')",'sommeil':"edit62('sleep')",
 'séance':SEANCE,"menu d'exercice":SEANCE+";exMenu(S.active.exercises[0])",'toute la séance':SEANCE+";setTimeout(()=>document.querySelector('#itinerary button').click(),300)",'échauffement':SEANCE+";warmSheet(S.active.exercises[0],recOf(S.active.exercises[0]))",'disques':"plateSheet(60)",'choisir':"pickExercise(()=>{})"}
PAGE="#app .page33 button,#app .page33 a,#app .mc49 button,#app .mc49 a,#app [onclick]"
MAUVAIS="()=>{const t=document.body.innerText,m=t.match(/undefined|\\bNaN\\b|\\[object|Invalid Date/);return m&&t.slice(Math.max(0,m.index-50),m.index+30).replace(/\\n/g,' ')}"
TOUCHE="([s,i])=>{const e=[...document.querySelectorAll(s)].filter(e=>e.offsetWidth)[i];if(!e)return null;const k=(e.getAttribute('aria-label')||e.innerText||e.className).trim().replace(/\\s+/g,' ').slice(0,46);if(/déconnect|supprimer mon compte|mettre fin|ordinateur|réinitial/i.test(k)||e.target==='_blank'||/^http/.test(e.getAttribute('href')||''))return 'X';e.click();return k}"
def ferme(d):
  try:d.dismiss()
  except Exception:pass
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox']);port=c.servir();n0=0;role='coach' if Q=='coach' else 'athlete'
  def neuf():
    p=c.ouvrir(nav,port,role,'core');p.on('dialog',ferme);p.on('popup',lambda q:q.close());p.wait_for_timeout(1200);return p
  p=neuf()
  def va(nom):
    p.evaluate("()=>{try{closeModal()}catch(e){};document.querySelector('#drawer.open')&&closeDrawer();if(S.active){S.active=null;document.querySelector('#workout').classList.remove('open')}}")
    if Q=='volets':p.evaluate("location.hash='seance';render()");p.wait_for_timeout(300);p.evaluate("g=>(0,eval)(g)",VOLETS[nom]);p.wait_for_timeout(900 if 'séance' in nom else 550)
    else:
      if role=='athlete':p.evaluate("location.hash='seance'");p.wait_for_timeout(250)
      c.aller(p,nom,role);p.wait_for_timeout(450)
  for nom in (VOLETS if Q=='volets' else V):
    S=PAGE if Q!='volets' else '#workout.open button' if nom=='séance' else '#modal.open #sheet :is(button,a,[onclick])'
    try:va(nom);n=p.evaluate("s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth).length",S)
    except Exception as e:print('~',nom,str(e).split('\n')[0][:140],flush=True);p.context.close();p=neuf();continue
    for i in range(min(n,70)):
      try:
        if i:va(nom)
        r=p.evaluate(TOUCHE,[S,i])
        if not r or r=='X':continue
        n0+=1;p.wait_for_timeout(430);b=p.evaluate(MAUVAIS)
        if b:print('!',nom,'«',r,'»',b,flush=True)
        if p.erreurs:print('E',nom,'«',r,'»',p.erreurs[-1][:220],flush=True);p.erreurs.clear()
      except Exception as e:
        print('~',nom,i,str(e).split('\n')[0][:110],flush=True)
        try:p.context.close()
        except Exception:pass
        p=neuf()
  print(Q,':',n0,'touches');nav.close()
