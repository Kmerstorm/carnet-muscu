#!/usr/bin/env python3
"""Banc de contrôle REPUSH : ouvre repush-serv/ avec un carnet fictif, passe sur tous les écrans, mesure et photographie.

  python3 outils/controle/controle.py                 tout (design + vitesse)
  python3 outils/controle/controle.py design          design seulement
  python3 outils/controle/controle.py vitesse         vitesse seulement
  option  --vues seance,profil   limite les écrans     --sortie /tmp/controle

Aucun appel ne sort vers le vrai serveur : tout ce qui n'est pas local est coupé ou simulé.
Sorties : rapport.json, resume.txt et une image par écran dans le dossier de sortie.
"""
import functools,http.server,json,os,sys,threading,time
from playwright.sync_api import sync_playwright
def opt(n,d):return sys.argv[sys.argv.index(n)+1] if n in sys.argv else d
ICI=os.path.dirname(os.path.abspath(__file__));RACINE=os.path.abspath(opt('--racine',os.path.join(ICI,'..','..'))) # --racine : contrôler une autre version (git archive) avec ce banc
SORTIE=opt('--sortie','/tmp/controle');MODE=next((a for a in sys.argv[1:] if a in('design','vitesse','parcours')),'tout')
ATHLETE=['seance','exercices','progres','stats','records','historique','profil','corps','charges','reglages','objectifs','applis','import','coachs','demandes','mycoach','muscles','cycle','croiser','bilan','photos','my:training','my:food','my:feedback','my:chat','my:form','my:privacy','my:metrics']
COACH=['','library','studio','cprofile','agenda68','meals','diet82','people','reviews','@','@metrics','@training','@food','@feedback','@chat','@form','@invite']
ORDI=['','people','library','studio','meals','agenda68','reviews','cprofile','@','@metrics','@training','@food','@feedback','@chat']
if '--vues' in sys.argv:ATHLETE=[v for v in opt('--vues','').split(',') if not v.startswith('coach:')];COACH=[v[6:] for v in opt('--vues','').split(',') if v.startswith('coach:')]
os.makedirs(SORTIE,exist_ok=True)
CARNET=open(os.path.join(RACINE,'android/essais/carnet-fictif.json'),encoding='utf8').read()

class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def servir():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Muet,directory=RACINE));threading.Thread(target=s.serve_forever,daemon=True).start();return s.server_port

def progression():
    d=json.loads(CARNET);T={'drop':'drop'}
    return {'sessions':[{'t':x['date'],'name':x['name'],'free':i%9==0,'d':{'dur':x.get('duration',0),'ex':[{'id':e['exId'],'n':e['exId'],'note':'','sets':[{'k':q.get('kg') or 0,'r':q['reps'],'rpe':q.get('rpe'),**({'y':'drop'} if q.get('drop') else {})} for q in e['sets'] if not q.get('warm') and q.get('reps')]} for e in x['exercises']]}} for i,x in enumerate(sorted((x for x in d['sessions'] if x.get('exercises')),key=lambda x:-x['date']))],'body':sorted(d['body'],key=lambda x:x['t']),'goals':{'week':4,'sleep':8,'kcal':2300,'lifts':[{'id':'bench','n':'Développé couché barre','sets':4,'reps':6,'kg':80}]}}
DEPART=int(time.time()*1000) # fixe : une heure recalculée à chaque appel passait pour un nouveau message, d'où un bandeau « Message de Camille » partout
def equipe():
    "Espace coach réaliste : un athlète à jour, un en retard, un bilan à lire, une invitation."
    n=DEPART;j=864e5
    base=lambda i,nom,**k:{**FICHE,'id':'a%d'%i,'name':nom,'shares':{},'trend':{'n':8,'up':6},'last':n-j,'week':'','form':['Prise de muscle','Intermédiaire','4 jours','Salle complète','Aucune','Épaule droite à ménager','1 h'],'assignment':{'key':'k1','name':'Push Pull Legs','accepted':n-40*j,'routines':json.loads(CARNET)['routines']},**k}
    return [base(1,'Alex',pay={'state':'paid','label':'Suivi mensuel','until':time.strftime('%Y-%m-%d',time.localtime(time.time()+20*86400))},chat=[{'by':'premium','msg':'Séance validée, la dernière série était dure.','time':n-2*j},{'by':'coach','msg':'Parfait, on garde la même charge.','time':n-j}],feedback=[{'by':'premium','msg':'Semaine du 14/12\nSéances réalisées · 4\nFatigue /10 · 5','time':n-j}]),
            base(2,'Inès Marchand-Delacroix',last=n-12*j,trend={'n':5,'up':0},pay={'state':'late','label':'','until':''}),base(3,'Hugo',assignment=None,form=None,training=None,food=None),{**base(4,'Léa'),'linked':False,'share':False,'invite':'essai-invitation','until':n+5*j,'assignment':None}]
