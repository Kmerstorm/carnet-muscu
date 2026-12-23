'use strict'
/* Adresse publique utilisée dans les e-mails, y compris depuis l'appli Android. */
const query84=new URLSearchParams(location.search)
const mail84=(()=>{const h=new URLSearchParams(location.hash.slice(1));if(!h.get('access_token')&&!h.get('error_description')&&!h.get('error'))return null;history.replaceState(null,'',location.pathname+location.search);return {token:h.get('access_token'),refresh:h.get('refresh_token'),life:Number(h.get('expires_in'))||3600,type:h.get('type'),error:h.get('error')||h.get('error_description')}})()
const base='https://bzmxgbelyomraywzsjfc.supabase.co',apikey='sb_publishable_6V32HnqIgWm17Qu4vFLF_A_-iz8HIRM',key='serv70.auth'
const $=id=>document.getElementById(id),form=$('login'),msg=t=>$('status').textContent=t
/* Venu de la page Abonnements : on y retourne dès que le compte est ouvert. */
const offer96=['coach','coachpro','premium'].includes(query84.get('offre'))?'./offres.html#'+query84.get('offre'):''
/* Invitation d'un coach : gardée une semaine, le temps de créer le compte et de confirmer l'adresse mail. */
const UID98=/^[a-f0-9-]{36}$/i
const join98=(()=>{const c=query84.get('join')||'';try{if(UID98.test(c)){localStorage.setItem('invite98',JSON.stringify({c,at:Date.now()}));return c}const o=JSON.parse(localStorage.getItem('invite98')||'null');return o&&UID98.test(o.c)&&Date.now()-o.at<6048e5?o.c:''}catch{return UID98.test(c)?c:''}})()
const accountPage=query84.has('account')||!!mail84?.error
let leaving78=false;function enter75(){if(!accountPage){leaving78=true;const to=offer96||$('open72').href;wait81().then(()=>location.replace(to))}}
let activate=false,user,legacy=false,register=false
$('legacy75').onclick=()=>{
 if(activate)$('switch70').click()
 if(register)$('signup75').click()
 legacy=!legacy;form.reset();msg('')
 $('mail75').hidden=legacy;form.elements.email.required=!legacy
 $('signup75').hidden=legacy;$('old75').hidden=$('switch70').hidden=!legacy
 $('legacy75').textContent=legacy?'Utiliser mon adresse mail':'Accéder aux comptes de test'
}
$('signup75').onclick=()=>{
 register=!register;form.elements.password.value=''
 $('heading').textContent=register?'Créer mon compte':'Connexion'
 $('agree87').hidden=!register;for(const x of $('agree87').querySelectorAll('input')){x.required=register;if(!register)x.checked=false}
 $('submit70').textContent=register?'Créer mon compte':'Se connecter'
 $('signup75').textContent=register?'J’ai déjà un compte':'Créer mon compte'
 form.elements.password.autocomplete=register?'new-password':'current-password'
 msg(register?'Compte athlète privé. 12 caractères minimum. Confirme ton adresse par mail si demandé.':'')
}
const read=()=>JSON.parse(localStorage.getItem(key)||'null')
function remember(x){localStorage.setItem(key,JSON.stringify({access_token:x.access_token,refresh_token:x.refresh_token,until:Date.now()+x.expires_in*1000}))}
async function api(path,body,token,method=body?'POST':'GET'){
const headers={apikey,'Content-Type':'application/json'}
if(token)headers.Authorization='Bearer '+token
if(path.startsWith('/rest/')&&body)headers.Prefer='resolution=merge-duplicates,return=representation'
const r=await fetch(base+path,{method,headers,cache:'no-store',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(16000)})
if(!r.ok){const info=await r.json().catch(()=>({}));throw Object.assign(Error(),{status:r.status,code:info.error_code||info.code,wait:Number(/after (\d+) sec/.exec(info.msg||info.message||'')?.[1])||0})}
return r.status===204?null:r.json()
}
async function access(){return navigator.locks?navigator.locks.request('repush-serv-token',accessUnlocked):accessUnlocked()}
async function accessUnlocked(){
 const x=read()
 if(!x)throw {status:401}
 if(x.until>Date.now()+60000)return x.access_token
 const y=await api('/auth/v1/token?grant_type=refresh_token',{refresh_token:x.refresh_token})
 if(read()?.refresh_token!==x.refresh_token)throw {status:401};remember(y);return y.access_token
}
async function run(fn){
msg('Connexion au serveur…')
document.querySelectorAll('button').forEach(b=>b.disabled=true)
try{await fn()}catch(e){
 msg(e.notice|| (e.code==='email_not_confirmed'?'Confirme ton adresse par mail avant la connexion.':e.code==='invalid_credentials'?'Adresse ou mot de passe incorrect. Sinon, touche « Mot de passe oublié ».':e.code==='over_email_send_rate_limit'?(e.wait?'Un mail vient déjà de partir. Attends '+e.wait+' secondes avant d’en redemander un.':'Trop de mails demandés pour l’instant. Réessaie dans une heure.'):e.code==='signup_disabled'?'Inscription fermée sur le serveur.':e.code==='email_address_not_authorized'||e.status===500?'Le serveur ne peut pas envoyer le mail de confirmation. Ton carnet reste sur cet appareil.':e.status===429?'Trop de tentatives. Réessaie plus tard.':e.status===409?'Compte déjà activé ou mot de passe refusé. Essaie de te connecter.':e.status===403?'Code invalide, expiré ou déjà utilisé.':e.status===400||e.status===401?'Vérifie ton compte et ton mot de passe ou reconnecte-toi.':e.status?'Opération refusée par le serveur ('+e.status+').':'Connexion impossible. Vérifie ton réseau puis réessaie.'))
}finally{document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
$('switch70').onclick=()=>{
 activate=!activate
 $('invite').hidden=!activate;form.elements.code.required=activate
 $('heading').textContent=activate?'Activer mon accès':'Connexion'
 $('submit70').textContent=activate?'Activer et se connecter':'Se connecter'
 $('switch70').textContent=activate?'J’ai déjà activé mon accès':'Première connexion · Activer mon accès'
 $('pwlabel').textContent=activate?'Choisis un mot de passe':'Mot de passe'
 form.elements.password.autocomplete=activate?'new-password':'current-password';msg('')
}
async function sync(){
 const rows=await api('/rest/v1/serv_checks?select=note,updated_at',null,await access())
 $('probe').elements.note.value=rows[0]?.note||''
 msg(rows.length?'Note reçue du serveur · '+new Date(rows[0].updated_at).toLocaleString('fr'):'Serveur connecté. Tu peux enregistrer ta première note.')
}
async function setup75(){
 const prefix='serv70.'+user.id+'.',key=k=>prefix+k,read=k=>localStorage.getItem(key(k))
 const cloud=async q=>{const r=await api('/functions/v1/repush',q,await access());if(r.account!==user.id)throw {notice:'Compte modifié, reconnecte-toi.'};return r.cloud}
 const ready=note=>{$('connected').hidden=false;$('setup75').hidden=true;$('open72').hidden=false;msg(note)}
 const install=(data,rev)=>{
 const list=Object.entries(data).filter(([k,v])=>typeof v==='string'&&/^(surcharge\.v1(?:\.|$)|ironlog\.(profiles|cur|custom|shared|skin)$|studio51\.|coach52\.|repush\.lang$)/.test(k))
 if(list.some(([k])=>read(k)!==null))throw {notice:'Un carnet est déjà présent. Recharge la page.'}
 const done=[]
 try{for(const [k,v] of list){localStorage.setItem(key(k),v);done.push(k)}
 localStorage.setItem(key('revision74'),rev);localStorage.setItem(key('ready75'),'1')}
 catch{for(const k of done)localStorage.removeItem(key(k));throw {notice:'Espace local insuffisant. Le carnet d’origine reste disponible.'}}
 ready('Ton carnet est prêt.');enter75()
 }
 $('open72').hidden=true
 if(read('auto74')===null)localStorage.setItem(key('auto74'),'1')
 const info=await cloud({op:'cloudInfo'})
 if(read('ready75')||read('surcharge.v1')!==null){
 if(!accountPage)return enter75()
 ready(mail84?.error?'Ce lien a expiré ou a déjà servi. Recommence depuis cette page.':'Compte connecté.')
 return
 }
 $('connected').hidden=false;$('setup75').hidden=false;msg('')
 if(info){
 $('info75').textContent='Sauvegarde du '+new Date(info.saved_at).toLocaleString('fr')+'. Retrouve-la sur cet appareil.'
 $('restore75').hidden=false
 $('restore75').onclick=()=>run(async()=>{const r=await cloud({op:'restore'});install(r.data,r.rev)})
 return
 }
 const list=JSON.parse(localStorage.getItem('ironlog.profiles')||'[]')
 if(!list.some(p=>p.id==='main'))list.unshift({id:'main',name:'Principal'})
 const options=[]
 for(const p of list){
 if(!/^[a-zA-Z0-9_-]+$/.test(p.id))continue
 const k=p.id==='main'?'surcharge.v1':'surcharge.v1.'+p.id
 const raw=localStorage.getItem(k)
 if(!raw)continue
 try{const d=JSON.parse(raw);if(!Array.isArray(d.sessions))continue
 const label=p.name+' · '+d.sessions.length+' séance(s)'
 $('profiles75').add(new Option(label,String(options.length)));options.push({k,p,label,raw})}catch{}
 }
 $('info75').textContent=options.length?'Seul le profil que tu choisis sera copié sur ton compte privé. Le carnet d’origine reste sur cet appareil.':'Aucun carnet détecté ici. Si tu as déjà des séances, reviens sur ce compte depuis le navigateur où tu les as enregistrées avant de commencer.'
 $('pick75').hidden=$('copy75').hidden=!options.length
 $('copy75').onclick=()=>run(async()=>{
 const {k,p,label,raw}=options[$('profiles75').selectedIndex]
 if(!confirm('Copier '+label+' dans le compte '+user.email+' sur Supabase ?'))return msg('Copie annulée.')
 if(localStorage.getItem(k)!==raw)throw {notice:'Le carnet a changé. Recharge avant de copier.'}
 const data={[k]:raw,'ironlog.profiles':JSON.stringify([p]),'ironlog.cur':p.id}
 const saved=await cloud({op:'backup',rev:0,data});install(data,saved.rev)
 })
 $('empty75').hidden=false;$('empty75').onclick=()=>{if(confirm('Commencer un nouveau carnet sur ce compte ? Pour reprendre tes anciennes séances, annule et importe ton profil depuis ton navigateur habituel.'))install({},0)}
}
async function start(){
 user=await api('/auth/v1/user',null,await access())
 const personal=!user.app_metadata?.serv_role
 const over84=user.app_metadata?.coach_until&&Date.parse(user.app_metadata.coach_until)<=Date.now()
 const role=(personal||over84)&&user.email_confirmed_at?'athlete':user.app_metadata?.serv_role
 if(!['coach','athlete'].includes(role))throw {status:401}
 sessionStorage.setItem('serv70.user',JSON.stringify({id:user.id,role,personal,subscribed:user.app_metadata?.subscription_status==='active'&&(!user.app_metadata?.subscription_until||Date.parse(user.app_metadata.subscription_until)>Date.now())}))
 const who83={id:user.id,role,personal,subscribed:JSON.parse(sessionStorage.getItem('serv70.user')).subscribed,email:user.email}
 localStorage.setItem('serv83.who',JSON.stringify(who83))
 $('name70').textContent=role==='coach'?'Espace coach':user.email.startsWith('athlete1-')?'Athlète 1':'Athlète 2'
 const code72=join98;if(role!=='coach')try{localStorage.removeItem('invite98')}catch{}
$('open72').href=role==='coach'?'./app.html#mycoach-coach':code72&&/^[a-f0-9-]{36}$/i.test(code72)?'./app.html?join='+code72+'#mycoach':'./app.html#seance'
form.hidden=true;$('connected').hidden=!accountPage;form.reset()
 if(personal){$('probe').hidden=true;$('name70').textContent=user.email;$('explain75').textContent='Sauvegarde automatique du carnet activée par défaut. Retrouve les options dans Menu → Mon compte.';try{await setup75()}catch(e){$('connected').hidden=false;throw e}}else if(accountPage)await sync();else enter75()
}
form.onsubmit=e=>{e.preventDefault();run(async()=>{
 const {who:login,code,password,email}=Object.fromEntries(new FormData(form))
 if(!legacy){
 const credentials={email:email.trim(),password}
 if(register){
 const data=await api('/auth/v1/signup?redirect_to='+encodeURIComponent(WEB84),{...credentials,data:{accord:new Date().toISOString()}})
 if(!data.access_token){
  /* Le serveur garde toujours le mot de passe de la première inscription. */
  const u=data.user||data,known=Array.isArray(u.identities)&&!u.identities.length,again=!known&&Date.parse(u.confirmation_sent_at)-Date.parse(u.created_at)>15000
  /* pas .click() : les boutons sont bloqués pendant l'envoi */$('signup75').onclick();if(!known&&!again)form.elements.password.value=password
  msg(known?'Cette adresse a déjà un compte confirmé. Connecte-toi avec ton mot de passe, ou touche « Mot de passe oublié ».':again?'Un nouveau mail est parti. Ouvre le plus récent, puis connecte-toi avec le mot de passe choisi la première fois.':'Ouvre le mail reçu et confirme ton adresse, puis reviens ici et touche « Se connecter ».');return}
 remember(data)
 }else remember(await api('/auth/v1/token?grant_type=password',credentials))
 await start();return
 }
 if(activate)await api('/functions/v1/serv-activate',{login,code:code.trim(),password})
 const x=await api('/auth/v1/token?grant_type=password',{email:login+'-serv70@repush.example.org',password})
 remember(x);await start()
})}
$('sync').onclick=()=>run(sync)
$('probe').onsubmit=e=>{e.preventDefault();run(async()=>{
 await api('/rest/v1/serv_checks?on_conflict=owner',{owner:user.id,note:$('probe').elements.note.value,updated_at:new Date().toISOString()},await access())
 await sync()
})}
$('change').onsubmit=e=>{e.preventDefault();run(async()=>{
 await api('/auth/v1/user',{password:$('change').elements.password.value},await access(),'PUT')
 $('change').reset();msg('Mot de passe modifié.')
})}
$('out').onclick=()=>run(async()=>{
 try{if(localStorage.getItem('sub74')){const reg=await navigator.serviceWorker.getRegistration('./');const sub=await reg?.pushManager.getSubscription();await sub?.unsubscribe();localStorage.removeItem('sub74')}}catch{}
 try{await api('/auth/v1/logout?scope=local',null,await access(),'POST')}finally{localStorage.removeItem(key);localStorage.removeItem('serv83.who');sessionStorage.removeItem('serv70.user');location.replace('./')}
})
if(!read()&&new URLSearchParams(location.search).has('coach')){$('legacy75').click();form.elements.who.value='coach';$('heading').textContent='Connexion Coach'}
/* Carnet déjà présent sur cet appareil : on l'ouvre tout de suite, même sans réseau. Le compte est vérifié ensuite dans l'appli. */
function known83(){
 if(accountPage||offer96||mail84||query84.has('join')||query84.has('deleted'))return null
 try{const w=JSON.parse(localStorage.getItem('serv83.who')||'null');return w?.id&&['coach','athlete'].includes(w.role)&&localStorage.getItem('serv70.'+w.id+'.surcharge.v1')!==null?w:null}catch{return null}
}
if(mail84?.token)remember({access_token:mail84.token,refresh_token:mail84.refresh,expires_in:mail84.life})
const fast83=read()&&known83()
if(fast83){
 form.hidden=true;leaving78=true;sessionStorage.setItem('serv70.user',JSON.stringify(fast83))
 wait81().then(()=>location.replace(fast83.role==='coach'?'./app.html#mycoach-coach':'./app.html#seance'))
}else if(mail84?.type==='recovery'&&read()){queueMicrotask(()=>{recover84();done78()})
}else if(mail84?.token&&mail84.type==='signup'){
 /* Lien ouvert dans le navigateur : l'inscription a pu être faite dans l'appli Android. */
 form.hidden=true;$('done103').hidden=false;$('go103').onclick=()=>{$('done103').hidden=true;run(start).finally(()=>{if(!leaving78)done78()})};done78()
}else if(read()){
 form.hidden=true
 run(async()=>{try{await start()}catch(e){if($('connected').hidden)form.hidden=false;throw e}}).finally(()=>{if(!leaving78)done78()})
}else{done78();if(offer96)msg('Connecte-toi ou crée ton compte. Tu reviendras ensuite à l’abonnement.')}
/* Mot de passe oublié et adresse mail */
$('forgot84').onclick=()=>run(async()=>{
 const email=form.elements.email.value.trim();if(!/^\S+@\S+\.\S+$/.test(email))throw {notice:'Écris d’abord ton adresse mail, puis touche « Mot de passe oublié ».'}
 await api('/auth/v1/recover?redirect_to='+encodeURIComponent(WEB84),{email})
 msg('Si un compte existe avec cette adresse, un mail vient de partir. Ouvre son lien pour choisir un nouveau mot de passe. Pense aux courriers indésirables.')
})
$('mailform84').onsubmit=e=>{e.preventDefault();run(async()=>{
 const email=e.target.elements.email.value.trim()
 await api('/auth/v1/user?redirect_to='+encodeURIComponent(WEB84),{email},await access(),'PUT');e.target.reset()
 msg('Confirme le changement avec le lien reçu par mail. Ton ancienne adresse reste valable jusque-là.')
})}
function recover84(){
 form.hidden=true;$('reset84').hidden=false
 $('reset84').onsubmit=e=>{e.preventDefault();run(async()=>{
  const [p,q]=[...e.target.querySelectorAll('input')].map(x=>x.value);if(p!==q)throw {notice:'Les deux mots de passe sont différents.'}
  await api('/auth/v1/user',{password:p},await access(),'PUT');$('reset84').hidden=true;await start();msg('Mot de passe modifié.')
 })}
}
if(mail84?.error){localStorage.getItem(key)||(form.hidden=false);msg('Ce lien a expiré ou a déjà servi. Demande un nouveau mail.')}
if(query84.has('deleted')){history.replaceState(null,'','./');msg('Ton compte et tes données ont été supprimés.')}
if(join98&&!read())$('join98').hidden=false
/* Lien d'invitation ouvert dans le navigateur d'un téléphone Android. */
if(!STORE84&&/Android/.test(navigator.userAgent)&&/^[a-f0-9-]{36}$/i.test(query84.get('join')||'')){const l=document.createElement('a');l.className='main';l.id='app84';l.textContent='J’ai déjà l’appli REPUSH';l.href='intent://join?code='+query84.get('join')+'#Intent;scheme=repush;package=fr.repush.app;S.browser_fallback_url='+encodeURIComponent(location.href)+';end';form.before(l)}
if(STORE84){$('legacy75').hidden=true;document.querySelectorAll('.test84').forEach(x=>x.hidden=true)}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('storage',e=>{if(e.key===key&&!e.newValue)location.reload()})
if('serviceWorker' in navigator&&!STORE84)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})

