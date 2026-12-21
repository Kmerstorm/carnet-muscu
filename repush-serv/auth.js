'use strict'
const base='https://bzmxgbelyomraywzsjfc.supabase.co',apikey='sb_publishable_6V32HnqIgWm17Qu4vFLF_A_-iz8HIRM',key='serv70.auth'
const $=id=>document.getElementById(id),form=$('login'),msg=t=>$('status').textContent=t
let activate=false,user
const read=()=>JSON.parse(localStorage.getItem(key)||'null')
function remember(x){localStorage.setItem(key,JSON.stringify({access_token:x.access_token,refresh_token:x.refresh_token,until:Date.now()+x.expires_in*1000}))}
async function api(path,body,token,method=body?'POST':'GET'){
const headers={apikey,'Content-Type':'application/json'}
if(token)headers.Authorization='Bearer '+token
if(path.startsWith('/rest/')&&body)headers.Prefer='resolution=merge-duplicates,return=representation'
const r=await fetch(base+path,{method,headers,cache:'no-store',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(16000)})
if(!r.ok)throw Object.assign(Error(),{status:r.status})
return r.status===204?null:r.json()
}
async function access(){
 const x=read()
 if(!x)throw {status:401}
 if(x.until>Date.now()+60000)return x.access_token
 const y=await api('/auth/v1/token?grant_type=refresh_token',{refresh_token:x.refresh_token})
 remember(y);return y.access_token
}
async function run(fn){
msg('Connexion au serveur…')
document.querySelectorAll('button').forEach(b=>b.disabled=true)
try{await fn()}catch(e){
 msg(e.status===429?'Trop de tentatives. Réessaie plus tard.':e.status===409?'Compte déjà activé ou mot de passe refusé. Essaie de te connecter.':e.status===403?'Code invalide, expiré ou déjà utilisé.':e.status===400||e.status===401?'Vérifie ton compte et ton mot de passe ou reconnecte-toi.':e.status?'Opération refusée par le serveur ('+e.status+').':'Connexion impossible. Vérifie ton réseau puis réessaie.')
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
async function start(){
 user=await api('/auth/v1/user',null,await access())
 const role=user.app_metadata?.serv_role
 if(!['coach','athlete'].includes(role))throw {status:401}
 sessionStorage.setItem('serv70.user',JSON.stringify({id:user.id,role}))
 $('name70').textContent=role==='coach'?'Espace coach':user.email.startsWith('athlete1-')?'Athlète 1':'Athlète 2'
 const code72=new URLSearchParams(location.search).get('join')
$('open72').href=role==='coach'?'./app.html#mycoach-coach':code72&&/^[a-f0-9-]{36}$/i.test(code72)?'./app.html?join='+code72+'#mycoach':'./app.html#seance'
form.hidden=true;$('connected').hidden=false;form.reset();await sync()
}
form.onsubmit=e=>{e.preventDefault();run(async()=>{
 const {who:login,code,password}=Object.fromEntries(new FormData(form))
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
 try{await api('/auth/v1/logout?scope=local',null,await access(),'POST')}finally{localStorage.removeItem(key);sessionStorage.removeItem('serv70.user');location.replace('./')}
})
if(read())run(start)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('storage',e=>{if(e.key===key&&!e.newValue)location.reload()})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})