def annuaire():
    "Annonces de coachs avec de vraies formes de photo de profil : portrait, paysage, sans photo."
    import base64,glob,io
    from PIL import Image
    F=[glob.glob(os.path.join(RACINE,'repush-serv/as/'+n+'*.webp'))[0] for n in ('3e3f38a1','a8d44810')]
    def photo(f,portrait):
        i=Image.open(f).convert('RGB');w,h=i.size;r=3/4 if portrait else 4/3;W=min(w,h*r);H=W/r;i=i.crop((int((w-W)/2),0,int((w+W)/2),int(H)));i.thumbnail((320,320));b=io.BytesIO();i.save(b,'JPEG',quality=80);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
    n=int(time.time()*1000);b={'details':'Coach depuis dix ans, en salle et en ligne.\nBilan toutes les semaines.','langs':['Français'],'lead':None,'reviews':[],'count':0,'stars':None,'verified':False,'online':True,'price':60}
    return [{**b,'coach':'c1','title':'Camille Durand','city':'Lyon 3e','specs':['Prise de masse','Force'],'photo':photo(F[0],True),'verified':True,'count':12,'stars':4.7,'reviews':[{'id':'r1','stars':5,'body':'Suivi sérieux, réponses rapides.','t':n-9e8,'mine':False}]},
            {**b,'coach':'c2','title':'Yanis Benali','city':'Paris 11e','specs':['Perte de poids'],'photo':photo(F[1],False),'price':90},{**b,'coach':'c3','title':'Inès Marchand-Delacroix','city':'','specs':['Remise en forme','Prépa compétition','Performance'],'photo':None,'lead':{'reply':''}}]
