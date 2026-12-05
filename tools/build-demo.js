'use strict';
// Zostaví webový náhľad bez servera a bez siete: dist/demo/index.html (nastavenia) a dist/demo/live.html (pult).
// Beží v ňom rovnaké jadro (core.js) ako v aplikácii, API servera sa simuluje v prehliadači.
// Použitie: node tools/build-demo.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const VERSION = JSON.parse(read('package.json')).version;
const noEnd = (n, s) => { if (s.includes('</script')) throw new Error(n + ' obsahuje </script'); return s; };

const mods = ['engine', 'config', 'presets-builtin', 'core']
  .map(n => `${JSON.stringify(n)}:function(module,exports,require){${noEnd(n, read(n + '.js'))}\n}`).join(',\n');

const shim = `
(function(){
const Buffer={alloc:n=>new Uint8Array(n)};
const defs={${mods}};
const M={};
function req(n){n=n.replace(/^\\.\\//,'').replace(/\\.js$/,'');if(M[n])return M[n].exports;const m={exports:{}};M[n]=m;defs[n](m,m.exports,req);return m.exports}
const E=req('engine'),C=req('config'),PB=req('presets-builtin'),CORE=req('core');
const VERSION=${JSON.stringify(VERSION)};
const LS=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const SV=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let user=Array.isArray(LS('pxeng-demo-presets'))?LS('pxeng-demo-presets'):[];
const presets={
  list:()=>({builtin:PB.BUILTIN,user}),
  get:id=>PB.BUILTIN.find(p=>p.id===id)||user.find(p=>p.id===id),
  add:(name,arr)=>{user.push({id:Math.random().toString(16).slice(2,10),name:String(name||'').trim().slice(0,40)||'Moja predvoľba',values:PB.snapshot(arr,E.CHANNELS)});SV('pxeng-demo-presets',user)},
  remove:id=>{user=user.filter(p=>p.id!==id);SV('pxeng-demo-presets',user)},
};
const saved=LS('pxeng-demo-cfg')||{};
let st=LS('pxeng-demo-state');
if(!st){const m=Uint8Array.from(E.CHANNELS.map(c=>c.d));PB.applyTo(PB.BUILTIN[0],m);st={manual:Array.from(m),current:PB.BUILTIN[0].id}}
const core=CORE.createCore({cfg:{...C.DEF,source:'manual',...saved,cid:'0'.repeat(32)},presets,state0:st,
  onCfg:c=>SV('pxeng-demo-cfg',c),onState:s=>SV('pxeng-demo-state',s)});
const ok=(o,code)=>Promise.resolve(new Response(JSON.stringify(o),{status:code||200,headers:{'Content-Type':'application/json'}}));
const realFetch=window.fetch?window.fetch.bind(window):null;
window.fetch=(u,o)=>{
  o=o||{};const url=String(u),m=(o.method||'GET').toUpperCase();
  if(url==='/pair/status')return ok({status:'approved'});
  if(!url.startsWith('/api/'))return realFetch(u,o);
  let b={};try{b=o.body?JSON.parse(o.body):{}}catch(e){}
  if(url==='/api/info')return ok({version:VERSION,cfg:core.cfg,channels:E.CHANNELS,fx:E.FX,slot:E.SLOT,mappings:E.MAPPINGS,interfaces:[],local:false,urls:[]});
  if(url.startsWith('/api/devices'))return ok({pending:[],approved:[],requireApproval:true,urls:[]});
  if(url==='/api/config'){delete b.source;delete b.playlist;delete b.fadeTime;delete b.tempoLock;return ok({cfg:core.setCfg(b)})}
  const r=core.api(m,url,b);
  return r?ok(r.body,r.code):ok({error:'Nenájdené'},404);
};
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const t0=performance.now();let frames=0,outFps=0,last=null;
setInterval(()=>{last=core.frame((performance.now()-t0)/1000);frames++},25);
setInterval(()=>{outFps=frames;frames=0},1000);
window.EventSource=class{
  constructor(){this.l={};
    this.a=setInterval(()=>{if(last)this.emit('frame',core.layoutRev()+','+b64(last.preview))},40);
    this.b=setInterval(()=>this.emit('status',JSON.stringify({source:core.cfg.source,inputOk:false,pps:0,lastAgo:null,outFps,
      values:core.values(),layoutRev:core.layoutRev(),seen:[],error:'',sendErrors:0,pending:0,live:core.live()})),250)}
  addEventListener(t,f){(this.l[t]=this.l[t]||[]).push(f)}
  emit(t,data){for(const f of this.l[t]||[])f({data})}
  close(){clearInterval(this.a);clearInterval(this.b)}
};
})();
`;

const banner = `<div style="background:#2a1f4a;color:#ecedf0;padding:10px max(3vw,14px);font-size:14px;line-height:1.4">
Webový náhľad Pixel Engine v${VERSION}: rovnaký engine ako aplikácia, ale nič neposiela do siete a Titan tu nepríde.
Nastavenia a vlastné predvoľby sa ukladajú len v tomto prehliadači.</div>`;
function page(file, links) {
  let html = read('public/' + file);
  html = html.replace('<script src="/qrcode.js"></script>', () => '<script>' + noEnd('qrcode', read('public/qrcode.js')) + '</script>');
  const eng = `(function(){const Buffer={alloc:n=>new Uint8Array(n)};const module={exports:{}};\n${read('engine.js')}\nwindow.PXE=module.exports})();`;
  html = html.replace('<script src="/engine.js"></script>', () => '<script>' + noEnd('engine', eng) + '</script>');
  html = html.replace('<script src="/thumbs.js"></script>', () => '<script>' + noEnd('thumbs', read('public/thumbs.js')) + '</script>');
  html = html.replace('<body>', '<body>\n' + banner);
  for (const [a, b] of links) html = html.split(a).join(b);
  const at = html.lastIndexOf('<script>');
  return html.slice(0, at) + '<script>' + shim + '</script>\n' + html.slice(at);
}
const out = path.join(root, 'dist', 'demo');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), page('index.html', [['href="/live"', 'href="live.html"']]));
fs.writeFileSync(path.join(out, 'live.html'), page('live.html', [['href="/"', 'href="index.html"'], ["location.href='/live'", "location.reload()"]]));
console.log('dist/demo/index.html, dist/demo/live.html');
