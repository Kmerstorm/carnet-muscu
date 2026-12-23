/* REPUSH V97 · API unique : coaching, sauvegarde, compte. Les tables ne sont lisibles que par cette fonction. */
const URL0=Deno.env.get('SUPABASE_URL'),KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),BUCKET='serv74-private'
const ORIGINS=['https://kmerstorm.github.io','https://appassets.androidplatform.net']
const UUID=/^[a-f0-9]{8}-([a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const fail=(msg,status=400)=>{throw Object.assign(Error(msg),{status,shown:true})}
async function call(path,{method='POST',body,jwt,headers={}}={}){
 const r=await fetch(URL0+path,{method,headers:{apikey:KEY,Authorization:'Bearer '+(jwt||KEY),...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
 const text=await r.text();let data=null;try{data=text?JSON.parse(text):null}catch{}
 return {ok:r.ok,status:r.status,data}
}
async function rpc(name,args){
 const r=await call('/rest/v1/rpc/'+name,{body:args})
 if(r.ok)return r.data
 if(r.data?.code==='P0001')fail(r.data.message)
 if(r.data?.code==='23505')fail('Déjà enregistré')
 if(['22P02','23514','22001','23502'].includes(r.data?.code))fail('Données invalides')
 throw Error('rpc '+name+' '+(r.data?.code||r.status))
}
function week51(){const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Paris'}));d.setDate(d.getDate()-(d.getDay()+6)%7);return d.toLocaleDateString('fr-FR')}
const text=(v,n=6000,label='Champ')=>{if(typeof v!=='string'||!v.trim()||v.length>n)fail(label+' invalide');return v.trim()}
const id=(v,label='Référence')=>{if(typeof v!=='string'||!UUID.test(v))fail(label+' invalide');return v.toLowerCase()}
/* Charge en kg, RPE, tempo, lien YouTube et semaines : facultatifs, absents quand le coach ne les remplit pas. */
const part=(v,l,h,step)=>{if(v===undefined||v===null||v==='')return undefined;const n=Number(v);if(!Number.isFinite(n)||n<l||n>h)fail('Valeur hors limites');return step?Math.round(n/step)*step:n}
const YT=/^[A-Za-z0-9_-]{11}$/
function goal98(i){const o={},load=part(i.load,0,999),rpe=part(i.rpe,1,10,.5)
 if(load!==undefined)o.load=load;if(rpe!==undefined)o.rpe=rpe
 if(i.tempo){if(!/^\d[\dXx-]{2,6}$/.test(i.tempo))fail('Tempo invalide');o.tempo=String(i.tempo).toUpperCase()}
 if(i.video){if(!YT.test(i.video))fail('Lien YouTube invalide');o.video=i.video}return o}
function weeks98(w){if(!Array.isArray(w)||!w.length)return {};if(w.length>16)fail('16 semaines maximum')
 return {weeks:w.map(x=>{const o={},s=part(x?.sets,1,50,1),a=part(x?.min,1,999,1),b=part(x?.max,1,999,1),load=part(x?.load,0,999),rpe=part(x?.rpe,1,10,.5);if(a!==undefined&&b!==undefined&&b<a)fail('Valeur hors limites')
  if(s!==undefined)o.sets=s;if(a!==undefined)o.min=a;if(b!==undefined)o.max=b;if(load!==undefined)o.load=load;if(rpe!==undefined)o.rpe=rpe;return o})}}
function plan82(plan){
 const str=(s,n)=>{if(typeof s!=='string'||!s.trim()||s.length>n||/[<>]/.test(s))fail('Nom ou consigne invalide');return s.trim()}
 const num=(n,l,h)=>{if(!Number.isInteger(n)||n<l||n>h)fail('Valeur hors limites');return n}
 if(!plan||!Array.isArray(plan.routines)||!plan.routines.length||plan.routines.length>35)fail('Choisis 1 à 35 séances')
 return {name:str(plan.name,80),routines:plan.routines.map(r=>{
  if(!Array.isArray(r?.items)||!r.items.length||r.items.length>50)fail('Choisis 1 à 50 exercices')
  const dates=r.dates??[]
  if(!Array.isArray(dates)||dates.length>104||dates.some(k=>typeof k!=='string'||!/^20\d\d-\d\d-\d\d$/.test(k)||!Number.isFinite(Date.parse(k))||new Date(k).toISOString().slice(0,10)!==k))fail('Date de séance invalide')
  return {name:str(r.name,90),dates:[...new Set(dates)].sort(),items:r.items.map(i=>{
   if(typeof i?.exId!=='string'||!/^[a-zA-Z0-9_-]{1,90}$/.test(i.exId))fail('Exercice inconnu')
   return {exId:i.exId,sets:num(i.sets,1,50),min:num(i.min,1,999),max:num(i.max,i.min,999),rest:num(i.rest,0,3600),group:typeof i.group==='string'&&/^[a-z0-9_-]{1,60}$/i.test(i.group)?i.group:null,tip:i.tip?.trim?.()?str(i.tip,280):'',film:false,day:num(i.day||0,0,7),...goal98(i),...(weeks98(i.weeks))}})}
 })}
}
const kcal=v=>Math.round((4*Number(v[1])+4*Number(v[2])+9*Number(v[3]))*100)/100
function food82(q){
 const labels=['Énergie (kcal)','Protéines (g)','Glucides (g)','Lipides (g)','Matin','Midi','Collation','Soir','Consignes','Alternatives','Adaptation au repos','Courses']
 const weekly=q.days!==undefined,rows=weekly?q.days:[labels.map((_,i)=>String(q['f'+i]??''))]
 if(!Array.isArray(rows)||rows.length!==(weekly?7:1))fail('Semaine invalide')
 const days=rows.map(row=>{
  if(!Array.isArray(row)||row.length!==12||row.some(v=>typeof v!=='string'||v.length>500))fail('Menu invalide')
  const v=row.map(x=>x.trim())
  for(let i=1;i<=3;i++)if(v[i]){v[i]=v[i].replace(',','.');if(!/^\d+(?:\.\d{1,2})?$/.test(v[i])||Number(v[i])>9999)fail('Quantité invalide')}
  if(v.slice(1,4).some(Boolean))v[0]=String(kcal(v));else if(v[0]&&(!Number.isFinite(+v[0])||+v[0]<0))fail('Énergie invalide')
  return v})
 const values=days.find(v=>v.some(Boolean));if(!values)fail('Complète au moins un champ')
 const n=Math.min(365,Math.max(0,Math.round(Number(q.duration)||0))),from=Date.now()
 return {values,msg:labels.map((k,i)=>values[i]?k+' · '+values[i]:'').filter(Boolean).join('\n'),...(weekly?{days}:{}),period:{from,until:n?from+n*86400000:null}}
}
/* Séance structurée : kilos, répétitions, type de série. Rien d'autre ne passe. */
const N=(v,l,h)=>{const n=Number(v);return v===null||v===undefined||!Number.isFinite(n)?undefined:Math.min(h,Math.max(l,n))}
const short=(v,n)=>typeof v==='string'?v.trim().slice(0,n):''
function session98(q){
 const ex=q.data?.ex;if(!Array.isArray(ex)||!ex.length||ex.length>60)fail('Séance invalide')
 const best={}
 const list=ex.map(e=>{const eid=short(e?.id,90);if(!/^[a-zA-Z0-9_-]{1,90}$/.test(eid)||!Array.isArray(e.sets)||e.sets.length>60)fail('Séance invalide')
  const b=N(e.best,0,5000);if(b)best[eid]=Math.max(best[eid]||0,Math.round(b*100)/100)
  const o={id:eid,n:short(e.n,90)||eid,sets:e.sets.map(s=>{const r={k:N(s?.k,0,2000)??0},rep=N(s?.r,0,999),t=N(s?.t,0,36000),rpe=N(s?.rpe,1,10);if(rep!==undefined)r.r=rep;if(t)r.t=t;if(rpe)r.rpe=rpe;if(['drop','fail','rp'].includes(s?.y))r.y=s.y;return r})},note=short(e.note,280);if(e.bw)o.bw=1;if(note)o.note=note;return o})
 return {session:text(q.session,100),name:text(q.name,100),time:Math.min(Date.now(),Number(q.time)||Date.now()),data:{dur:N(q.data.dur,0,86400)??0,ex:list},best}
}
const QK=['text','note','number','yes']
function questions98(l){if(!Array.isArray(l)||!l.length||l.length>12)fail('Choisis 1 à 12 questions');return l.map(x=>({q:text(x?.q,120,'Question'),k:QK.includes(x?.k)?x.k:'text'}))}
/* Contrôle et mise en forme avant la base : tout ce qui n'est pas prévu ici est refusé. */
const CHECK={
 new:q=>({name:text(q.name,70,'Nom')}),
 join:q=>({code:id(q.code,'Code d’invitation')}),previewInvite:q=>({code:id(q.code,'Code d’invitation')}),
 unlink:()=>({}),removeFood:()=>({}),renew:()=>({}),
 notes:q=>({msg:String(q.msg||'').slice(0,4000)}),
 meals:q=>({food:food82(q)}),assign:q=>({plan:plan82(q.plan)}),accept:q=>({key:id(q.key)}),
 weekly:q=>({msg:text(q.msg),week:week51()}),reply:q=>({msg:text(q.msg)}),chat:q=>({msg:text(q.msg,4000,'Message')}),
 form:q=>({form:['goal','level','days','gear','diet','limits','duration'].map(k=>text(String(q[k]||'Non renseigné'),500))}),
 consent:q=>({share:!!q.share}),
 log:q=>({key:id(q.key),session:text(q.session,100),name:text(q.name,100),msg:text(q.msg,12000),volume:Math.min(1e8,Math.max(0,Number(q.volume)||0)),time:Math.min(Date.now(),Number(q.time)||Date.now())}),
 live:q=>({msg:q.msg?text(q.msg,300):null}),
 shares:q=>Object.fromEntries(['effort','notes','body','goals','free'].map(k=>[k,q[k]===true])),
 session:q=>({...session98(q),free:q.free===true}),
 sessions:q=>{if(!Array.isArray(q.list)||!q.list.length||q.list.length>60)fail('Séances invalides');return {list:q.list.map(session98)}},
 facts:q=>({body:Array.isArray(q.body)?q.body.slice(-120).map(x=>{const o={t:N(x?.t,0,4e12)||0};for(const k of ['w','waist','chest','arm','thigh']){const v=N(x?.[k],0,500);if(v)o[k]=v}return o}).filter(x=>x.t):null,
  goals:q.goals&&typeof q.goals==='object'?{week:N(q.goals.week,0,21),sleep:N(q.goals.sleep,0,24),water:N(q.goals.water,0,20000),steps:N(q.goals.steps,0,200000),kcal:N(q.goals.kcal,0,20000),lifts:(Array.isArray(q.goals.lifts)?q.goals.lifts:[]).slice(0,40).map(x=>({id:short(x?.id,90),n:short(x?.n,90),sets:N(x?.sets,1,50),reps:N(x?.reps,1,999),kg:N(x?.kg,0,2000)}))}:null}),
 reports:q=>({...(q.id?{id:id(q.id)}:{}),...(q.questions===null&&q.id?{questions:null}:{questions:questions98(q.questions),day:N(q.day,0,6)??0,remind:q.remind!==false})}),
 pay:q=>({state:['none','paid','late'].includes(q.state)?q.state:'none',label:short(q.label,80),until:/^20\d\d-\d\d-\d\d$/.test(q.until||'')&&Number.isFinite(Date.parse(q.until))?q.until:null}),
 leadAccept:q=>({athlete:id(q.athlete)}),leadRefuse:q=>({athlete:id(q.athlete)}),
 adfacts:q=>({city:short(q.city,80),online:q.online===true,price:q.price===null||q.price===undefined||q.price===''?null:Math.round(N(q.price,0,9999)??0),langs:(Array.isArray(q.langs)?q.langs:[]).slice(0,12).map(x=>short(x,30)).filter(Boolean),specs:(Array.isArray(q.specs)?q.specs:[]).slice(0,20).map(x=>short(x,40)).filter(Boolean)}),
 rate:q=>{const n=Number(q.stars);if(!Number.isInteger(n)||n<1||n>5)fail('Choisis une note');return {stars:n,body:short(q.body,600)}},unreview:()=>({}),
 flag:q=>({review:id(q.review),reason:text(q.reason,300,'Motif')}),
 review:q=>({media:id(q.media),msg:text(q.msg,600),valid:!!q.valid}),
 profile:q=>{if(typeof q.photo!=='string'||q.photo.length>400000||(q.photo&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(q.photo)))fail('Vérifie ton nom et ta photo');return {name:text(q.name||'Mon coach',60,'Nom'),photo:q.photo}},
 agenda:q=>{if(!Array.isArray(q.events)||q.events.length>500||q.events.some(e=>!e||!/^[-a-f0-9]{36}$/.test(e.id)||!/^20\d\d-\d\d-\d\d$/.test(e.date)||!['title','hour','kind','person'].every(k=>typeof e[k]==='string'&&e[k].length<=120)))fail('Planning invalide');return {events:q.events,before:Array.isArray(q.before)?q.before:[]}}}
const TITLES={weekly:'Bilan reçu',reply:'Réponse au bilan',assign:'Programme disponible',meals:'Plan nutritionnel mis à jour',media:'Nouvelle photo',review:'Correction disponible',chat:'Nouveau message',form:'Questionnaire reçu',join:'Invitation acceptée',leadAccept:'Un coach a accepté ta demande'}
const BACKUP=/^(surcharge\.v1(?:\.|$)|ironlog\.(profiles|cur|custom|shared|skin)$|studio51\.|coach52\.|repush\.lang$)/
const files=paths=>paths?.length?call('/storage/v1/object/'+BUCKET,{method:'DELETE',body:{prefixes:paths}}).catch(()=>{}):null
async function pushKeys(){
 const got=await call('/rest/v1/push_keys82?select=keys&id=eq.1',{method:'GET'});if(got.data?.[0])return got.data[0].keys
 const keys=(await import('npm:web-push@3.6.7')).default.generateVAPIDKeys()
 await call('/rest/v1/push_keys82',{body:{id:1,keys},headers:{Prefer:'resolution=ignore-duplicates'}})
 return (await call('/rest/v1/push_keys82?select=keys&id=eq.1',{method:'GET'})).data[0].keys
}
async function notify(target,op){
 const subs=(await call('/rest/v1/push_subs82?select=endpoint,sub&owner=eq.'+target,{method:'GET'})).data||[];if(!subs.length)return
 const wp=(await import('npm:web-push@3.6.7')).default,keys=await pushKeys()
 await Promise.allSettled(subs.map(s=>wp.sendNotification(s.sub,JSON.stringify({title:TITLES[op],op}),{TTL:3600,timeout:5000,vapidDetails:{subject:'https://kmerstorm.github.io/carnet-muscu/repush-serv/',...keys}}).catch(e=>{if([404,410].includes(e.statusCode))return call('/rest/v1/push_subs82?endpoint=eq.'+encodeURIComponent(s.endpoint),{method:'DELETE'})})))
}
async function handle(q,user,pro){
 const uid=user.id,op=q.op
 if(op==='cloudInfo'||op==='restore'){const r=await call('/rest/v1/serv74_backup?owner=eq.'+uid+'&select='+(op==='restore'?'rev,saved_at,data':'rev,saved_at'),{method:'GET'});if(!r.ok)throw Error('backup');return {cloud:r.data[0]||null}}
 if(op==='backup'){
  if(!q.data||typeof q.data!=='object'||Array.isArray(q.data)||!Object.keys(q.data).length||Object.entries(q.data).some(([k,v])=>typeof v!=='string'||!BACKUP.test(k))||!Number.isInteger(q.rev))fail('Sauvegarde invalide')
  const r=await rpc('saveback82',{uid,r:q.rev,d:q.data});if(r.conflict)fail('Conflit de sauvegarde. Recharge le cloud.',409);return {cloud:r}}
 if(op==='plan')return {plan:await rpc('tier82',{uid}),role:pro?'coach':'athlete'}
 if(op==='export')return {export:await rpc('export98',{uid}),email:user.email}
 if(op==='deleteAccount'){
  const check=await call('/auth/v1/token?grant_type=password',{body:{email:user.email,password:text(q.password,72,'Mot de passe')}})
  if(!check.ok)fail(check.status===429?'Trop de tentatives. Réessaie plus tard.':'Mot de passe incorrect',403)
  const dip=await call('/rest/v1/diplomas98?select=path&coach=eq.'+uid,{method:'GET'})
  await files([...(await rpc('forget82',{uid})||[]),...(dip.data||[]).map(x=>x.path)])
  const gone=await call('/auth/v1/admin/users/'+uid,{method:'DELETE'});if(!gone.ok)throw Error('delete');return {deleted:true}}
 if(op==='pushKey')return {key:(await pushKeys()).publicKey}
 if(op==='subscribe'||op==='unsubscribe'){
  const sub=q.sub;let u;try{u=new URL(sub.endpoint)}catch{fail('Service push incompatible')}
  if(u.protocol!=='https:'||u.port||u.username||u.password||sub.endpoint.length>2500||!/^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)$/i.test(u.hostname))fail('Service push incompatible')
  await call('/rest/v1/push_subs82?endpoint=eq.'+encodeURIComponent(sub.endpoint),{method:'DELETE'})
  if(op==='subscribe'){if(!sub.keys?.auth||!sub.keys?.p256dh)fail('Abonnement incomplet');await call('/rest/v1/push_subs82',{body:{endpoint:sub.endpoint,owner:uid,sub:{endpoint:sub.endpoint,keys:{auth:String(sub.keys.auth),p256dh:String(sub.keys.p256dh)}}}})}
  return {ok:true}}
 if(op==='prepare'||op==='watch'||op==='media'){
  const link=id(q.id),path=await rpc('mediapath82',{uid,pro,link_id:link,media_id:op==='watch'?id(q.media):null})
  if(!path)fail(op==='watch'?'Média absent':'Accès refusé',403)
  if(op==='watch'){const r=await call('/storage/v1/object/sign/'+BUCKET+'/'+path,{body:{expiresIn:600}});if(!r.ok)fail('Média absent',404);return {url:URL0+'/storage/v1'+r.data.signedURL}}
  const prefix=link+'/'+uid+'/'
  if(op==='prepare'){const p=prefix+crypto.randomUUID(),r=await call('/storage/v1/object/upload/sign/'+BUCKET+'/'+p,{body:{}});if(!r.ok)throw Error('sign');return {url:URL0+'/storage/v1'+r.data.url,path:p}}
  if(typeof q.path!=='string'||!q.path.startsWith(prefix)||!UUID.test(q.path.slice(prefix.length)))fail('Accès refusé',403)
  const info=await call('/storage/v1/object/info/'+BUCKET+'/'+q.path,{method:'GET'});if(!info.ok)fail('Photo introuvable')
  const type=String(info.data.content_type||info.data.contentType||info.data.metadata?.mimetype||''),size=Number(info.data.size||info.data.metadata?.size||0)
  if(!/^image\/(jpeg|png|webp)$/.test(type)||size>5*1024*1024){await files([q.path]);fail('Photo JPEG, PNG ou WebP de 5 Mo maximum')}
  return finish(await rpc('write98',{uid,pro,op,q:{id:link,path:q.path,msg:text(q.msg,300,'Commentaire')}}),op)
 }
 if(op==='prepareDiploma'||op==='diploma'){
  if(!pro)fail('Accès refusé',403)
  const prefix='diplomes/'+uid+'/'
  if(op==='prepareDiploma'){const p=prefix+crypto.randomUUID(),r=await call('/storage/v1/object/upload/sign/'+BUCKET+'/'+p,{body:{}});if(!r.ok)throw Error('sign');return {url:URL0+'/storage/v1'+r.data.url,path:p}}
  if(typeof q.path!=='string'||!q.path.startsWith(prefix)||!UUID.test(q.path.slice(prefix.length)))fail('Accès refusé',403)
  const info=await call('/storage/v1/object/info/'+BUCKET+'/'+q.path,{method:'GET'});if(!info.ok)fail('Justificatif introuvable')
  const type=String(info.data.content_type||info.data.contentType||info.data.metadata?.mimetype||''),size=Number(info.data.size||info.data.metadata?.size||0)
  if(!/^image\/(jpeg|png|webp)$/.test(type)||size>5*1024*1024){await files([q.path]);fail('Photo JPEG, PNG ou WebP de 5 Mo maximum')}
  const old=await call('/rest/v1/diplomas98?select=path&coach=eq.'+uid,{method:'GET'})
  const r=await rpc('write98',{uid,pro,op,q:{label:text(q.label,200,'Diplôme'),path:q.path}});if(old.data?.[0]?.path&&old.data[0].path!==q.path)await files([old.data[0].path]);return finish(r,op)
 }
 if(op==='progress')return rpc('progress98',{uid,pro,link_id:id(q.id)})
 if(op==='directory')return rpc('directory98',{uid})
 if(op==='read')return rpc('read98',{uid,pro})
 if(!Object.hasOwn(CHECK,op))fail('Opération indisponible')
 if(pro&&['join','previewInvite'].includes(op))fail('Connecte-toi avec ton compte athlète pour accepter une invitation.')
 const clean=CHECK[op](q);if(!['new','join','previewInvite','profile','agenda','reports','leadAccept','leadRefuse','adfacts','flag'].includes(op))clean.id=id(q.id)
 return finish(await rpc('write98',{uid,pro,op,q:clean}),op)
}
function finish(r,op){
 if(r._remove?.length)files(r._remove)
 if(r._target&&TITLES[op]){const job=notify(r._target,op).catch(()=>{});globalThis.EdgeRuntime?.waitUntil?.(job)}
 delete r._remove;delete r._target;delete r._new;return r
}
export async function serve(req){
 const origin=req.headers.get('origin'),headers={'Access-Control-Allow-Origin':ORIGINS.includes(origin)?origin:ORIGINS[0],Vary:'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Max-Age':'3600','Cache-Control':'no-store'}
 const reply=(x,status=200)=>Response.json(x,{headers,status})
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 if(req.method!=='POST')return reply({error:'Méthode refusée'},405)
 try{
  const jwt=req.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!jwt)return reply({error:'Connexion requise'},401)
  const raw=await req.text();if(raw.length>4200000)return reply({error:'Envoi trop volumineux'},413)
  let q;try{q=JSON.parse(raw)}catch{return reply({error:'Requête illisible'},400)}
  if(!q||typeof q.op!=='string'||(q.op!=='backup'&&raw.length>600000))return reply({error:'Opération indisponible'},400)
  const who=await call('/auth/v1/user',{method:'GET',jwt}),user=who.data;if(!who.ok||!user?.id)return reply({error:'Connexion requise'},401)
  const meta=user.app_metadata||{},paid=meta.coach_until?Date.parse(meta.coach_until)>Date.now():null
  const pro=meta.serv_role==='coach'&&paid!==false
  if(!pro&&!user.email_confirmed_at)return reply({error:'Confirme ton adresse mail'},401)
  return reply({...await handle(q,user,pro),account:user.id})
 }catch(e){
  if(e.shown)return reply({error:e.message},e.status)
  console.error('repush82',e.message);return reply({error:'Serveur indisponible'},503)}
}
if(import.meta.main)Deno.serve(serve)
