'use strict';
// Zostaví dist/demo.html: celé webové rozhranie + engine v jednom súbore, bez servera a bez siete.
// API servera (/api/*, /events) sa simuluje priamo v prehliadači. Použitie: node tools/build-demo.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const VERSION = JSON.parse(read('package.json')).version;

const mods = ['engine', 'config', 'presets-builtin'].map(n => {
  const src = read(n + '.js');
  if (src.includes('</script')) throw new Error(n + ' obsahuje </script');
  return `${JSON.stringify(n)}:function(module,exports,require){${src}\n}`;
}).join(',\n');

const shim = `
(function(){
const Buffer={alloc:n=>new Uint8Array(n)};
const defs={${mods}};
const M={};
function req(n){n=n.replace(/^\\.\\//,'').replace(/\\.js$/,'');if(M[n])return M[n].exports;const m={exports:{}};M[n]=m;defs[n](m,m.exports,req);return m.exports}
const E=req('engine'),C=req('config'),PB=req('presets-builtin');
const VERSION=${JSON.stringify(VERSION)};
const LS=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const SV=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const saved=LS('pxeng-demo-cfg')||{};
let cfg=C.validate({...C.DEF,source:'manual',...saved,cid:'0'.repeat(32)});
const manual=Uint8Array.from(E.CHANNELS.map(c=>c.d));
const savedVals=LS('pxeng-demo-values');
if(Array.isArray(savedVals)&&savedVals.length===manual.length)manual.set(savedVals);else PB.applyTo(PB.BUILTIN[0],manual);
const dmx=new Uint8Array(E.CHANNELS.length);
let user=Array.isArray(LS('pxeng-demo-presets'))?LS('pxeng-demo-presets'):[];
let render=E.makeRenderer(cfg),rev=1,frames=0,outFps=0;
const saveCfg=()=>SV('pxeng-demo-cfg',cfg),saveVals=()=>SV('pxeng-demo-values',Array.from(manual));
const list=()=>({builtin:PB.BUILTIN,user});
const ok=o=>Promise.resolve(new Response(JSON.stringify(o),{headers:{'Content-Type':'application/json'}}));
const realFetch=window.fetch?window.fetch.bind(window):null;
window.fetch=(u,o)=>{
  o=o||{};const url=String(u),m=(o.method||'GET').toUpperCase();
  if(!url.startsWith('/api/'))return realFetch(u,o);
  let b={};try{b=o.body?JSON.parse(o.body):{}}catch(e){}
  if(url==='/api/info')return ok({version:VERSION,cfg,channels:E.CHANNELS,fx:E.FX,slot:E.SLOT,mappings:E.MAPPINGS,interfaces:[],local:false,urls:[]});
  if(url.startsWith('/api/devices'))return ok({pending:[],approved:[],requireApproval:true,urls:[]});
  if(url==='/api/config'){cfg=C.validate({...cfg,...b,cid:cfg.cid});render=E.makeRenderer(cfg);rev++;saveCfg();return ok({cfg})}
  if(url==='/api/manual'){
    if(Array.isArray(b.values))b.values.slice(0,manual.length).forEach((v,i)=>manual[i]=Math.max(0,Math.min(255,v|0)));
    if(Number.isInteger(b.i)&&b.i>=0&&b.i<manual.length)manual[b.i]=Math.max(0,Math.min(255,b.v|0));
    saveVals();return ok({values:Array.from(manual)})}
  if(url==='/api/source'){cfg.source=b.source==='manual'?'manual':'dmx';saveCfg();return ok({source:cfg.source,values:Array.from(manual)})}
  if(url==='/api/presets'&&m==='GET')return ok(list());
  if(url==='/api/presets'&&m==='POST'){const name=String(b.name||'').trim().slice(0,40)||'Moja predvoľba';
    user.push({id:Math.random().toString(16).slice(2,10),name,values:PB.snapshot(cfg.source==='manual'?manual:dmx,E.CHANNELS)});SV('pxeng-demo-presets',user);return ok(list())}
  if(url==='/api/presets/apply'){const p=PB.BUILTIN.find(x=>x.id===b.id)||user.find(x=>x.id===b.id);
    if(!p)return ok({error:'Predvoľba neexistuje'});cfg.source='manual';saveCfg();PB.applyTo(p,manual);saveVals();return ok({source:cfg.source,values:Array.from(manual)})}
  if(url.startsWith('/api/presets/')&&m==='DELETE'){const id=decodeURIComponent(url.slice(13));user=user.filter(p=>p.id!==id);SV('pxeng-demo-presets',user);return ok(list())}
  return ok({error:'Nenájdené'});
};
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const t0=performance.now();
window.EventSource=class{
  constructor(){this.l={};
    this.a=setInterval(()=>{const out=render(cfg.source==='manual'?manual:dmx,(performance.now()-t0)/1000);frames++;
      this.emit('frame',rev+','+b64(out.preview))},33);
    this.b=setInterval(()=>this.emit('status',JSON.stringify({source:cfg.source,inputOk:false,pps:0,lastAgo:null,outFps,
      values:Array.from(cfg.source==='manual'?manual:dmx),layoutRev:rev,seen:[],error:'',sendErrors:0})),250);
    setInterval(()=>{outFps=frames;frames=0},1000)}
  addEventListener(t,f){(this.l[t]=this.l[t]||[]).push(f)}
  emit(t,data){for(const f of this.l[t]||[])f({data})}
  close(){clearInterval(this.a);clearInterval(this.b)}
};
})();
`;

let html = read('public/index.html');
const qr = read('public/qrcode.js');
if (qr.includes('</script')) throw new Error('qrcode.js obsahuje </script');
html = html.replace('<script src="/qrcode.js"></script>', () => '<script>' + qr + '</script>');
const banner = `<div style="background:#2a1f4a;color:#ecedf0;padding:10px max(3vw,14px);font-size:14px;line-height:1.4">
Webový náhľad Pixel Engine v${VERSION}: rovnaký engine a rozhranie ako aplikácia, ale nič neposiela do siete a Titan tu nepríde.
Nastavenia a vlastné predvoľby sa ukladajú len v tomto prehliadači.</div>`;
html = html.replace('<body>', '<body>\n' + banner);
html = html.replace('<title>Pixel Engine</title>', '<title>Pixel Engine náhľad</title>');
const at = html.lastIndexOf('<script>');
html = html.slice(0, at) + '<script>' + shim + '</script>\n' + html.slice(at);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'demo.html'), html);
console.log('dist/demo.html', Math.round(html.length / 1024) + ' kB');
