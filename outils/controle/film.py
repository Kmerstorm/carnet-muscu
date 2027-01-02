#!/usr/bin/env python3
"""Pellicule d’un geste : animations ralenties, une image toutes les ~50 ms, pour juger le mouvement à l’œil.
  python3 outils/controle/film.py /tmp/film/a core|gympt cocher histo-ouvrir ajouter-pretes …   → /tmp/film/a-<geste>.jpg"""
import sys,os,io
A=sys.argv[1:];O=A[0];PX=A[1];W=A[2:];sys.argv=['x','--sortie','/tmp/film'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import controle as c
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
G={ # nom:(préparation, geste, durée réelle ms)
 'onglet':("location.hash='seance'","document.querySelector('#nav [href=\"#progres\"],#nav [data-v=progres]').click()",480),
 'ajouter':("location.hash='seance'","add117()",420),
 'ajouter-etape':("add117()","document.querySelector('#sheet [data-to=seance]').click()",420),
 'ajouter-pretes':("add117('seance')","document.querySelector('#sheet [data-to=pretes]').click()",420),
 'pretes-duree':("add117('pretes')","document.querySelector('#sheet [data-v=\"30\"]').click()",420),
 'fermer':("add117()","closeModal()",300),
 'demarrer':("location.hash='seance'","document.querySelector('#app [data-a=navSeance]').click()",420),
 'cocher':("document.querySelector('#app [data-a=navSeance]').click();setTimeout(()=>document.querySelector('.qs-go').click(),900);setTimeout(()=>document.querySelector('#launch34')?.click(),2500)","document.querySelector('#workout .chk').click()",720),
 'menu':("location.hash='seance'","document.querySelector('#hub').click()",480),
 'fiche':("location.hash='exercices'","exSheet(S.sessions[0].exercises[0].exId)",480),
 'eau':("location.hash='seance';setTimeout(()=>document.querySelector('.ob115').scrollIntoView({block:'center'}),500)","(document.querySelector('.ob115 .wa')).click()",600),
 'deplier':("location.hash='historique'","document.querySelectorAll('.h2-r')[1].click()",480),
 'segment':("location.hash='progres'","document.querySelectorAll('.seg97 button')[2].click()",420),
 'histo':("location.hash='progres'","document.querySelector('.mq-tabs [href=\"#historique\"],.mq-tabs [data-id=historique]')?.click()||[...document.querySelectorAll('.mq-tabs>*')].find(e=>/Historique/.test(e.innerText)).click()",420),
 'verre':("location.hash='objectifs'","document.querySelector('.ob62-btn.big').click()",700),
 'retour':("add117('seance')","document.querySelector('#sheet [data-to=\"\"]').click()",420),
 'histo-ouvrir':("location.hash='historique';setTimeout(()=>scrollTo(0,420),700)","[...document.querySelectorAll('.h2-c')].find(e=>e.getBoundingClientRect().top>80).querySelector('button,.h2-h,summary').click()",420),
 'histo-fermer':("location.hash='historique';setTimeout(()=>{scrollTo(0,420);document.querySelector('.h2-r').click()},700)","document.querySelector('.h2-r').click()",420),
 'histo-autre':("location.hash='historique';setTimeout(()=>{scrollTo(0,420);document.querySelector('.h2-r').click()},700)","document.querySelectorAll('.h2-r')[2].click()",420),
 'suivant':("startWorkout('PULL',S.routines[1].items.map(i=>newExEntry(i.exId,i.sets,i.min,i.max,i.rest,i.group)),S.routines[1].id)","[...document.querySelectorAll('#workout button')].find(e=>/^Suivant/.test(e.innerText.trim())&&e.offsetWidth).click()",420),
 'terminer':("startWorkout('PULL',S.routines[1].items.map(i=>newExEntry(i.exId,i.sets,i.min,i.max,i.rest,i.group)),S.routines[1].id)","[...document.querySelectorAll('#workout button')].find(e=>/Terminer/.test(e.innerText)&&e.offsetWidth).click()",420),
 'reduire':("startWorkout('PULL',S.routines[1].items.map(i=>newExEntry(i.exId,i.sets,i.min,i.max,i.rest,i.group)),S.routines[1].id)","document.querySelector('#workout header button,#workout .wk-top button,#workout button').click()",420),
 'seance-apercu':("location.hash='seance'","routineSheet(S.routines[1].id)",420),
 'plans':("location.hash='seance'","plans()",420),
 'eau-plus':("edit62('water')","document.querySelector('[data-w=\"500\"]').click()",700),
 'q-suite':("window.IL_FRESH=true;first115();setTimeout(()=>document.querySelector('#first115 .f-cta').click(),900)","document.querySelector('#first115 .f-cta').click()",900),
}
with sync_playwright() as pw:
  nav=pw.chromium.launch(args=['--no-sandbox'])
  for g in W:
    prep,js,ms=G[g];p=c.ouvrir(nav,c.servir(),'athlete',PX,fige=False);p.wait_for_timeout(1500);p.evaluate(prep);p.wait_for_timeout(1600 if g!='cocher' else 5000)
    s=p.context.new_cdp_session(p);s.send('Animation.enable');s.send('Animation.setPlaybackRate',{'playbackRate':.1})
    F=[Image.open(io.BytesIO(p.screenshot()))];import time
    p.evaluate("()=>{"+js+"}");t=time.time();n=0
    while n<9:
      a=(time.time()-t)*100;F.append(Image.open(io.BytesIO(p.screenshot(animations='allow'))));F[-1].info['t']=a;n+=1
      d=(n*ms/9)/100-(time.time()-t);
      if d>0:p.wait_for_timeout(d*1000)
    w=250;I=[f.convert('RGB').resize((w,int(f.height*w/f.width))) for f in F];o=Image.new('RGB',(len(I)*(w+4),I[0].height+14),'#777');d=ImageDraw.Draw(o)
    for k,(i,f) in enumerate(zip(I,F)):o.paste(i,(k*(w+4),14));d.text((k*(w+4)+2,1),'avant' if not k else f"{f.info['t']:.0f} ms")
    o.save(f'{O}-{g}.jpg',quality=85);print(g,p.erreurs);p.context.close()
  nav.close()
