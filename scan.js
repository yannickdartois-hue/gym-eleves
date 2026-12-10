/* =====================================================================
   scan.js — lecture des QR codes « GYM » avec la caméra (jsQR)
   Commun à l'appli élève (transfert d'un élève) et à l'outil prof.
   ===================================================================== */
(function(root){
'use strict';
function b64urlToBytes(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
// Texte d'un QR « GYM1:… » (compressé) ou « GYM0:… » → objet
async function decoder(txt){
  txt=String(txt||'').trim();
  const m=/^GYM([01]):([A-Za-z0-9_-]+)$/.exec(txt);if(!m)throw new Error('Ce QR code ne vient pas de l’appli gym.');
  let bytes=b64urlToBytes(m[2]);
  if(m[1]==='1'){
    if(typeof DecompressionStream!=='function')throw new Error('Ce navigateur ne sait pas lire ce QR : mets à jour l’iPad (iOS 16.4 ou plus).');
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    bytes=new Uint8Array(buf);
  }
  const o=JSON.parse(new TextDecoder().decode(bytes));
  if(!o||o.a!=='GYM')throw new Error('QR code non reconnu.');
  return o;
}
/* Ouvre la caméra dans une fenêtre et appelle onCode(texte) à chaque QR lu.
   opts.continu : reste ouvert (outil prof) ; sinon se ferme au premier QR.
   opts.titre, opts.aide : textes. Renvoie une fonction pour fermer. */
/* Bip de scan, fort : onde carrée, volume maximal, deux notes montantes (réussi) ou une note grave (refusé).
   Le contexte audio est créé à l'ouverture du scanner (geste de l'utilisateur, exigé par iPad/iPhone). */
let AC=null;
function sonScan(ok){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const t0=AC.currentTime,comp=AC.createDynamicsCompressor();comp.connect(AC.destination);
  (ok?[[1568,0,.12],[2093,.13,.22]]:[[330,0,.35]]).forEach(([f,d,l])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;o.connect(g);g.connect(comp);
    g.gain.setValueAtTime(0.0001,t0+d);g.gain.exponentialRampToValueAtTime(1,t0+d+.01);g.gain.setValueAtTime(1,t0+d+l-.03);g.gain.exponentialRampToValueAtTime(0.0001,t0+d+l);o.start(t0+d);o.stop(t0+d+l+.02)})}catch(e){}
  try{navigator.vibrate&&navigator.vibrate(ok?[90,60,90]:[300])}catch(e){}}
/* déc. 2026 : QR en plusieurs parties — petit bip par partie, signal fort (3 notes + note longue) quand toutes sont lues */
function sonPartie(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.frequency.value=660;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.35,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+0.1);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+0.12)}catch(e){}}
function sonComplet(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t0=AC.currentTime,comp=AC.createDynamicsCompressor();comp.connect(AC.destination);
  [[880,0,.15],[1175,.17,.15],[1568,.34,.15],[1568,.62,.45]].forEach(([f,d,l])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;o.connect(g);g.connect(comp);g.gain.setValueAtTime(0.0001,t0+d);g.gain.exponentialRampToValueAtTime(1,t0+d+.01);g.gain.setValueAtTime(1,t0+d+l-.03);g.gain.exponentialRampToValueAtTime(0.0001,t0+d+l);o.start(t0+d);o.stop(t0+d+l+.02)})}catch(e){}
  try{navigator.vibrate&&navigator.vibrate([200,80,200,80,400])}catch(e){}}
