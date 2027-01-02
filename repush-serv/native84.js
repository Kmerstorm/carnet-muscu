/* REPUSH pour Android : pont entre l'interface et le téléphone. Sans effet sur le site web. */
(()=>{
 const own=window.STORE84=/RepushStore/.test(navigator.userAgent)
 window.WEB84='https://kmerstorm.github.io/carnet-muscu/repush-serv/'
 if(!own)return
 const app=window.app84=(cmd,data)=>{try{return prompt('repush.app',JSON.stringify({cmd,...data}))}catch{return null}}
 const listeners={}
 window.on84=(channel,fn)=>(listeners[channel]||=[]).push(fn)
 window.native84=(channel,data)=>{for(const fn of listeners[channel]||[])try{fn(data)}catch(e){console.error(e)}}
 document.documentElement.classList.add('apk752','store84')
 /* Notifications : même interface que le navigateur, autorisation Android derrière. */
 let seen=null;const state=()=>{if(seen)return seen;try{seen=JSON.parse(app('notif'))||'default'}catch{seen='default'}return seen}
 on84('notif',()=>seen=null);document.addEventListener('visibilitychange',()=>seen=null)
 class Native{constructor(title,o={}){window.toast?.(o.body||title)}close(){}static get permission(){return state()}static get maxActions(){return 0}
  static requestPermission(){return new Promise(done=>{const now=state();if(now==='granted')return done(now)
   let over=false;const end=()=>{if(!over){over=true;done(state())}}
   on84('notif',end);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(end,300)});app('askNotif');setTimeout(end,60000)})}}
 try{Object.defineProperty(window,'Notification',{value:Native,configurable:true,writable:true})}catch{}
 try{Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{app('awake',{on:true});return {addEventListener(){},release:async()=>{app('awake',{on:false})}}}}})}catch{}
 try{Object.defineProperty(navigator,'canShare',{configurable:true,value:d=>!d?.files?.length})
  Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{if(d?.files?.length)throw new TypeError('files');app('share',{title:d.title||'REPUSH',text:[d.text,d.url].filter(Boolean).join('\n')})}})}catch{}
 /* Fichiers : enregistrement avec le sélecteur Android. */
 const save=window.save84=async(blob,name)=>{
  const clean=String(name||'REPUSH').normalize('NFC').replace(/[^\p{L}0-9 ._()-]/gu,'-').slice(0,90)
  const data=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=ko;r.readAsDataURL(blob)})
  if(app('file',{name:clean,type:(blob.type||'application/octet-stream').split(';')[0],data})!=='ok')window.toast?.('Enregistrement impossible')
 }
 const take=a=>{if(!a?.hasAttribute('download')||!/^(blob|data):/.test(a.href))return false;fetch(a.href).then(r=>r.blob()).then(b=>save(b,a.download)).catch(()=>window.toast?.('Enregistrement impossible'));return true}
 const click=HTMLAnchorElement.prototype.click
 HTMLAnchorElement.prototype.click=function(){if(!take(this))click.call(this)}
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[download]');if(a&&e.isTrusted&&take(a))e.preventDefault()},true)
 /* Barres Android de la couleur du thème. */
 let last=null
 const paint=()=>{const root=document.documentElement,b=document.getElementById('boot78')
  const dark=b?!b.classList.contains('light'):root.dataset.skin?root.dataset.skin!=='gympt':localStorage.getItem('look76')!=='light'&&!root.classList.contains('light')&&!document.body?.classList.contains('light')
  if(dark!==last){last=dark;let start=dark;try{start=localStorage.getItem('look76')!=='light'}catch{}app('theme',{dark,start})}}
 const start=()=>{paint();new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin','class']});new MutationObserver(paint).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']})}
 document.body?start():document.addEventListener('DOMContentLoaded',start)
})();
