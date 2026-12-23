import {_android} from 'playwright'
import {execSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
const P='fr.repush.app',sh=c=>{try{return execSync(`adb shell "${c.replaceAll('"','\\"')}"`,{encoding:'utf8',maxBuffer:3e7})}catch(e){return String(e.stdout||e.message)}}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),shot=n=>writeFileSync('out/essai/'+n+'.png',execSync('adb exec-out screencap -p',{maxBuffer:3e7}))
/* Le lanceur du téléphone virtuel se bloque parfois : on ferme sa fenêtre « ne répond pas ». */
const calm=async()=>{for(let i=0;i<4;i++){if(!/Application Not Responding|isn.t responding/.test(sh('dumpsys window windows | grep -E "Window #|mCurrentFocus"')))return;const x=sh('uiautomator dump /sdcard/u.xml >/dev/null; cat /sdcard/u.xml').match(/text="Wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(x)sh(`input tap ${(+x[1]+ +x[3])/2|0} ${(+x[2]+ +x[4])/2|0}`);await wait(2500)}}
await wait(45000);await calm()
let ok=0,ko=0;const t=(n,x,more='')=>{x?ok++:ko++;console.log((x?'ok    ':'ÉCHEC ')+n+(more?' · '+more:''))}
const step=async(n,f)=>{try{await calm();await f()}catch(e){t(n,false,String(e.message).split('\n')[0])}}
process.on('unhandledRejection',()=>{});process.on('uncaughtException',e=>console.log('note',String(e.message).slice(0,120)))
const listen=p=>{p.on('dialog',()=>{});p.on('pageerror',e=>errors.push(String(e).slice(0,200)));return p},errors=[]
const [device]=await _android.devices();device.setDefaultTimeout(40000);console.log(device.model(),sh('getprop ro.build.version.sdk').trim(),(sh('dumpsys webviewupdate | grep "Current WebView"')).trim())
const open=async(args='')=>{sh(`am start -W -n ${P}/.Main ${args}`);const w=await device.webView({pkg:P});const p=await w.page();return p}
const ready=p=>p.waitForFunction(()=>location.pathname.endsWith('app.html')&&typeof render=='function'&&!document.getElementById('boot78'),null,{timeout:40000})
const auth='serv70.auth'
let p=listen(await open())
await step('connexion',async()=>{await p.waitForFunction(()=>!document.getElementById('boot78')&&document.getElementById('login')?.offsetWidth>0);await wait(800);shot('1-connexion');t('écran de connexion embarqué',(await p.evaluate(()=>location.origin))==='https://appassets.androidplatform.net');t('accès de test masqués',await p.evaluate(()=>document.getElementById('legacy75').hidden&&[...document.querySelectorAll('.test84')].every(x=>x.hidden)))})
sh(`pm grant ${P} android.permission.POST_NOTIFICATIONS`)
await step('carnet',async()=>{
 const demo=readFileSync('android/essais/carnet-fictif.json','utf8')
 await p.evaluate(d=>{const id='essai';localStorage.setItem('serv70.auth',JSON.stringify({access_token:'x',refresh_token:'x',until:Date.now()+9e8}));localStorage.setItem('serv83.who',JSON.stringify({id,role:'athlete',personal:true,email:'essai@example.invalid'}));localStorage.setItem('serv70.essai.surcharge.v1',d);localStorage.setItem('serv70.essai.ironlog.profiles',JSON.stringify([{id:'main',name:'Alex'}]));localStorage.setItem('serv70.essai.ironlog.cur','main');location.href='./'},demo)
 await ready(p);await wait(4000);shot('2-accueil-sombre');t('carnet chargé',(await p.evaluate(()=>S.sessions.length))===57);t('largeur correcte',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 t('notifications vues par la page',(await p.evaluate(()=>Notification.permission))==='granted')})
await step('images',async()=>{await p.evaluate(()=>{location.hash='exercices'});await wait(5000);shot('3-exercices');t('images d’exercice embarquées',await p.evaluate(()=>document.querySelectorAll('rp-thumb[data-ready=yes]').length)>2)})
await step('banque d’exercices',async()=>{const r=await p.evaluate(async()=>{let n=0;const ko=[];for(const id of Object.keys(bank37))for(const th of['d','l'])for(const k of['a','b'])try{const i=new Image();i.src=await resource37(id,k,th);await i.decode();n++}catch{ko.push(id+th+k)}return{n,ko}});t('toutes les photos embarquées',r.n>=660&&!r.ko.length,JSON.stringify(r))})
await step('thème clair',async()=>{await p.evaluate(()=>{location.hash='seance'});await wait(600);await p.evaluate(()=>{S.settings.skin='gympt';document.documentElement.dataset.skin='gympt';applyTheme();render.force=true;render()});await wait(8000);shot('4-accueil-clair');await p.evaluate(()=>{S.settings.skin='core';document.documentElement.dataset.skin='core';applyTheme();render.force=true;render()});await wait(700)})
await step('chrono',async()=>{
 await p.evaluate(()=>document.querySelector('#nav [data-a=navSeance]').click());await wait(1200);shot('5-demarrer');await p.evaluate(()=>document.querySelector('.qs-go').click());await wait(9000);shot('6-seance')
 await p.evaluate(()=>startRest(45));await wait(1500);const n=sh('dumpsys notification --noredact');t('notification du chrono',n.includes('epos')&&n.includes(P));t('canal du chrono visible écran verrouillé',/rest90/.test(n));t('service de repos actif',sh(`dumpsys activity services ${P}`).includes('isForeground=true'))
 await calm();sh('cmd statusbar expand-notifications');await wait(1500);shot('7-notification');sh('cmd statusbar collapse');await wait(500)
 sh('locksettings set-disabled false');sh('input keyevent 26');await wait(4000);sh('input keyevent 224');await wait(1500);await calm();shot('8-verrouille');sh('input keyevent 26')
 await wait(40000);const e=sh('dumpsys notification --noredact');t('alerte de fin, écran éteint',e.includes('reparti'));t('service arrêté après le repos',!sh(`dumpsys activity services ${P}`).includes('isForeground=true'))
 sh('input keyevent 224');sh('wm dismiss-keyguard');await wait(8000);shot('9-fin-repos')
 await p.evaluate(()=>startRest(60));await wait(1200);await p.evaluate(()=>stopRest());await wait(1200);t('chrono annulé retire la notification',!sh(`dumpsys activity services ${P}`).includes('isForeground=true'))})
await step('actions',async()=>{await p.evaluate(()=>startRest(60));await wait(1000);const a=await p.evaluate(()=>rest.end);await p.evaluate(()=>native84('rest',{add:30}));t('+30 s repris dans l’appli',(await p.evaluate(()=>rest.end))-a===30000);await p.evaluate(()=>native84('rest',{skip:true}));t('Passer repris dans l’appli',!(await p.evaluate(()=>rest.iv)))})
await step('retour',async()=>{await p.evaluate(()=>{S.active=null;Store.saveActive();closeWorkout()});await wait(1200);await p.evaluate(()=>{location.hash='historique'});await wait(1200);sh('input keyevent 4');await wait(1500);t('retour vers l’accueil',(await p.evaluate(()=>view))==='seance');await p.evaluate(()=>cloudMenu74());await wait(6000);shot('10-compte');sh('input keyevent 4');await wait(1200);t('retour ferme le panneau',!(await p.evaluate(()=>document.querySelector('#modal').classList.contains('open'))));sh('input keyevent 4');await wait(1500);t('retour à l’accueil quitte l’appli',!sh('dumpsys activity activities | grep ResumedActivity').includes(P))})
await step('rappels',async()=>{sh(`am start -n ${P}/.Main`);await wait(1500)
 const at=sh("date '+%s'").trim()*1000+130000;await p.evaluate(ms=>{const d=new Date(ms),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');S.settings.daily77={water:h,bed:'22:30'};S.settings.alarm47={days:[0,2,4],time:'18:00',id:''};cacheLocal()},at);await wait(800)
 t('rappels programmés',(sh(`dumpsys alarm`).match(/fr\.repush\.app\.REMIND/g)||[]).length>=3)
 sh('input keyevent 3');await wait(1000);sh(`am kill ${P}`);let seen=false;for(let i=0;i<20&&!seen;i++){await wait(12000);seen=sh('dumpsys notification --noredact').includes('verre d')}t('rappel reçu, appli fermée',seen);if(seen){sh('cmd statusbar expand-notifications');await wait(1500);shot('11-rappel');sh('cmd statusbar collapse')}})
await step('hors ligne',async()=>{sh('svc wifi disable');sh('svc data disable');sh(`am force-stop ${P}`);await wait(2000);const s=Date.now();p=listen(await open());await ready(p);t('ouverture à froid hors ligne',(await p.evaluate(()=>S.sessions.length))===57,((Date.now()-s)/1000).toFixed(1)+' s (téléphone virtuel)');await wait(1200);shot('12-hors-ligne');sh('svc wifi enable');sh('svc data enable')})
await step('santé',async()=>{for(const x of['READ_STEPS','READ_SLEEP','READ_TOTAL_CALORIES_BURNED','READ_NUTRITION','READ_WEIGHT','READ_EXERCISE','WRITE_EXERCISE'])sh(`pm grant ${P} android.permission.health.${x}`)
 await p.evaluate(()=>{location.hash='applis'});await wait(800);await p.evaluate(()=>hcmd76('connect'));await wait(6000);shot('13-sante');t('Health Connect répond',['ok','denied','install'].includes(await p.evaluate(()=>hc76.state)),await p.evaluate(()=>hc76.state+' '+JSON.stringify(hc76.permissions||{})+' '+JSON.stringify(hc76.failures||[])));if(!sh('dumpsys activity activities | grep ResumedActivity').includes(P)){sh('input keyevent 4');await wait(1000)}})
await step('santé, mesures fictives',async()=>{for(const [q,j] of[[P,'a'],[P+'.source','b']]){for(const x of['STEPS','SLEEP','NUTRITION','WEIGHT'])sh(`pm grant ${q} android.permission.health.WRITE_${x}`);sh(`am start -W -n ${q}/fr.repush.app.Mesures --es jeu ${j}`);await wait(5000)}
 console.log(sh('logcat -d -s RepushMesures:*').split('\n').slice(-4).join(' / '))
 sh(`am start -n ${P}/.Main`);await wait(2000);await p.evaluate(()=>hcmd76('read'));await wait(9000)
 const d=await p.evaluate(()=>({h:hc76.days?.[day76(Date.now()-864e5)],apps:hc76.foodApps,step:hc76.stepApps}));console.log(JSON.stringify(d))
 t('repas : un seul exportateur compté',d.h?.kcalIn===2000&&d.apps?.length===2);t('macros du même exportateur',d.h?.protein===140);t('pas : une seule source, jamais la somme',d.h?.steps===7000&&d.step?.length===2);t('nuit à cheval sur minuit rattachée au réveil',d.h?.sleep===8)
 await p.evaluate(x=>meal84(x),P+'.source');await wait(8000);t('choix de l’appli des repas respecté',(await p.evaluate(()=>hc76.days[day76(Date.now()-864e5)].kcalIn))===700);await p.evaluate(()=>meal84(''));shot('16-sante-mesures')})
await step('santé, échanges',async()=>{for(const x of['READ_WEIGHT','READ_EXERCISE','WRITE_EXERCISE'])sh(`pm grant ${P} android.permission.health.${x}`)
 sh(`am start -n ${P}/.Main`);await wait(1500);await p.evaluate(()=>{window.w90=null;on84('workouts',d=>window.w90=d);S.sessions.push({...S.sessions[0],id:'essai90',date:Date.now()-5*36e5,duration:3000});hcmd76('read')});await wait(10000)
 const d=await p.evaluate(()=>({w:window.w90,apps:hc76.apps,kg:hc76.weights,f:hc76.failures}));console.log(JSON.stringify(d));t('séance REPUSH écrite dans Health Connect',d.w?.state==='ok'&&d.w.ids.includes('essai90'));t('dernier envoi de chaque appli connu',Object.values(d.apps||{}).some(x=>x.last>0));t('pesée d’une autre appli lue',d.kg?.[0]?.kg===77.4)
 await p.evaluate(()=>{location.hash='applis'});await wait(1500);shot('17-applis')})
await step('abonnements',async()=>{const r=await p.evaluate(()=>new Promise(d=>{on84('billing',d);app84('products');setTimeout(()=>d('silence'),15000)}));t('facturation : réponse propre sans produit',r!=='silence',JSON.stringify(r))})
await step('invitation',async()=>{sh(`am start -a android.intent.action.VIEW -d "repush://join?code=10000000-0000-4000-8000-000000000001" ${P}`);await wait(6000);t('lien d’invitation reconnu',await p.evaluate(()=>location.href.includes('join=')));shot('14-invitation')})
await step('logo',async()=>{const who=()=>sh(`cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER ${P}`)
 sh('am force-stop '+P);await wait(3000);p=listen(await open());await p.evaluate(()=>{if(!location.pathname.endsWith('app.html'))location.href='./app.html'}).catch(()=>{});await wait(1500);await ready(p);t('logo sombre par défaut',/\/\.Main\s*$/.test(who().trim()),who().trim().split('\n').pop())
 await p.evaluate(()=>{window.__logo=1;location.hash='reglages'});await wait(1500);shot('18-reglages');await p.evaluate(()=>setLogo101(true));await wait(1500);t('rien ne change pendant l’usage',/\/\.Main\s*$/.test(who().trim()))
 sh('input keyevent 3');await wait(5000);t('logo clair actif après la sortie',/\.MainLight/.test(who()),who().trim().split('\n').pop());shot('19-accueil-telephone')
 sh(`am start -n ${P}/.MainLight`);await wait(3000);t('l’appli reprend où elle était',(await p.evaluate(()=>window.__logo+view))==='1reglages')
 await p.evaluate(()=>setLogo101(false));sh('input keyevent 3');await wait(5000);t('retour au logo sombre',/\/\.Main\s*$/.test(who().trim()));sh(`am start -n ${P}/.Main`);await wait(3000)
 t('carnet intact après changement de logo',(await p.evaluate(()=>S.sessions.length))>=57)})
await step('rotation',async()=>{sh('settings put system accelerometer_rotation 0');sh('settings put system user_rotation 1');await wait(6000);shot('15-paysage');sh('settings put system user_rotation 0');sh('cmd uimode night no');await wait(1500);t('page conservée après rotation et thème système',await p.evaluate(()=>!!document.body))})
t('aucune erreur JavaScript',!errors.length,errors.join(' | '));t('aucun plantage',!/FATAL EXCEPTION/.test(execSync('adb logcat -d',{maxBuffer:9e7,encoding:'utf8'}).split('\n').filter(l=>l.includes(P)||l.includes('FATAL')).join('\n')))
console.log(ok+' réussis, '+ko+' échoués');await device.close();process.exit(0)
