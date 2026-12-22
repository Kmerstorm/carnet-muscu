// Chrono seul, sur Android 16 : mise à jour en direct
import {execSync} from 'node:child_process'
import {writeFileSync,readFileSync} from 'node:fs'
const P='fr.repush.app',sh=c=>{try{return execSync(`adb shell "${c.replaceAll('"','\\"')}"`,{encoding:'utf8',maxBuffer:3e7})}catch(e){return String(e.stdout||e.message)}}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),shot=n=>writeFileSync('out/essai/'+n+'.png',execSync('adb exec-out screencap -p',{maxBuffer:3e7}))
/* Le lanceur du téléphone virtuel se bloque parfois : on ferme sa fenêtre « ne répond pas ». */
const calm=async()=>{for(let i=0;i<4;i++){if(!/Application Not Responding|isn.t responding/.test(sh('dumpsys window windows | grep -E "Window #|mCurrentFocus"')))return;const x=sh('uiautomator dump /sdcard/u.xml >/dev/null; cat /sdcard/u.xml').match(/text="Wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(x)sh(`input tap ${(+x[1]+ +x[3])/2|0} ${(+x[2]+ +x[4])/2|0}`);await wait(2500)}}
const t=(n,x)=>console.log((x?'ok    ':'ÉCHEC ')+n);process.on('unhandledRejection',()=>{});process.on('uncaughtException',e=>console.log('note',String(e.message).slice(0,120)))
await wait(60000);await calm()
console.log('Android',sh('getprop ro.build.version.sdk').trim())
sh(`pm grant ${P} android.permission.POST_NOTIFICATIONS`);sh('locksettings set-disabled false');sh(`am start -W -n ${P}/fr.repush.app.Mesures --es jeu repos`)
await wait(4000);console.log(sh('logcat -d -s RepushRest:* AndroidRuntime:E').slice(-3000))
const n=sh('dumpsys notification --noredact');t('notification du chrono',n.includes('rest90'));t('mise à jour en direct acceptée',/PROMOTED_ONGOING/.test(n));console.log(n.split('\n').filter(l=>/flags=|android.title|template/.test(l)).slice(0,12).join('\n'))
await calm();shot('20-android16-barre');sh('input keyevent 3');await wait(3000);await calm();shot('21-android16-accueil');sh('cmd statusbar expand-notifications');await wait(2000);shot('22-android16-panneau');sh('cmd statusbar collapse');await wait(700)
sh('input keyevent 26');await wait(4000);sh('input keyevent 224');await wait(2500);await calm();shot('23-android16-verrouille')
t('aucun plantage',!/FATAL EXCEPTION[\s\S]{0,300}fr\.repush/.test(execSync('adb logcat -d',{maxBuffer:9e7,encoding:'utf8'})));process.exit(0)