FICHE={'id':'sample','name':'Alex','coach':'Camille','owner':'essai','member':'autre','linked':True,'share':True,'training':{'msg':'Haut du corps'},'food':{'msg':'Déjeuner'},'chat':[],'feedback':[]}
def ouvrir(nav,port,role='athlete',peau='core',l=390,h=844,frein=1,echelle=1,fige=False):
    ordi=l>=1024;ctx=nav.new_context(viewport={'width':l,'height':h},device_scale_factor=echelle,is_mobile=not ordi,has_touch=not ordi,service_workers='block',locale='fr-FR',timezone_id='Europe/Paris')
    p=ctx.new_page();p.erreurs=[]
    if fige: # même heure de départ (16 h) à chaque passage : sinon la photo de fond tourne (et le grain change) et tout paraît modifié
        p.add_init_script("{const V=Date,t0=new V();t0.setHours(16,0,0,0);const d=t0-performance.timeOrigin,n=()=>V.now()+d;window.Date=class extends V{constructor(...a){a.length?super(...a):super(n())}static now(){return n()}};let g=7;Math.random=()=>{g=(g*16807)%2147483647;return g/2147483647}}")
    p.on('pageerror',lambda e:p.erreurs.append('JS : '+str(e)[:240]))
    p.on('response',lambda r:p.erreurs.append(f'{r.status} {r.url[-80:]}') if r.status>399 and '127.0.0.1' in r.url and 'favicon' not in r.url else None)
    p.on('dialog',lambda d:d.dismiss())
    def route(r):
        u=r.request.url
        if '127.0.0.1' in u or u.startswith(('data:','blob:')):return r.continue_()
        if '/functions/v1/repush' in u and '"op":"progress"' in (r.request.post_data or '').replace(' ',''):return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},body=json.dumps({'account':'essai','progress':progression()}))
        if '/functions/v1/repush' in u and '"op":"directory"' in (r.request.post_data or '').replace(' ',''):return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},body=json.dumps({'account':'essai','directory':annuaire()}))
        if '/functions/v1/repush' in u:return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},body=json.dumps({'account':'essai','role':'coach' if role=='coach' else 'premium','rows':equipe() if role=='coach' else [{**equipe()[0],'id':'a1','name':'Alex','coach':'Camille','shares':{'body':True},'report':{'questions':[{'q':'Séances réalisées','k':'number'},{'q':'Fatigue /10','k':'note'},{'q':'Poids (kg)','k':'number'},{'q':'Douleur inhabituelle','k':'yes'},{'q':'Ressenti, stress et alimentation','k':'text'}],'day':6,'remind':True}}],'limit':10 if role=='coach' else None,'leads':[],'past':[],'agenda':[]}))
        if '/auth/v1/user' in u:return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},body=json.dumps({'id':'essai','email':'essai@example.invalid','app_metadata':{'serv_role':role},'user_metadata':{}}))
        if 'supabase.co' in u:return r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},body='[]')
        return r.abort()
    ctx.route('**/*',route)
    c=json.loads(CARNET);c['settings']['skin']=peau
    if fige:lundi=int(time.time()//86400*86400-time.localtime().tm_wday*86400-3600)*1000;c['settings'].update(cycles97=[{'id':'c1','name':'Force hiver','start':lundi-28*86400000,'weeks':8,'ses':4,'sets':68,'light':True}],mus97={'chest':12,'lats':14,'quads':10})
    p.goto(f'http://127.0.0.1:{port}/repush-serv/manifest.webmanifest')
    p.evaluate("""([d,role])=>{const s=(k,v)=>localStorage.setItem(k,typeof v=='string'?v:JSON.stringify(v))
     s('serv70.auth',{access_token:'x',refresh_token:'x',until:Date.now()+9e8});s('serv83.who',{id:'essai',role,personal:true,subscribed:true,email:'essai@example.invalid'})
     s('serv70.essai.surcharge.v1',d);s('serv70.essai.ironlog.profiles',[{id:'main',name:'Alex'}]);s('serv70.essai.ironlog.cur','main')
     s('look76',JSON.parse(d).settings.skin=='core'?'dark':'light')}""",[json.dumps(c),role])
    if role=='coach':p.evaluate("v=>localStorage.setItem('serv70.essai.studio51.main',v)",json.dumps([{'id':'p1','name':'Push Pull Legs','routines':c['routines']},{'id':'p2','name':'Full body','routines':[]}])) # bibliothèque du coach : un programme complet, un brouillon
    if frein>1:ctx.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':frein})
    t=time.time();p.goto(f'http://127.0.0.1:{port}/repush-serv/app.html'+('#mycoach-coach' if role=='coach' else ''))
    p.wait_for_function("typeof render=='function'&&!document.getElementById('boot78')&&document.querySelector('#app')?.innerText.length>20",timeout=60000)
    p.ouverture=round((time.time()-t)*1000)
    if role=='coach':
        p.wait_for_timeout(900);p.evaluate("[...document.querySelectorAll('.portal53')].find(e=>/Coach/.test(e.innerText))?.click()");p.wait_for_timeout(1200)
    return p

AUDIT=r"""()=>{
 const out=[],W=innerWidth,seen=new Set()
 const nom=e=>{const c=typeof e.className=='string'?e.className.trim().split(/\s+/).slice(0,3).join('.'):'';return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(c?'.'+c:'')}
 const add=(type,e,d)=>{const k=type+nom(e)+d;if(seen.has(k))return;seen.add(k);const r=e.getBoundingClientRect();out.push({type,el:nom(e),detail:d,texte:(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,50),x:Math.round(r.x),y:Math.round(r.y+scrollY),l:Math.round(r.width),h:Math.round(r.height)})}
 const rgb=s=>{const m=s.match(/[\d.]+/g)?.map(Number);return m?[m[0],m[1],m[2],m[3]??1]:[0,0,0,0]}
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])}
 if(document.documentElement.scrollWidth>W+1)out.push({type:'debordement-page',el:'html',detail:document.documentElement.scrollWidth+' px pour '+W})
 const clair=document.documentElement.dataset.skin=='gympt'
 for(const e of document.querySelectorAll('body *')){
  if(e.closest('svg')&&e.tagName!='svg')continue
  const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue
  const s=getComputedStyle(e);if(s.visibility=='hidden'||s.display=='none'||+s.opacity<.05)continue
  if(e.checkVisibility&&!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
  let scroller=false,cache=false;for(let a=e.parentElement;a&&a!=document.body;a=a.parentElement){const o=getComputedStyle(a);if(/auto|scroll/.test(o.overflowX))scroller=true;if(/hidden|clip/.test(o.overflowX))cache=true}
  if(!scroller&&!cache&&s.position!='fixed'&&(r.right>W+2||r.left<-2)&&r.width<W*1.6)add('hors-ecran',e,Math.round(r.left)+'→'+Math.round(r.right))
  const txt=[...e.childNodes].some(n=>n.nodeType==3&&n.data.trim())
  if(txt){
   if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&/hidden|clip/.test(s.overflowX)&&s.textOverflow!='ellipsis')add('texte-coupe',e,'largeur '+e.scrollWidth+'/'+e.clientWidth)
   if(e.scrollHeight>e.clientHeight+4&&e.clientHeight&&/hidden|clip/.test(s.overflowY)&&s.webkitLineClamp=='none')add('texte-coupe',e,'hauteur '+e.scrollHeight+'/'+e.clientHeight)
   if(parseFloat(s.fontSize)<10.5)add('texte-minuscule',e,s.fontSize)
   const rg=document.createRange();rg.selectNodeContents(e);const t=rg.getBoundingClientRect(),b=e.closest('button,a,.chip,[role=button]')
   if(b){const q=b.getBoundingClientRect(),bs=getComputedStyle(b);if((bs.borderLeftWidth!='0px'&&rgb(bs.borderLeftColor)[3]>.05||rgb(bs.backgroundColor)[3]>.03)&&!/auto|scroll|hidden/.test(s.overflowX)&&(t.left<q.left+3||t.right>q.right-3)&&t.width>8)add('texte-colle-au-bord',b,Math.round(t.left-q.left)+' / '+Math.round(q.right-t.right)+' px')}
   let bg=[0,0,0,0],img=false;for(let a=e;a;a=a.parentElement){const o=getComputedStyle(a);if(o.backgroundImage!='none'){img=true;break}const c=rgb(o.backgroundColor);if(c[3]>.95){bg=c;break}if(c[3]>.05){img=true;break}}
   if(!img&&bg[3]){const c=rgb(s.color);if(c[3]>.95){const A=lum(c),B=lum(bg),k=(Math.max(A,B)+.05)/(Math.min(A,B)+.05);if(k<3)add('contraste',e,k.toFixed(1)+' : 1')}}
  }
  const agit=e.matches('button,a[href],[role=button],select,input:not([type=hidden])')
  const z=getComputedStyle(e,'::before'),zl=z.content!='none'&&z.position=='absolute'?Math.max(r.width,parseFloat(z.width)||0):r.width,zh=z.content!='none'&&z.position=='absolute'?Math.max(r.height,parseFloat(z.height)||0):r.height
  if(agit&&(zl<30||zh<30)&&!(e.tagName=='A'&&s.display=='inline')&&!e.matches('input[type=checkbox],input[type=radio],input[type=range]'))add('trop-petit-au-doigt',e,Math.round(r.width)+'×'+Math.round(r.height))
  const rad=parseFloat(s.borderTopLeftRadius),bord=parseFloat(s.borderTopWidth)>0&&parseFloat(s.borderLeftWidth)>0&&parseFloat(s.borderRightWidth)>0&&rgb(s.borderTopColor)[3]>.04,fond=rgb(s.backgroundColor)[3]>.06||e.tagName=='IMG'
  if((bord||fond)&&rad<6&&r.width>56&&r.height>36&&r.width<W-1&&!cache&&!e.closest('table'))add('coins-carres',e,'rayon '+rad+' px')
 }
 if(clair&&!document.documentElement.hasAttribute('data-coach58')){ // restes violets de l'ancien thème clair (les logos d'applis et les couleurs de programme sont voulus)
  const violet=t=>{for(const m of t.matchAll(/rgba?\(([\d., ]+)\)/g)){const v=m[1].split(',').map(Number);if((v[3]??1)<.3)continue;const [r,g,b]=v.map(x=>x/255),M=Math.max(r,g,b),d=M-Math.min(r,g,b);if(d<.045)continue;const h=((M==r?((g-b)/d)%6:M==g?(b-r)/d+2:(r-g)/d+4)*60+360)%360;if(h>250&&h<310)return m[0]}}
  for(const e of document.querySelectorAll('body *')){if(e.closest('.lg62,.cat62,[style*="--dot"],.hw-av,.hw-avs')||e.checkVisibility&&!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue
   for(const ps of [null,'::before']){const s=getComputedStyle(e,ps);if(ps&&s.content=='none')continue;const v=violet(s.backgroundColor+' '+s.backgroundImage+' '+(s.borderTopWidth!='0px'?s.borderTopColor:'')+(!ps&&[...e.childNodes].some(n=>n.nodeType==3&&n.data.trim())?' '+s.color:'')+(e.tagName=='path'?' '+s.fill:''));if(v)add('couleur-autre-theme',e,(ps||'')+v)}}}
 for(const e of document.querySelectorAll('.back32')){const r=e.getBoundingClientRect();if(r.width&&e.closest('.open')&&r.bottom<innerHeight-2)add('fond-trop-court',e,Math.round(r.bottom)+' px sur '+innerHeight)}
 const top=document.querySelector('.mq-top,.mc49 header,header');if(top){const r=top.getBoundingClientRect();if(r.top+scrollY>28)out.push({type:'entete-trop-basse',el:nom(top),detail:Math.round(r.top+scrollY)+' px'})}
 return out}"""

def aller(p,v,role):
    if role=='coach':p.evaluate("v=>{if(view!=='mycoach-coach')location.hash='mycoach-coach';const a=v[0]=='@';goto50(a?v.slice(1):v,a?(v=='@invite'?'a4':'a1'):null)}",v)
    elif v[:3]=='my:':p.evaluate("v=>{if(view!=='mycoach')location.hash='mycoach';goto50(v,'a1')}",v[3:])
    else:p.evaluate("v=>{location.hash=v}",v)
def design(nav,port,R):
    configs=[('athlete','core',390,844),('athlete','gympt',390,844),('coach','core',390,844),('coach','core',1280,800),('athlete','core',320,640),('athlete','gympt',430,932)]
    for role,peau,l,h in configs:
        p=ouvrir(nav,port,role,peau,l,h,fige=True);p.wait_for_timeout(1500);nom0=f'{role}-{peau}-{l}'
        for v in ((ORDI if l>1000 and '--vues' not in sys.argv else COACH) if role=='coach' else ATHLETE):
            p.erreurs.clear();cle=f'{nom0}-{v or "accueil"}'
            try:
                aller(p,v,role);p.wait_for_timeout(900);p.evaluate("scrollTo(0,0)")
                pb=p.evaluate(AUDIT);H=p.evaluate("Math.min(document.documentElement.scrollHeight,3000)")
                p.set_viewport_size({'width':l,'height':max(h,H)});p.wait_for_timeout(350);p.screenshot(path=f'{SORTIE}/{cle}.png');p.set_viewport_size({'width':l,'height':h})
            except Exception as e:pb=[{'type':'ecran-en-panne','el':v,'detail':str(e).split('\n')[0][:200]}]
            R['design'][cle]=pb+[{'type':'erreur','el':'','detail':x} for x in dict.fromkeys(p.erreurs)]
        if role=='athlete' and '--vues' not in sys.argv and l<430: # réglage « Taille · Normal »
            p.evaluate("document.documentElement.style.zoom=''")
            for v in('seance','progres','historique','profil','reglages','objectifs','exercices'):
                cle=f'{nom0}-normal-{v}';aller(p,v,role);p.wait_for_timeout(800);p.evaluate("scrollTo(0,0)");R['design'][cle]=p.evaluate(AUDIT);p.screenshot(path=f'{SORTIE}/{cle}.png')
            p.evaluate("applyTheme()");p.wait_for_timeout(300)
        if role=='athlete':
            for nom,js in [('menu',"document.querySelector('#hub')?.click()"),('panneau-profil',"document.querySelector('.switch40')?.click()"),('demarrer',"document.querySelector('#app [data-a=navSeance]')?.click()"),('seance-en-cours',"document.querySelector('.qs-go')?.click();setTimeout(()=>[...document.querySelectorAll('button,a')].find(e=>/Toucher pour passer/.test(e.innerText)&&e.offsetWidth)?.click(),900)"),('repos',"startRest(90)"),('menu-exercice',"[...document.querySelectorAll('#workout button')].find(e=>e.offsetWidth&&/options/i.test(e.getAttribute('aria-label')||e.title||'')||e.offsetWidth&&e.dataset.w=='menu')?.click()"),
               ('fin-de-seance',"closeModal();stopRest();setTimeout(()=>[...document.querySelectorAll('#workout .chk')].find(e=>e.offsetWidth)?.click(),400);setTimeout(()=>[...document.querySelectorAll('#workout button')].find(e=>/Terminer/.test(e.innerText)&&e.offsetWidth)?.click(),1200);setTimeout(()=>document.querySelector('#mOk')?.click(),2200)"),
               ('liste-exercices',"document.querySelector('#okFin')?.click();closeModal();location.hash='exercices';setTimeout(()=>document.querySelector('[data-cat=Tout]')?.click(),700)"),('fiche-exercice',"document.querySelector('[data-a=openEx]')?.click()"),
               ('seance-ouverte',"closeModal();location.hash='historique';setTimeout(()=>document.querySelectorAll('.h2-r')[1].click(),700)"),('modifier-seance',"document.querySelector('[data-a=editSess]')?.click()"),('ajouter-mesure',"closeModal();location.hash='corps';setTimeout(()=>[...document.querySelectorAll('#app button')].find(e=>/Ajouter/.test(e.innerText)).click(),700)"),
               ('programmes',"closeModal();location.hash='seance';setTimeout(()=>document.querySelector('#app .hw-add')?.click(),700)"),('analyse',"closeModal();progTab='analyse';location.hash='progres'"),('courbe',"progTab='ex';render()"),
               ('playlists',"location.hash='seance';setTimeout(()=>musicToggle64(),700)"),*[(f'annee-{i}',"document.querySelector('#music64').hidden=true;openWrapped();clearTimeout(WR.t)" if i==1 else "wrGo(WR.i+1);clearTimeout(WR.t)") for i in range(1,9)]]:
                if '--vues' in sys.argv:break
                p.erreurs.clear();cle=f'{nom0}-{nom}'
                try:
                    if nom in('menu','panneau-profil','demarrer'):
                        p.evaluate("location.hash='seance'");p.evaluate("closeDrawer();closeModal()");p.wait_for_timeout(700)
                    p.evaluate(js);p.wait_for_timeout(4200 if nom in('seance-en-cours','fin-de-seance') else 1900);pb=p.evaluate(AUDIT);p.screenshot(path=f'{SORTIE}/{cle}.png')
                except Exception as e:pb=[{'type':'ecran-en-panne','el':nom,'detail':str(e).split('\n')[0][:200]}]
                R['design'][cle]=pb+[{'type':'erreur','el':'','detail':x} for x in dict.fromkeys(p.erreurs)]
        p.context.close()

VITESSE=r"""async v=>{
 const longues=[],o=new PerformanceObserver(l=>longues.push(...l.getEntries().map(x=>Math.round(x.duration))));o.observe({entryTypes:['longtask']})
 const raf=()=>new Promise(r=>requestAnimationFrame(r)),t=performance.now();location.hash=v;await new Promise(r=>setTimeout(r,0));await raf();await raf();const affichage=Math.round(performance.now()-t)
 await new Promise(r=>setTimeout(r,900));const n=longues.length
 const H=document.documentElement.scrollHeight-innerHeight,img=[];let a=performance.now();const s0=performance.now()
 while(performance.now()-s0<1200){const k=(performance.now()-s0)/1200;scrollTo(0,H*k);await raf();const b=performance.now();img.push(b-a);a=b}
 scrollTo(0,0);o.disconnect();img.sort((x,y)=>x-y)
 const vis=[...document.querySelectorAll('*')].filter(e=>e.getClientRects().length)
 return {affichage,longues:longues.slice(0,n),blocage:longues.slice(0,n).reduce((a,b)=>a+Math.max(0,b-50),0),defile_median:+img[img.length>>1].toFixed(1),defile_p95:+img[Math.floor(img.length*.95)].toFixed(1),saccades:img.filter(x=>x>34).length,images:img.length,noeuds:document.querySelectorAll('*').length,flous:vis.filter(e=>{const s=getComputedStyle(e);return s.backdropFilter&&s.backdropFilter!='none'}).length,anims_infinies:document.getAnimations().filter(x=>x.playState=='running'&&x.effect?.getTiming().iterations===Infinity).length}}"""
GESTES=r"""async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),f=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),R={},$=s=>document.querySelector(s)
 const G=[['toute la liste',"location.hash='exercices';document.querySelector('[data-mode=Tous]')?.click()",()=>$('[data-cat=Tout]').click()],['taper une lettre',"location.hash='exercices';{const q=document.querySelector('#exQ');if(q){q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))}}",()=>{const q=$('#exQ');q.value='e';q.dispatchEvent(new Event('input',{bubbles:true}))}],['menu',"exQ='';closeDrawer();location.hash='seance'",()=>$('#hub').click()],['ouvrir une séance passée',"closeDrawer();location.hash='historique'",()=>document.querySelectorAll('.h2-r')[1].click()],['fiche exercice',"closeModal();location.hash='seance'",()=>exSheet(S.sessions[0].exercises[0].exId)]]
 for(const [n,avant,geste] of G){const a=[];for(let i=0;i<6;i++){(0,eval)(avant);await W(800);const t=performance.now();geste();await f();a.push(performance.now()-t);await W(500)}R[n]=Math.round(a.sort((x,y)=>x-y)[3])}
 closeModal();return R}"""
def vitesse(nav,port,R):
    for peau in('core','gympt'):
        ouv=[]
        for i in range(3):
            p=ouvrir(nav,port,'athlete',peau,frein=4);ouv.append(p.ouverture)
            if i<2:p.context.close()
        p.wait_for_timeout(4000);V={'ouverture_ms':sorted(ouv)[1],'ecrans':{}}
        c=p.context.new_cdp_session(p);c.send('Performance.enable');m=lambda:{x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
        for v in [x for x in ATHLETE[1:] if x[:3]!='my:']+ATHLETE[:1]:
            a=[p.evaluate(VITESSE,v)]
            p.evaluate("location.hash='seance'" if v!='seance' else "location.hash='profil'");p.wait_for_timeout(500);a.append(p.evaluate(VITESSE,v))
            V['ecrans'][v]=min(a,key=lambda x:x['affichage'])
        p.evaluate("location.hash='seance'");p.wait_for_timeout(1500);x=m();p.wait_for_timeout(4000);y=m()
        V['repos_4s']={k:round(y[k]-x[k],3) for k in('LayoutCount','RecalcStyleCount','ScriptDuration','TaskDuration')}
        V['gestes']=p.evaluate(GESTES)
        V['memoire_mo']=round(y['JSHeapUsedSize']/1e6,1);R['vitesse'][peau]=V;p.context.close()
    app=os.path.join(RACINE,'repush-serv/app.html');R['poids_ko']={'app.html':os.path.getsize(app)//1024,'as':sum(os.path.getsize(os.path.join(d,f)) for d,_,n in os.walk(os.path.join(RACINE,'repush-serv/as')) for f in n)//1024}

def parcours(nav,port,R):
    """Séance complète avec le carnet fictif : démarrer, valider, repos, recharger, terminer, retrouver la séance."""
    P=R['parcours']={}
    for peau in('core','gympt'):
        p=ouvrir(nav,port,'athlete',peau);p.wait_for_timeout(1500);T={};n0=p.evaluate("S.sessions.length");avant=p.evaluate("JSON.stringify(S.sessions)")
        try:
            p.evaluate("document.querySelector('#app [data-a=navSeance]').click()");p.wait_for_timeout(900);p.evaluate("document.querySelector('.qs-go').click()");p.wait_for_timeout(5500)
            T['séance démarrée']=p.evaluate("!!S.active&&S.active.exercises.length>0")
            nu="[...document.querySelectorAll('#workout>*')].every(e=>e.style.contentVisibility!='hidden')&&document.querySelector('#workout .srow.focusSet').getBoundingClientRect().height>30&&!launch33.hold"
            T['écran de départ passé : séance entière']=p.evaluate(nu)
            # départ touché aussitôt pour passer : la séance doit être là tout de suite
            T['départ passé d’un toucher : séance entière']=p.evaluate("()=>{launch33(true);document.querySelector('#launch34').click();return !document.querySelector('#launch34')&&"+nu+"}")
            p.locator('#workout .chk').first.click(timeout=8000);p.wait_for_timeout(900)
            T['série validée']=p.evaluate("S.active.exercises[0].sets[0].done===true||!!S.active.exercises[0].sets[0].done");T['repos lancé']=p.evaluate("!!rest.iv")
            p.reload();p.wait_for_function("typeof render=='function'&&!document.getElementById('boot78')");p.wait_for_timeout(2500)
            T['séance retrouvée après rechargement']=p.evaluate("!!S.active&&!!S.active.exercises[0].sets[0].done")
            T['historique intact']=p.evaluate("a=>JSON.stringify(S.sessions)===a",avant)
            T['retour écran par écran']=p.evaluate("async()=>{for(const v of ['exercices','progres','historique','profil','seance']){location.hash=v;await new Promise(r=>setTimeout(r,350));if(view!==v)return false}return true}")
            p.evaluate("openWorkout()");p.wait_for_timeout(900);p.evaluate("[...document.querySelectorAll('#workout button')].find(e=>/Terminer/.test(e.innerText)&&e.offsetWidth).click()");p.wait_for_timeout(700);p.evaluate("document.querySelector('#mOk').click()");p.wait_for_timeout(2000)
            T['séance terminée et enregistrée']=p.evaluate("n=>!S.active&&S.sessions.length===n+1",n0)
            T['records de fin de séance visibles']=p.evaluate("[...document.querySelectorAll('#sheet .prc')].every(e=>getComputedStyle(e).opacity=='1')")
            p.evaluate("document.querySelector('#okFin').click()");p.wait_for_timeout(900)
            # accueil réaffiché bloc par bloc (patch78) : identique à un affichage complet
            T['accueil réaffiché : identique au complet']=p.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),n=()=>{const c=document.querySelector('#app').cloneNode(true);c.querySelector('.page33').removeAttribute('style');return c.innerHTML.replace(/ (data-ready|aria-expanded)="[^"]*"/g,'').replace(/ style=""/g,'').replace(/\\d+:\\d\\d/g,'')},o=patch78;let vu=0,ok=true;location.hash='seance';await W(700);
             for(const f of [()=>water62(250),()=>water62(-250),async()=>{document.querySelector('#app [data-a=navSeance]').click();await W(900);document.querySelector('.qs-go').click();await W(5000)},()=>closeWorkout(),()=>{S.active=null;Store.saveActive();render()}]){patch78=function(){const r=o.apply(this,arguments);vu+=r;return r};await f();await W(900);const a=n();if(document.querySelector('#workout.open'))continue;patch78=()=>false;render();await W(500);ok=ok&&a===n()}patch78=o;return ok&&vu>=2}""")
            T['bouton retour : menu, fiche, playlists, bilan annuel']=p.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t));location.hash='historique';await W(500);location.hash='profil';await W(500)
             for(const [ouvre,sel] of [[()=>openDrawer(),'#drawer.open'],[()=>exSheet(S.sessions[0].exercises[0].exId),'#modal.open'],[()=>musicToggle64(),'#music64:not([hidden])'],[()=>openWrapped(),'#wr.open']]){ouvre();await W(700);if(!document.querySelector(sel))return false;history.back();await W(700);if(document.querySelector(sel)||view!=='profil')return false}
             history.back();await W(700);return view==='historique'}""")
            # menu : l'écran caché ne prend ni le focus ni la lecture vocale, tout revient à la fermeture
            T['menu : un toucher ouvre la page']=p.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t));location.hash='seance';await W(600);for(const [n,ok] of [[/Historique/,()=>view==='historique'],[/Mes programmes/,()=>!!document.querySelector('#modal.open #sheet.plans36')],[/Réglages/,()=>view==='reglages']]){document.querySelector('#hub').click();await W(500);[...document.querySelectorAll('#drawer .wheel button')].find(e=>n.test(e.innerText)).click();await W(900);if(!ok()||document.querySelector('#drawer.open'))return false;if(document.querySelector('#modal.open')){closeModal();await W(500)}}return true}""")
            T['menu : focus gardé puis rendu']=p.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t)),h=()=>['app','nav'].map(i=>document.getElementById(i).getAttribute('aria-hidden')).join();document.querySelector('#hub').click();await W(600);
             const o=[...document.querySelectorAll('#drawer .wheel button')],s=o.filter(e=>e.getAttribute('aria-selected')==='true');const a=document.activeElement.matches('#drawer .wheel')&&h()==='true,true'&&s.length===1&&o.length<=8&&(()=>{const r=s[0].getBoundingClientRect(),w=document.querySelector('#drawer .wheel').getBoundingClientRect();return Math.abs(r.top+r.height/2-w.top-w.height/2)<4})();
             document.querySelector('#drawer button[data-dr=close]').click();await W(500);return a&&h()===','&&document.activeElement.id==='hub'&&getComputedStyle(document.querySelector('#drawer')).visibility==='hidden'}""")
            # éditeur de séance : le premier exercice glissé sous le troisième
            p.evaluate("editRoutine(S.routines[0])");p.wait_for_timeout(900);N="[...document.querySelectorAll('#reItems .ri b')].map(e=>e.innerText)";o=p.evaluate(N);x,y0,y1=p.evaluate("(()=>{const l=document.querySelectorAll('#reItems .ri'),q=l[0].querySelector('.grip').getBoundingClientRect(),z=l[2].getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2,z.y+z.height*.8]})()");cd=p.context.new_cdp_session(p)
            doigt=lambda t,y=0:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
            doigt('touchStart',y0);p.wait_for_timeout(450)
            for k in range(1,21):doigt('touchMove',y0+(y1-y0)*k/20);p.wait_for_timeout(16)
            doigt('touchEnd');p.wait_for_timeout(500);T['éditeur : exercice déplacé au doigt']=p.evaluate(N)==[o[1],o[2],o[0],*o[3:]];p.evaluate("closeModal()");p.wait_for_timeout(500)
            # clavier de l'appli Android : la page rétrécit ; le champ reste visible et la barre du bas s'efface
            p.evaluate("location.hash='mycoach';setTimeout(()=>goto50('form','a1'),500)");p.wait_for_timeout(1500);p.locator('#app textarea').nth(4).click(timeout=5000);p.set_viewport_size({'width':390,'height':500});p.wait_for_timeout(500)
            T['clavier ouvert : champ visible']=p.evaluate("(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return e.matches('textarea')&&r.top>=0&&r.bottom<=innerHeight&&getComputedStyle(document.querySelector('#nav')).visibility==='hidden'})()")
            p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(400);T['clavier fermé : barre revenue']=p.evaluate("getComputedStyle(document.querySelector('#nav')).visibility==='visible'")
            p.evaluate("location.hash='historique'");p.wait_for_timeout(700);T['séance dans l’historique']=p.evaluate("document.querySelectorAll('.h2-c').length===S.sessions.length")
            p.evaluate("location.hash='exercices'");p.wait_for_timeout(700);p.evaluate("document.querySelector('[data-cat=Tout]').click()");p.wait_for_timeout(1500);T['liste d’exercices complète']=p.evaluate("(()=>{const a=[...document.querySelectorAll('.moveline [data-a=openEx]')].map(e=>e.dataset.id).join(),b=allEx().map(e=>e.id).join();return a===b})()")
        except Exception as e:T['parcours interrompu : '+str(e).split('\n')[0][:140]]=False
        T['aucune erreur']=not p.erreurs
        if p.erreurs:T[' · '.join(dict.fromkeys(p.erreurs))[:300]]=False
        P[peau]=T;p.context.close()