function scanner(onCode,opts){
  opts=opts||{};try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}
  const v=document.createElement('div');
  v.className='scan-voile';
  v.innerHTML=`<div class="scan-fen" role="dialog" aria-modal="true"><h3>${opts.titre||'Scanner un QR code'}</h3>
    <div class="scan-cadre"><video playsinline muted></video><div class="scan-viseur"></div></div>
    <p class="scan-msg">${opts.aide||'Place le QR code dans le cadre.'}</p>
    <div class="scan-manque" style="font-size:14px;margin:4px 0;max-height:22vh;overflow:auto">${opts.reste?opts.reste():''}</div>
    <div class="scan-bas"><span class="scan-compte"></span><button type="button" class="bt noir scan-fin">${opts.continu?'Terminé':'Annuler'}</button></div></div>`;
  document.body.appendChild(v);
  const video=v.querySelector('video'),msg=v.querySelector('.scan-msg'),cpt=v.querySelector('.scan-compte');
  const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
  let stream=null,fini=false,dernier='',dernierT=0,n=0,timer=null;
  function fermer(){fini=true;clearTimeout(timer);if(stream)stream.getTracks().forEach(t=>t.stop());v.remove();if(opts.onClose)opts.onClose(n)}
  v.querySelector('.scan-fin').onclick=fermer;
  function message(t,ok){msg.textContent=t;msg.className='scan-msg'+(ok===true?' ok':ok===false?' err':'')}
  async function tic(){
    if(fini)return;
    if(video.readyState>=2&&video.videoWidth){
      let r=null;
      if(root.EPSLecteur){const t0=await root.EPSLecteur.lire(video);if(t0)r={data:t0}}else{const w=video.videoWidth,h=video.videoHeight,k=Math.min(1,720/Math.max(w,h));
      cv.width=Math.round(w*k);cv.height=Math.round(h*k);ctx.drawImage(video,0,0,cv.width,cv.height);
      const img=ctx.getImageData(0,0,cv.width,cv.height);r=root.jsQR(img.data,cv.width,cv.height,{inversionAttempts:'dontInvert'});}
      if(r&&r.data&&(r.data!==dernier||Date.now()-dernierT>4000)){
        dernier=r.data;dernierT=Date.now();
        try{
          window.QR_MULTI=false;/* 10/12/2026 (eps-cours.js) : outil prof, QR déjà lu et traité aujourd'hui → 2 bips graves, message bleu, groupe suivant */if(opts.continu&&window.EPSCours&&EPSCours.dejaVu(location.pathname,r.data)){EPSCours.doublon();message('= Déjà lu aujourd’hui : rien de nouveau. Groupe suivant !',null);msg.className='scan-msg dbl';timer=setTimeout(tic,160);return}
          const res=await onCode(r.data);if(opts.continu&&window.EPSCours)EPSCours.retenir(location.pathname,r.data);
          if(typeof res==='string'&&res.startsWith('…')){message(res,null);msg.className='scan-msg att';sonPartie();timer=setTimeout(tic,160);return}
          n++;cpt.textContent=n+' lu'+(n>1?'s':'');
          message((window.QR_MULTI?'✓ Tous les QR lus · ':'')+(res||'QR code lu.'),true);window.QR_MULTI?sonComplet():sonScan(true);
          if(opts.reste){const z=v.querySelector('.scan-manque');if(z)z.innerHTML=opts.reste()}
          if(!opts.continu){fermer();return}
        }catch(e){message(e.message||String(e),false);sonScan(false)}
      }
    }
    timer=setTimeout(tic,160);
  }
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){message(root.EPSLecteur?root.EPSLecteur.erreur({name:'Absente'}):'La caméra n’est pas disponible sur cet appareil.',false);return fermer}
  (root.EPSLecteur?root.EPSLecteur.camera():navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false})).then(s=>{
    if(fini){s.getTracks().forEach(t=>t.stop());return}
    stream=s;video.srcObject=s;video.play().catch(()=>{});tic();
  }).catch(e=>message(root.EPSLecteur?root.EPSLecteur.erreur(e):'Autorise l’accès à la caméra (réglages du navigateur), puis réessaie.',false));
  /* 11/12/2026 (eps-lecteur.js) : conseils après 6 s sans lecture, puis « Le QR ne passe pas ? » (QR du jour) après 10 s */
  if(root.EPSLecteur&&!opts.continu){const st=root.EPSLecteur.conseils(v.querySelector('.scan-fen'),{secours:root.EPSCode&&root.EPSCode.secoursPossible&&root.EPSCode.secoursPossible()?()=>{fermer();root.EPSCode.secoursDirect()}:null});const f0=opts.onClose;opts.onClose=n=>{st();if(f0)f0(n)}}
  return fermer;
}
// Objet → texte de QR compressé (même format que l'appli élève)
async function encoder(o){
  const raw=new TextEncoder().encode(JSON.stringify(o));
  const b=u=>{let s='';u.forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  try{if(typeof CompressionStream==='function'){const buf=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();return 'GYM1:'+b(new Uint8Array(buf))}}catch(e){}
  return 'GYM0:'+b(raw);
}
function svgQR(txt){
  const q=qrcode(0,'L');q.addData(txt,'Byte');q.make();
  const c=q.getModuleCount(),m=4;let p='';
  for(let y=0;y<c;y++)for(let x=0;x<c;x++)if(q.isDark(y,x))p+=`M${x+m} ${y+m}h1v1h-1z`;
  /* fond blanc forcé, même en mode sombre ou « assombrissement automatique » de la tablette (sinon la caméra ne lit pas) */
  return `<div class="qrblanc" style="background:#fff!important;padding:10px;border-radius:12px;color-scheme:only light;filter:none!important;forced-color-adjust:none"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c+2*m} ${c+2*m}" shape-rendering="crispEdges" role="img" aria-label="QR code" style="display:block;width:100%;height:auto;background:#fff!important"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg></div>`;
}
root.GQR={decoder,scanner,encoder,svgQR};
})(window);
