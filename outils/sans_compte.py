#!/usr/bin/env python3
"""Fabrique la version sans compte de l'adresse de base (index.html, sw.js, manifest.webmanifest à la racine) à partir de repush-serv/app.html.
Le carnet déjà enregistré dans le téléphone est lu à sa place : mêmes clés, mêmes bases de photos. Aucun appel au serveur.
Usage : python3 outils/sans_compte.py [dossier de sortie]   (par défaut : la racine du dépôt)"""
import hashlib,json,os,re,sys
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));OUT=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else R
s=open(os.path.join(R,'repush-serv/app.html'),encoding='utf8').read()
def one(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]);s=s.replace(a,b)
i=s.index("<script>try{window.serv70=JSON.parse(");j=s.index("</script>",i)
s=s[:i]+"""<script>/* Version sans compte : tout reste dans le téléphone. */
window.LOCAL107=true;window.serv70={id:'local',role:'athlete',personal:true,subscribed:true}
/* Copie de secours du carnet tel qu'il était avant la première ouverture de cette version. */
;(()=>{try{const D='carnet-avant-107',d={};for(let n=0;n<localStorage.length;n++){const k=localStorage.key(n);if(/^(surcharge|ironlog|studio51|coach52|repush|palier|rp48)/.test(k))d[k]=localStorage.getItem(k)}
 if(!Object.keys(d).some(k=>k.startsWith('surcharge')))return
 const r=indexedDB.open(D,1);r.onupgradeneeded=()=>r.result.createObjectStore('copie');r.onsuccess=()=>{const s=r.result.transaction('copie','readwrite').objectStore('copie'),g=s.get('premiere');g.onsuccess=()=>{if(!g.result)s.put({le:Date.now(),d},'premiere')}}}catch{}})()"""+s[j:]
one("const scope52='serv70.'+(window.serv70?.id||'guest')+'.'","const scope52=''")
# session d'un vrai compte ouverte dans repush-serv sur le même appareil : jamais lue ni modifiée ici
for k in('serv70.auth','serv83.who','serv70.user','sub74','logo101'):
    s=re.sub(r"((?:local|session)Storage\.(?:getItem|setItem|removeItem)\(['\"])"+re.escape(k)+r"(['\"])",r"\1local107."+k+r"\2",s)
one("key='serv70.auth'","key='local107.serv70.auth'")
s=s.replace("location.replace('./')","void 0")
one("const known=skin||","const known=localStorage.getItem('ironlog.skin')||")
one("if(!navigator.onLine||Date.now()-seen83<900000||!window.me83)return","return")
one("const check84=()=>{if(","const check84=()=>{if(false&&")
one("const update74=async()=>{if(","const update74=async()=>{if(true||")
one("const solo91=()=>{","const solo91=()=>{return true;")
one("links.unshift(['offers76','medal','Abonnements']);links.unshift(['account','profile','Mon compte']);","links.unshift(['account','upload',l40('Sauvegarde','Backup')]);")
i=s.index(" +group89('Coach',[row89('search'");j=s.index("\n",i);s=s[:i]+s[j+1:]
one("row89('user',t43('Compte et sauvegarde','Account and backup'),'cloudMenu74()'),row89('medal',t43('Abonnement','Subscription'),'./offres.html#premium'),","row89('user',t43('Sauvegarde','Backup'),'cloudMenu74()'),")
one("t43('Compte et réglages','Account and settings')","t43('Sauvegarde et réglages','Backup and settings')")
one("+(auto?(wait?t('enregistrés sur cet","+(1?t('enregistrés sur cet appareil.','saved on this device.'):auto?(wait?t('enregistrés sur cet")
# fichiers partagés avec repush-serv : rien n'est dupliqué
for a in('as/','native84.js','media/','icon-','legal/','offres.html'):s=re.sub(r"(['\"(`])\./"+re.escape(a),r"\1./repush-serv/"+a,s)
one("'../media37/'","'./media37/'")
one("url.startsWith('./repush-serv/media/')","url.startsWith('./repush-serv/media/')")
s=s.rstrip();assert s.endswith('</html>')
k=s.rindex('</body>')
s=s[:k]+"""<style>.logo101,.pc101,a[href*="offres.html"],a[href="#mycoach"],a[href="#coachs"],a[href="#demandes"],.coach79,.premium79{display:none!important}</style><script id="local107">
/* Sauvegarde dans un fichier, à la place du compte. */
cloudMenu74=function(){
 const b=(t,act,i)=>`<button type="button" class="mn62b" onclick="${act}">${ic(i,18)}<span>${t}</span></button>`
 openModal(`<div class="sh62 mn62 acc84"><h3>${t43('Sauvegarde','Backup')}</h3><p>${t43('Ton carnet est enregistré dans ce téléphone.','Your log is saved on this phone.')}</p>${b(t43('Sauvegarde dans un fichier','Backup to a file'),'vaultSheet43()','upload')}<button class="mn62b cx" onclick="closeModal()">${t43('Fermer','Close')}</button></div>`)
}
/* Sans compte, « supprimer mon compte » viserait tout le téléphone : retiré. */
window.erase84=window.logout751=window.restore84=()=>{}
{const go=()=>{if(/^#(mycoach|coachs|demandes)/.test(location.hash))location.hash='seance'};window.addEventListener('hashchange',go);go()}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
</script>"""+s[k:]
m=json.load(open(os.path.join(R,'manifest.webmanifest'),encoding='utf8'))
open(os.path.join(OUT,'index.html'),'w',encoding='utf8').write(s)
# service hors ligne : même modèle que repush-serv, cache à part
P=os.path.join(R,'repush-serv');keep=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./repush-serv/native84.js','./repush-serv/icon-192.png','./repush-serv/legal/confidentialite.html']+['./repush-serv/as/'+f for f in sorted(os.listdir(P+'/as'))]
w=open(os.path.join(P,'sw.js'),encoding='utf8').read();photos=re.search(r"const PHOTOS=(\{.*?\}),stamp=",w,re.S)[1]
h=hashlib.sha256(s.encode()+photos.encode())
for f in keep[4:]:h.update(open(os.path.join(R,f),'rb').read())
t=open(os.path.join(R,'outils/sw_modele.js'),encoding='utf8').read()
def two(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a);t=t.replace(a,b)
two("SHELL='repush-shell-'","SHELL='carnet-shell-'")
two("k.startsWith('repush-')&&k!==SHELL&&k!==MEDIA","(k.startsWith('carnet-shell-')||k.startsWith('repush-'+new URL(self.registration.scope).pathname+'-'))&&k!==SHELL")
two("scope+'media/'","scope+'repush-serv/media/'")
t=t.replace('__VERSION__',h.hexdigest()[:12]).replace('__PHOTOS__',photos).replace('__FILES__',json.dumps(keep))
open(os.path.join(OUT,'sw.js'),'w',encoding='utf8').write(t);print('sans compte',h.hexdigest()[:12],len(s),len(keep),'fichiers')