def resume(R):
    L=[];G={}
    for ecran,l in R['design'].items():
        for x in l:G.setdefault((x['type'],x['el'],x['detail'] if x['type'] in('erreur','ecran-en-panne') else ''),[]).append((ecran,x))
    ordre=['ecran-en-panne','erreur','debordement-page','hors-ecran','texte-coupe','texte-colle-au-bord','entete-trop-basse','coins-carres','fond-trop-court','couleur-autre-theme','contraste','trop-petit-au-doigt','texte-minuscule']
    if R['design']:L.append(f"DESIGN : {len(R['design'])} écrans, {len(G)} défauts différents")
    for t in ordre:
        g=[(k,v) for k,v in G.items() if k[0]==t]
        if g:L.append(f'\n[{t}] {len(g)}')
        for k,v in sorted(g,key=lambda z:-len(z[1]))[:25]:
            e,x=v[0];L.append(f"  {k[1]} · {x['detail']} · « {x.get('texte','')} » · {len(v)} écran(s), ex. {e} y={x.get('y','')}")
    for peau,V in R['vitesse'].items():
        L.append(f"\nVITESSE {peau} (processeur ralenti 4×) : ouverture {V['ouverture_ms']} ms · mémoire {V['memoire_mo']} Mo · accueil immobile 4 s {V['repos_4s']}")
        for v,x in sorted(V['ecrans'].items(),key=lambda z:-z[1]['affichage']):L.append(f"  {v:11} affichage {x['affichage']:4} ms · blocage {x['blocage']:4} · défilement p95 {x['defile_p95']:5} ms, {x['saccades']} saccades/{x['images']} · {x['noeuds']} nœuds · {x['flous']} flous · {x['anims_infinies']} anim.")
        if 'gestes' in V:L.append('  gestes, du toucher à l’image (ms) : '+' · '.join(f'{k} {v}' for k,v in V['gestes'].items()))
    for peau,T in R.get('parcours',{}).items():L.append(f"\nPARCOURS {peau} : "+' · '.join(('ok ' if v else 'ÉCHEC ')+k for k,v in T.items()))
    if 'poids_ko' in R:L.append(f"\nPOIDS {R['poids_ko']}")
    return '\n'.join(L)
if __name__=='__main__':
    R={'design':{},'vitesse':{}};port=servir()
    with sync_playwright() as pw:
        nav=pw.chromium.launch(args=['--no-sandbox'])
        if MODE in('tout','design'):design(nav,port,R)
        if MODE in('tout','vitesse'):vitesse(nav,port,R)
        if MODE in('tout','parcours'):parcours(nav,port,R)
        nav.close()
    json.dump(R,open(f'{SORTIE}/rapport.json','w'),ensure_ascii=False,indent=1);t=resume(R);open(f'{SORTIE}/resume.txt','w').write(t);print(t)
