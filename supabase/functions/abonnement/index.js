/* REPUSH V84 · Abonnements Google Play. */
const URL0=Deno.env.get('SUPABASE_URL'),KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const ORIGINS=['https://kmerstorm.github.io','https://appassets.androidplatform.net']
const fail=(msg,status=400)=>{throw Object.assign(Error(msg),{status,shown:true})}
async function call(path,{method='POST',body,jwt,headers={}}={}){
 const r=await fetch(URL0+path,{method,headers:{apikey:KEY,Authorization:'Bearer '+(jwt||KEY),...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
 const text=await r.text();let data=null;try{data=text?JSON.parse(text):null}catch{}
 return {ok:r.ok,status:r.status,data}
}
async function rpc(name,args){
 const r=await call('/rest/v1/rpc/'+name,{body:args})
 if(r.ok)return r.data
 throw Error('rpc '+name+' '+(r.data?.code||r.status))
}
/* ---- Abonnements Google Play. Un droit n'est ouvert qu'après vérification auprès de Google. Secrets : PLAY_SA (compte de service), PLAY_HOOK (adresse de notification), BILLING_OPEN. ---- */
const PACK='fr.repush.app',PLAY='https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+PACK+'/purchases/'
const STATES={ACTIVE:'active',IN_GRACE_PERIOD:'grace',CANCELED:'canceled',ON_HOLD:'hold',PAUSED:'paused',EXPIRED:'expired',PENDING:'pending',PENDING_PURCHASE_CANCELED:'expired'}
const hex=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('')
const b64=x=>btoa(typeof x==='string'?x:String.fromCharCode(...new Uint8Array(x))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
let bearer=null
async function google(url,method='GET',body){
 if(!bearer||bearer.until<Date.now()){
  const raw=Deno.env.get('PLAY_SA');if(!raw)fail('Les abonnements ne sont pas encore ouverts.',503)
  const sa=JSON.parse(raw),now=Math.floor(Date.now()/1000),head=b64(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+b64(JSON.stringify({iss:sa.client_email,scope:'https://www.googleapis.com/auth/androidpublisher',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3000}))
  const der=Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0)),key=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign'])
  const sign=b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(head)))
  const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:head+'.'+sign}).toString(),signal:AbortSignal.timeout(10000)})
  const t=await res.json().catch(()=>({}));if(!t.access_token)throw Error('google token '+res.status);bearer={token:t.access_token,until:Date.now()+45*60000}
 }
 const res=await fetch(PLAY+url,{method,headers:{Authorization:'Bearer '+bearer.token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)})
 return {ok:res.ok,status:res.status,data:await res.json().catch(()=>null)}
}
async function settle(token,uid){
 const got=await google('subscriptionsv2/tokens/'+encodeURIComponent(token))
 if([400,404,410].includes(got.status))fail('Achat introuvable. Vérifie ton compte Google Play.',404)
 if(!got.ok)throw Error('google '+got.status)
 const v=got.data,line=[...(v.lineItems||[])].sort((a,b)=>Date.parse(b.expiryTime)-Date.parse(a.expiryTime))[0]
 if(!line||!['premium','coach','coachpro'].includes(line.productId))fail('Abonnement inconnu',400)
 const h=await hex(token),link=v.linkedPurchaseToken?await hex(v.linkedPurchaseToken):null,mark=v.externalAccountIdentifiers?.obfuscatedExternalAccountId
 if(uid){if(mark!==await hex(uid))fail('Cet abonnement est rattaché à un autre compte REPUSH. Connecte-toi avec le compte qui l’a acheté.',403)}
 else uid=await rpc('subowner82',{h,link})
 if(!uid)return null
 const state=STATES[String(v.subscriptionState).replace('SUBSCRIPTION_STATE_','')]||'expired'
 const plan=await rpc('subsave82',{uid,q:{h,link,product:line.productId+(line.offerDetails?.basePlanId?':'+line.offerDetails.basePlanId:''),tier:line.productId==='premium'?'premium':'coach',state,until:line.expiryTime||null,renew:!!line.autoRenewingPlan?.autoRenewEnabled,test:!!v.testPurchase}})
 /* Le droit suit l'ensemble des abonnements : un ancien achat Coach remplacé par Coach Pro ne ferme pas l'espace. */
 if(line.productId!=='premium'&&state!=='pending'){const end=plan?.tier==='coach'&&plan.until?plan.until:Math.min(Date.now(),Date.parse(line.expiryTime)||0)
  const up=await call('/auth/v1/admin/users/'+uid,{method:'PUT',body:{app_metadata:{serv_role:'coach',coach_until:new Date(end).toISOString()}}});if(!up.ok)throw Error('role')}
 if(['active','grace'].includes(state)&&v.acknowledgementState==='ACKNOWLEDGEMENT_STATE_PENDING'){const a=await google('subscriptions/'+line.productId+'/tokens/'+encodeURIComponent(token)+':acknowledge','POST',{});if(!a.ok)throw Error('ack '+a.status)}
 return plan
}
/* Notifications temps réel de Google : renouvellement, résiliation, remboursement. */
async function hook(req){
 const m=await req.json().catch(()=>null);let n;try{n=JSON.parse(atob(m.message.data))}catch{return new Response('',{status:400})}
 const token=n.subscriptionNotification?.purchaseToken||n.voidedPurchaseNotification?.purchaseToken
 if(n.packageName!==PACK||!token)return new Response('',{status:200})
 try{await settle(token,null)}catch(e){if(!e.shown){console.error('play82',e.message);return new Response('',{status:503})}}
 return new Response('',{status:200})
}
export async function serve(req){
 const origin=req.headers.get('origin'),headers={'Access-Control-Allow-Origin':ORIGINS.includes(origin)?origin:ORIGINS[0],Vary:'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Max-Age':'3600','Cache-Control':'no-store'}
 const reply=(x,status=200)=>Response.json(x,{headers,status})
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 const door=new URL(req.url).searchParams.get('play'),pass=Deno.env.get('PLAY_HOOK')
 if(door!==null)return req.method==='POST'&&pass?.length>=24&&door===pass?hook(req):new Response('',{status:403})
 if(req.method!=='POST')return reply({error:'Méthode refusée'},405)
 try{
  const jwt=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!jwt)return reply({error:'Connexion requise'},401)
  const raw=await req.text();if(raw.length>4000)return reply({error:'Requête illisible'},400)
  let q;try{q=JSON.parse(raw)}catch{return reply({error:'Requête illisible'},400)}
  const who=await call('/auth/v1/user',{method:'GET',jwt}),user=who.data;if(!who.ok||!user?.id)return reply({error:'Connexion requise'},401)
  const meta=user.app_metadata||{};let pro=meta.serv_role==='coach'&&!(meta.coach_until&&Date.parse(meta.coach_until)<=Date.now()),plan
  if(q?.op==='purchase'){if(typeof q.token!=='string'||!q.token||q.token.length>1500)fail('Achat invalide');plan=await settle(q.token,user.id);pro||=plan?.tier==='coach'}
  else if(q?.op!=='plan')fail('Opération indisponible')
  return reply({account:user.id,rights:{open:Deno.env.get('BILLING_OPEN')==='true',...await rpc('rights82',{uid:user.id}),role:pro?'coach':'athlete'}})
 }catch(e){
  if(e.shown)return reply({error:e.message},e.status)
  console.error('play82',e.message);return reply({error:'Serveur indisponible'},503)}
}
if(import.meta.main)Deno.serve(serve)
