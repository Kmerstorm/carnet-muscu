// Chrono seul, sur Android 16 : mise à jour en direct
import {_android} from 'playwright'
import {execSync} from 'node:child_process'
import {writeFileSync,readFileSync} from 'node:fs'
const P='fr.repush.app',sh=c=>{try{return execSync(`adb shell "${c.replaceAll('"','\\"')}"`,{encoding:'utf8',maxBuffer:3e7})}catch(e){return String(e.stdout||e.message)}}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),shot=n=>writeFileSync('out/essai/'+n+'.png',execSync('adb exec-out screencap -p',{maxBuffer:3e7}))
const t=(n,x)=>console.log((x?'ok    ':'ÉCHEC ')+n);process.on('unhandledRejection',()=>{});process.on('uncaughtException',e=>console.log('note',String(e.message).slice(0,120)))
const [d]=await _android.devices();d.setDefaultTimeout(60000);console.log(d.model(),sh('getprop ro.build.version.sdk').trim())
sh(`pm grant ${P} android.permission.POST_NOTIFICATIONS`);sh(`am start -W -n ${P}/.Main`)
const p=await (await d.webView({pkg:P})).page();p.on('dialog',()=>{});await wait(6000)
await p.evaluate(()=>app84('rest',{end:Date.now()+120000,label:'Développé couché — série 3 · 80 kg × 8'}));await wait(4000)
const n=sh('dumpsys notification --noredact');t('notification du chrono',n.includes('rest90'));t('mise à jour en direct acceptée',/PROMOTED_ONGOING/.test(n));console.log(n.split('\n').filter(l=>/flags=|android.title|template/.test(l)).slice(0,12).join('\n'))
shot('20-android16-barre');sh('input keyevent 3');await wait(2000);shot('21-android16-accueil');sh('cmd statusbar expand-notifications');await wait(2000);shot('22-android16-panneau');sh('cmd statusbar collapse');await wait(700)
sh('input keyevent 26');await wait(4000);sh('input keyevent 224');await wait(2500);shot('23-android16-verrouille')
t('aucun plantage',!/FATAL EXCEPTION[\s\S]{0,300}fr\.repush/.test(execSync('adb logcat -d',{maxBuffer:9e7,encoding:'utf8'})));await d.close();process.exit(0)
