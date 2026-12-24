/* =====================================================================
   app.js — Gymnastique · appli élève (fiche CA3 + fiches de travail interactives)
   Lycée Georges Pompidou · une tablette pour un groupe de 2 à 8 élèves
   Données gardées sur la tablette uniquement (localStorage), carnet de
   chaque groupe chiffré avec son code secret.
   E = co-évaluation par un camarade · P = validation par le professeur
   ===================================================================== */
const AVT=(n,b,c)=>window.EPSAvatar?EPSAvatar(n,b,c):'',AVM=n=>window.EPSAvatar?EPSAvatar.mini(n):'';

'use strict';
const CLE='gym-eleves-v1',VERSION=1,MAX_GROUPE=8;
const NIVS=['A','B','C','D','E','F'];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dateFr=ms=>{const d=new Date(ms);return d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})};
/* noms Pronote « NOM Prénom » ou « Prénom NOM » : le prénom = les mots qui ne sont pas tout en majuscules */
const _mots=n=>String(n||'').trim().split(/\s+/).filter(Boolean),_maj=x=>x===x.toUpperCase()&&/[A-ZÀ-Ý]/.test(x);
const prenom=n=>{const w=_mots(n),p=w.filter(x=>!_maj(x));return p.length&&p.length<w.length?p.join(' '):w[0]||''};
// « Léa M. » : prénom + initiale du nom, pour distinguer deux élèves du même prénom dans un groupe de 8
const court=n=>{const w=_mots(n),p=w.filter(x=>!_maj(x)),f=w.filter(_maj);if(p.length&&f.length)return p.join(' ')+' '+f[0][0]+'.';return w.length>1?w[0]+' '+w[w.length-1][0].toUpperCase()+'.':w[0]||''};
const atelier=a=>GYM.ateliers.find(x=>x.n===+a);
const niveau=k=>{const a=atelier(k[0]);return a&&a.niv.find(x=>x.n===k[1])};
const fiche=id=>GYM.fiches[id];
/* Couleur de cadre de chaque atelier, reprise de l'accueil du PowerPoint (trampoline : pas sur l'accueil → orange des diapos trampoline) */
const COUL={1:'#92d050',2:'#ffff00',3:'#00b0f0',4:'#7030a0',5:'#ffc000',6:'#ff6600',flip:'#ffff00',barres:'#66ffcc',liaisons:'#c20e93'};
const TXT={4:'#fff',liaisons:'#fff'};
const st=k=>COUL[k]?`style="--at:${COUL[k]};--at-t:${TXT[k]||'#1c2128'}"`:'';

/* ---------- Stockage : un carnet chiffré par groupe ---------- */
/* ROOT = {v:1, groupes:{id:{classe,noms,sel,iv,data,vu}}, classes:{classe:{eleves,lien,pin,barres}}} */
function vide(){return {v:VERSION,classe:'',eleves:[],cur:0,tab:'fiche',val:{},envoi:null,cfg:null}}
function charger(){let o=null;try{o=JSON.parse(localStorage.getItem(CLE))}catch(e){}return Object.assign({v:1,groupes:{},classes:{}},o&&o.groupes?o:{})}
let ROOT=charger(),S=null,ACTIF=null,CLEF=null;
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
function ecrireRoot(){try{localStorage.setItem(CLE,JSON.stringify(ROOT))}catch(e){toast('Mémoire pleine : envoyez les fichiers puis supprimez les anciens groupes.')}}
const b64=u=>{let x='';new Uint8Array(u).forEach(c=>x+=String.fromCharCode(c));return btoa(x)};
const deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function deriver(code,sel){
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode('gym|'+code),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:sel,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
let tSauve=null;
function sauver(){clearTimeout(tSauve);tSauve=setTimeout(enregistrer,200)}
async function enregistrer(){
  clearTimeout(tSauve);
  if(DEMO)return; // démo : rien n'est enregistré
  if(!S||!ACTIF||!CLEF){ecrireRoot();return}
  const g=ROOT.groupes[ACTIF]||(ROOT.groupes[ACTIF]={});
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},CLEF,new TextEncoder().encode(JSON.stringify(S)));
  Object.assign(g,{classe:S.classe,lt:S.lt||'',noms:S.eleves.map(e=>prenom(e.nom)),iv:b64(iv),data:b64(ct),vu:Date.now(),aEnvoyer:aEnvoyer()});
  ecrireRoot();try{window.EPSCours&&EPSCours.enregistre()}catch(e){}
}
async function ouvrir(id,code){
  const g=ROOT.groupes[id];
  const E=g.essais||{n:0,t:0};
  if(E.t>Date.now())throw new Error('Trop d’essais. Réessayez dans '+Math.ceil((E.t-Date.now())/1000)+' s.');
  const k=await deriver(code,deb64(g.sel));
  let txt;try{txt=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:deb64(g.iv)},k,deb64(g.data)))}
  catch(e){E.n++;const att=Math.min(300,30*2**(E.n-5));if(E.n>=5)E.t=Date.now()+att*1000;g.essais=E;ecrireRoot();
    throw new Error(E.n>=5?'Code faux. Trop d’essais : attendez '+(att<60?att+' s':att/60+' min')+'.':'Code faux ('+(5-E.n)+' essai'+(5-E.n>1?'s':'')+' avant attente).')}
  delete g.essais;CLEF=k;S=Object.assign(vide(),JSON.parse(txt));ACTIF=id;
  if(S.classe&&ROOT.classes[S.classe])S.cfg=JSON.parse(JSON.stringify(ROOT.classes[S.classe]));
  S.tab=S.eleves.length?'fiche':'groupe';S.cur=0;NAV=[];
  /* 09/12/2026 : carnet ouvert → s'il n'a pas le QR du jour, on le demande tout de suite (comme en demi-fond) */
  setTimeout(()=>{if(window.EPSCode&&!DEMO&&S&&S.eleves.length&&EPSCode.etat()==='fermee')EPSCode.demander()},700);
  await enregistrer();
}
async function verrouiller(){await enregistrer();DEMO=false;S=null;ACTIF=null;CLEF=null;NAV=[]}
/* Numéro du groupe (1 à 8 ; les lettres sont réservées aux niveaux A à F) : signale ceux déjà pris dans la classe sur cette tablette */
function choixLettre(cur,classe){const pris=new Set(Object.entries(ROOT.groupes).filter(([id,g])=>id!==ACTIF&&g.lt&&(!classe||g.classe===classe)).map(([,g])=>g.lt));
  return `<div class="qui lettres">${'12345678'.split('').map(l=>`<button type="button" class="${l===cur?'ici':''}" data-act="lettre" data-v="${l}" title="${pris.has(l)?'déjà pris sur cette tablette':''}">${l}${pris.has(l)?'<small>pris</small>':''}</button>`).join('')}</div>`}
async function nouveauGroupe(classe,code,lt){
  const id=uid(),sel=crypto.getRandomValues(new Uint8Array(16));
  ROOT.groupes[id]={classe:classe||'',noms:[],sel:b64(sel)};
  CLEF=await deriver(code,sel);ACTIF=id;S=vide();
  if(classe&&!ROOT.classes[classe]){ROOT.classes[classe]={classe,eleves:[],lien:'',pk:'',barres:false,liaisons:false,tc:false};ecrireRoot()} /* 09/12/2026 : classe écrite à la main */
  if(classe&&ROOT.classes[classe]){S.classe=classe;S.cfg=JSON.parse(JSON.stringify(ROOT.classes[classe]))}
  S.lt=lt||'';if(lt)S.grp=+lt;S.tab='groupe';NAV=[];await enregistrer();
  try{localStorage.setItem('gym-bienvenue','1')}catch(e){}
  /* enchaîne directement sur le choix des noms */
  if(S.cfg&&S.cfg.eleves&&S.cfg.eleves.length)setTimeout(()=>{rendre();const x=document.createElement('button');x.type='button';x.dataset.act='choisirnoms';x.hidden=true;document.body.appendChild(x);x.click();x.remove()},300);
}
// Verrouillage automatique : 20 min sans toucher l'écran.
let tInactif=null;
// Verrou adapté : un seul carnet sur l'appareil (téléphone d'élève) → 2 h (durée du cours) ; plusieurs carnets (tablette partagée) → 20 min.
const seulCarnet=()=>Object.keys(ROOT.groupes).length<=1,minVerrou=()=>seulCarnet()?120:20,txtVerrou=()=>'Carnet verrouillé ('+(seulCarnet()?'2 h':'20 min')+' sans activité).';
function reveil(){clearTimeout(tInactif);if(S)tInactif=setTimeout(async()=>{if(S){await verrouiller();fermer();rendre();toast(txtVerrou())}},minVerrou()*60*1000)}
['click','input','touchstart'].forEach(e=>document.addEventListener(e,reveil,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S)enregistrer()});

/* ---------- Code secret du groupe ---------- */
let CODE_CB=null;
function demanderCode(titre,texte,cb,creer){
  CODE_CB={cb,creer,premier:null};
  fen(`<h3>${esc(titre)}</h3><p class="small muted">${esc(texte)}</p>
    <input id="code" class="code" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="Code à 4 chiffres">
    <p id="code-msg" class="small" style="min-height:1.4em;font-weight:700;color:var(--alerte)"></p>
    <div class="rangee" style="justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt noir" type="button" data-act="codeok">Valider</button></div>
    ${creer?'<p class="small" style="margin-top:10px">✎ <b>Notez ce code</b> au dos de votre carnet ou dans votre agenda : sans lui, le carnet ne s’ouvre plus.</p>':'<p class="small" style="margin-top:12px"><button class="lien" type="button" data-act="codeoubli" style="min-height:44px;font-weight:700">🔑 Code oublié ?</button></p>'}`);
  setTimeout(()=>{const i=$('#code');if(i)i.focus()},50);
}
async function validerCode(){
  const i=$('#code'),m=$('#code-msg'),c=(i.value||'').trim(),st=CODE_CB;
  if(!/^\d{4}$/.test(c)){m.textContent='4 chiffres.';return}
  if(st.creer&&!st.premier){st.premier=c;i.value='';m.textContent='Retapez le même code pour confirmer.';i.focus();return}
  if(st.creer&&st.premier!==c){st.premier=null;i.value='';m.textContent='Les deux codes sont différents : recommencez.';return}
  m.textContent='Ouverture…';
  try{await st.cb(c);CODE_CB=null;fermer();rendre();window.scrollTo(0,0)}catch(e){i.value='';m.textContent=e.message||'Erreur';i.focus()}
}

/* ---------- Code du professeur (validation P) ---------- */
// Le code n'est jamais écrit sur la tablette : seule son empreinte arrive par le QR du jour.
async function empreinte(code){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gym-prof|'+code));return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,24)}
const pinProf=()=>(S&&S.cfg&&S.cfg.pin)||''; /* 09/12/2026 : un code choisi sur la tablette (v2.0 à v2.2) n'est plus accepté */
let PROF_CB=null,PROF_ESSAIS={n:0,t:0};
function demanderProf(titre,cb){
  /* 09/12/2026 : le code du prof arrive avec le QR du jour (réglé dans l'outil prof) ; plus de code choisi sur la tablette */
  if(!pinProf()&&!(window.EPSCode&&EPSCode.codeProf&&EPSCode.codeProf.existe())){fen(`<h3>🔐 Code du professeur</h3><p>Le code du professeur n’est pas encore sur cette tablette. Il arrive avec le <b>QR du jour</b> : scannez-le une fois, puis recommencez.</p><div class="rangee"><button class="bt noir" type="button" data-act="fermer">Compris</button></div>`);return}
  PROF_CB=cb;
  fen(`<h3>🔐 ${esc(titre)}</h3><p class="small muted">Réservé au professeur.</p>
    <input id="pin" class="code" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-label="Code du professeur">
    <p id="pin-msg" class="small" style="min-height:1.4em;font-weight:700;color:var(--alerte)"></p>
    <div class="rangee" style="justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt prof" type="button" data-act="pinok">Valider</button></div>`);
  setTimeout(()=>{const i=$('#pin');if(i)i.focus()},50);
}
async function reglerPin(){const a=($('#pin').value||'').trim(),b=($('#pin2').value||'').trim(),m=$('#pin-msg');
  if(!/^\d{4,8}$/.test(a)){m.textContent='4 à 8 chiffres.';return}if(a!==b){m.textContent='Les deux codes sont différents.';$('#pin2').value='';return}
  ROOT.pinProf=await empreinte(a);ecrireRoot();const cb=PROF_CB;PROF_CB=null;fermer();toast('Code du professeur enregistré sur cette tablette.');if(cb)cb()}
async function validerPin(){
  const i=$('#pin'),m=$('#pin-msg');
  if(PROF_ESSAIS.t>Date.now()){m.textContent='Attendez '+Math.ceil((PROF_ESSAIS.t-Date.now())/1000)+' s.';return}
  const cv=(i.value||'').trim(),bon=(pinProf()&&await empreinte(cv)===pinProf())||(window.EPSCode&&EPSCode.codeProf&&await EPSCode.codeProf.verifier(cv));
  if(!bon){PROF_ESSAIS.n++;if(PROF_ESSAIS.n>=3)PROF_ESSAIS.t=Date.now()+60000;i.value='';m.textContent='Code faux.';return}
  PROF_ESSAIS={n:0,t:0};const cb=PROF_CB;PROF_CB=null;fermer();cb();
}

/* ---------- Validations ---------- */
// S.val[idEleve]['1C'] = {e:{t,par}, p:{t}, deb:{t}}  (deb = niveau débloqué par le prof)
const elv=()=>S.eleves[S.cur]||S.eleves[0];
const V=(id,k)=>((S.val[id]||{})[k])||null;
const etat=(id,k)=>{const v=V(id,k);return v&&v.p?'p':v&&v.e?'e':''};
function ouvert(id,k){
  const i=NIVS.indexOf(k[1]);if(i<=0)return true;
  const prec=k[0]+NIVS[i-1],v=V(id,prec),me=V(id,k);
  return !!((v&&(v.e||v.p))||(me&&(me.deb||me.e||me.p)));
}
function maj(id,k,f){S.val[id]=S.val[id]||{};const v=S.val[id][k]=S.val[id][k]||{};f(v);if(!v.e&&!v.p&&!v.deb)delete S.val[id][k];S.mod=Date.now();sauver()}
function meilleur(id,a,quoi){let best='';NIVS.forEach(n=>{const s=etat(id,a+n);if(quoi==='p'?s==='p':s)best=n});return best}
function aEnvoyer(){return S&&S.mod&&(!S.envoi||S.mod>S.envoi)}
const barresVisibles=()=>S?!!(S.cfg&&S.cfg.barres):Object.values(ROOT.classes).some(c=>c.barres);

/* ---------- Rendu ---------- */
let NAV=[]; // pile de pages « Apprendre » : {v:'atelier',a} | {v:'niveau',k} | {v:'fiche',id} | {v:'bonus',id} | {v:'info',x}
function rendre(){
  const app=$('#app');
  $('#sous').textContent=S?((S.lt||S.grp)?'Groupe '+(S.lt||S.grp)+' · ':'')+(S.classe||'')+(S.eleves.length?'':' · nouveau groupe'):'Lycée Georges Pompidou';
  $('#haut').innerHTML=S?((S.lt||S.grp)?`<span class="gnum" style="--g:${GCOUL[(+(S.lt||S.grp)-1)%8]}" title="Groupe ${esc(S.lt||S.grp)}">${esc(S.lt||S.grp)}</span>`:'')+`<button class="bt mini" type="button" data-act="verrou" aria-label="Verrouiller le carnet" title="Fermer le carnet">🔒</button>`:'';
  let h='';
  if(NAV.length)h=vPile();
  else if(!S)h=VUE==='apprendre'?vApprendre():vAccueil();
  else h={fiche:vFiche,apprendre:vApprendre,envoi:vEnvoi,groupe:vGroupe}[S.tab]();
  app.innerHTML=bandeauDemo()+h;
  const T=S?[['fiche','📋','Ma fiche'],['apprendre','🎬','Apprendre'],['groupe','👥','Groupe'],['envoi','📤','Envoyer']]:[['accueil','🏠','Accueil'],['apprendre','🎬','Apprendre']];
  const cur=S?S.tab:VUE;
  $('#onglets').innerHTML=T.map(([k,i,l])=>`<button type="button" class="${cur===k&&!NAV.length?'ici':''}" data-act="onglet" data-v="${k}"><i>${i}</i>${l}${k==='envoi'&&aEnvoyer()?' •':''}</button>`).join('');
  brancherVideos();
}
let VUE='accueil';

/* Vidéos : bandeau tant qu'elles ne sont pas toutes sur le téléphone ; écran de bienvenue au premier lancement */
const installee=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const bienvenueVue=()=>{try{return localStorage.getItem('gym-bienvenue')==='1'}catch(e){return true}};
const bandeauHL=()=>`<div id="bandhl" class="bandhl">${bandeauHLtxt()}</div>`;
function bandeauHLtxt(){const tous=[...new Set(Object.values(GYM.fiches).flatMap(f=>f.vid.map(v=>v[0])))],n=tous.filter(f=>HL.has(f)),reste=tous.filter(f=>!HL.has(f));
  if(!reste.length)return `<p class="hlok">✓ ${tous.length} vidéos sur le téléphone : elles marchent sans réseau.</p>`;
  return `<div class="hlko"><b>⚠ ${n.length} / ${tous.length} vidéos sur ce téléphone.</b> Sans elles, certaines vidéos ne se chargeront pas au gymnase.<div class="rangee" style="margin-top:8px"><button class="bt act" type="button" data-act="charger" data-v="tout">⬇ Télécharger ${n.length?'le reste':'les vidéos'} (${mo(poids(reste))})</button></div><p class="small" style="margin:6px 0 0">Avec le Wi-Fi, pas les données mobiles.</p><div class="progres" id="prog2" hidden><i></i></div></div>`}
function vBienvenue(){const inst=installee();
  return `<h2>Bienvenue dans l’appli Gym</h2><p class="muted">Deux choses à faire une seule fois, avec le Wi-Fi.</p>
  <section class="carte etape ${inst?'faite':''}"><h3>① Installer l’appli ${inst?'✓':''}</h3>${inst?'<p class="small">C’est fait : l’appli est ouverte depuis son icône.</p>':'<p class="small"><b>iPhone, iPad</b> : dans Safari, bouton Partager → « Sur l’écran d’accueil ». <b>Android</b> : menu ⋮ de Chrome → « Installer l’appli ». Puis ouvrez l’appli avec sa nouvelle icône.</p>'}</section>
  <section class="carte etape"><h3>② Télécharger les vidéos</h3><p class="small">Sans ce téléchargement, <b>certaines vidéos ne se chargeront pas au gymnase</b>. Restez sur cet écran jusqu’à la fin.</p>
   ${inst?'':'<p class="small alerte">Faites-le <b>après</b> l’installation, dans l’appli ouverte depuis son icône : ce qui est téléchargé dans Safari n’est pas gardé par l’icône.</p>'}
   <div id="bandhl">${bandeauHLtxt()}</div></section>
  ${(C=>`<section class="carte etape ${C.length?'faite':''}"><h3>③ Liste de la classe (facultatif) ${C.length?'✓':''}</h3>${C.length?`<p class="small">Classe reçue : <b>${C.map(esc).join(', ')}</b>.</p>`:'<p class="small">Pas obligatoire : sans QR, vous écrivez votre classe et vos noms en créant le groupe.</p>'}<div class="rangee"><button class="bt" type="button" data-act="scanclasse">📷 Scanner le QR du professeur</button></div></section>`)(Object.keys(ROOT.classes))}
  <section class="carte etape"><h3>④ Créer notre groupe</h3><p class="small">Classe, numéro du groupe, code secret à 4 chiffres, puis vos noms.</p><div class="rangee"><button class="bt act" type="button" data-act="nouveau">＋ Créer notre groupe</button></div></section>
  <div class="rangee" style="margin-top:14px"><button class="bt" type="button" data-act="bienvenueok">Passer : nous avons déjà un groupe</button></div>
  ${carteDemo()}`}
/* Plusieurs groupes sur le même appareil : une couleur différente par groupe (toujours la même pour un groupe donné) */
const COUL_G=["#0f766e", "#1d4ed8", "#c2410c"];
function coulG(id){const i=Object.keys(ROOT.groupes).sort().indexOf(id);return COUL_G[(i<0?0:i)%COUL_G.length]}
function vAccueil(){
  const G=Object.entries(ROOT.groupes).sort((a,b)=>(b[1].vu||0)-(a[1].vu||0));
  if(!bienvenueVue())return vBienvenue();
  /* v1.27 : accueil allégé — le groupe en premier, en grand et en couleur ; « Nouveau groupe » replié ; démo en petit
     (les ateliers restent dans l'onglet « Apprendre » en bas ; message des vidéos seulement s'il en manque) */
  const tous=[...new Set(Object.values(GYM.fiches).flatMap(f=>f.vid.map(v=>v[0])))],manque=tous.some(f=>!HL.has(f));
  const nouveau=`<div class="rangee"><button class="bt act" type="button" data-act="nouveau">＋ Créer notre groupe</button><button class="bt" type="button" data-act="scanclasse">📷 Liste de la classe (facultatif)</button></div>`;
  return `<h2>${G.length?'Ton groupe':'Bonjour !'}</h2>${manque?bandeauHL():''}
  ${G.length?G.map(([id,g])=>`<button class="acc-g" type="button" style="background:${coulG(id)}" data-act="ouvrir" data-v="${id}"><span class="acc-cad" aria-hidden="true">🔒</span><span class="acc-noms">${g.lt?'Groupe '+esc(g.lt)+' · ':''}${esc(g.noms&&g.noms.length?g.noms.join(', '):'Groupe sans élève')}</span><span class="acc-cl">${esc(g.classe||'classe ?')}</span>${g.aEnvoyer?'<span class="acc-ne">⚠ à envoyer</span>':''}</button>`).join('')
    +`<details class="carte acc-nouveau"><summary>＋ Nouveau groupe</summary>${nouveau}</details>`
  :`<section class="carte"><h3>＋ Nouveau groupe</h3>${nouveau}</section>`}
  <div class="acc-outils"><button type="button" class="bt mini" data-act="demo">👀 Démo (code prof 0000)</button></div>
  <details class="carte"><summary class="small" style="min-height:44px;font-weight:700">Réglages : vidéos hors ligne</summary>
    <h3 style="margin-top:6px">🎬 Vidéos hors ligne</h3>
    <p class="small muted">Sans Wi-Fi au gymnase, gardez sur le téléphone les vidéos des ateliers que vous travaillez. À faire avec le Wi-Fi (évitez les données mobiles). Sur le téléphone : <b id="nb-hl">…</b></p>
    <div id="hl-liste">${blocHL()}</div>
    <div class="progres" id="prog" hidden><i></i></div>
    <div class="rangee" style="margin-top:10px"><button class="bt" type="button" data-act="charger" data-v="tout">⬇ Tout garder (${mo(poids(groupesHL().flatMap(g=>g.v)))})</button><button class="bt mini danger" type="button" data-act="viderhl">Effacer les vidéos du téléphone</button></div>
    <p class="small muted" style="margin-top:14px">Supprimer un groupe : ouvrez-le, puis Groupe → Supprimer.</p>
  </details>`;
}
function vGroupe(){
  const C=S.cfg;
  return `<h2>Notre groupe${S.lt?' · '+esc(S.lt):''}</h2>
  <section class="carte"><p class="small muted">${S.classe?'Classe <b>'+esc(S.classe)+'</b>':'Classe non choisie'}${C&&C.eleves&&C.eleves.length?' · liste du professeur reçue':''}</p>
  ${S.eleves.length?S.eleves.map(e=>`<div style="border-top:1px solid var(--trait);padding:10px 0"><b>${esc(e.nom)}</b></div>`).join('')+`<details class="modg"><summary>Modifier le groupe</summary>${S.eleves.map((e,i)=>`<div class="rangee" style="justify-content:space-between;padding:6px 0"><span>${esc(e.nom)}</span><button class="bt mini danger" type="button" data-act="retirer" data-v="${i}">Retirer</button></div>`).join('')}</details>`:'<p>Ajoutez les élèves du groupe (2 à 8) en les choisissant dans la liste de la classe. Un nom manque ? Écrivez son prénom et son nom.</p>'}
  ${S.eleves.length<MAX_GROUPE?`<div class="rangee" style="margin-top:10px">${C&&C.eleves&&C.eleves.length?'<button class="bt act" type="button" data-act="choisirnoms">＋ Choisir dans la liste de la classe</button>':''}<button class="bt" type="button" data-act="ajoutnom">＋ Écrire prénom et nom</button></div>`:''}
  </section>
  <section class="carte"><h3>Numéro du groupe ${S.lt?'· '+esc(S.lt):''}</h3><p class="small muted">Celui que le professeur vous donne pour la rotation des ateliers.</p>${choixLettre(S.lt||'',S.classe).replace('class="qui lettres"','class="qui lettres" data-groupe="1"')}</section>
  <section class="carte"><h3>Classe</h3><p class="small muted">Facultatif : le QR du professeur apporte la liste de la classe et ses validations P.</p><button class="bt" type="button" data-act="scanclasse">📷 Scanner le QR du professeur</button></section>
  <section class="carte"><h3>Fin d’année ou erreur</h3><button class="bt danger" type="button" data-act="suppgroupe">🔐 Supprimer ce groupe de la tablette</button></section>`;
}
function puces(id,a){return `<div class="etat-at">${NIVS.map(n=>{const s=etat(id,a+n);return `<i class="${s}">${n}</i>`}).join('')}</div>`}
/* Groupe sans classe : bandeau pour le rattacher (sinon il arrive isolé chez le prof et le QR du jour ne s'applique pas) */
function sansClasse(){if(!S||S.classe||DEMO)return '';const C=Object.keys(ROOT.classes).sort();
  return `<div class="alerte">⚠ Votre groupe n’est rangé dans aucune classe : chez le professeur, il arriverait à part.${C.length?`<div class="rangee" style="margin-top:8px"><select id="rat-cl">${C.map(c=>`<option>${esc(c)}</option>`).join('')}</select><button class="bt act" type="button" data-act="rattacher">Ranger dans cette classe</button></div>`:`<div class="rangee" style="margin-top:8px"><button class="bt act" type="button" data-act="scanclasse">📷 Scanner le QR du jour</button></div>`}</div>`}
/* Célébration : seulement pour une validation P (par le professeur) */
function tampon(k,nom){const L=k[k.length-1],c=(typeof NIVC!=='undefined'&&NIVC[L])||'#ffc000',d=document.createElement('div');d.className='tampon-voile';
  const cf=Array.from({length:60},()=>`<i style="left:${Math.random()*100}%;background:${['#ff0000','#ff6600','#ffc000','#ffff00','#92d050','#00b050','#2563eb','#c20e93'][Math.floor(Math.random()*8)]};animation-delay:${Math.random()*.4}s;transform:rotate(${Math.random()*90}deg)"></i>`).join('');
  d.innerHTML=`<div class="confettis">${cf}</div><div class="tampg" style="background:${c}"><b>NIVEAU</b><span>${L}</span><b>VALIDÉ !</b><small>${esc(court(nom))} · validé par le professeur</small></div>`;
  d.onclick=()=>d.remove();document.body.appendChild(d);setTimeout(()=>d.remove(),2200);
  try{const A=new (window.AudioContext||window.webkitAudioContext)(),t=A.currentTime;[523,659,784,1047].forEach((f,i)=>{const o=A.createOscillator(),g=A.createGain();o.type='triangle';o.frequency.value=f;o.connect(g);g.connect(A.destination);g.gain.setValueAtTime(.0001,t+i*.11);g.gain.exponentialRampToValueAtTime(.6,t+i*.11+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.11+.3);o.start(t+i*.11);o.stop(t+i*.11+.32)})}catch(e){}}
const GCOUL=['#dc2626','#ea580c','#2563eb','#16a34a','#7c3aed','#db2777','#0891b2','#854d0e'];
const NIVC={A:'#ff0000',B:'#ff6600',C:'#ffc000',D:'#ffff00',E:'#92d050',F:'#00b050'};
const liaisonsVisibles=()=>S?!!(S.cfg&&S.cfg.liaisons):Object.values(ROOT.classes).some(c=>c.liaisons);
/* jauge A→F : plein = validé P, rayé = validé E (à confirmer), gris = à faire */
function jauge(id,a){return `<span class="jauge">${a.niv.map(n=>{const s=etat(id,a.n+n.n);return `<i class="${s==='p'?'p':s==='e'?'e':''}" style="--n:${NIVC[n.n]}">${n.n}</i>`}).join('')}</span>`}
/* niveau à travailler dans un atelier : le premier pas encore validé par le professeur (un E reste à reprendre) */
function aTravailler(id,a){return a.niv.find(n=>etat(id,a.n+n.n)!=='p'&&(ouvert(id,a.n+n.n)||etat(id,a.n+n.n)==='e'))||null}
/* v : QR du jour — bandeau tant qu'il n'est pas scanné aujourd'hui (même QR à chaque cours) */
function bandeauJour(){if(!S||!S.classe||DEMO||!window.EPSCode)return '';let t=null;try{t=EPSCode.trace()}catch(e){}
  if(t)return `<p class="small" style="margin:0 0 8px;color:var(--ok,#15803d);font-weight:700">✓ QR du jour scanné${t.h?' à '+new Date(t.h).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):''}</p>`;
  return `<div class="alerte" style="background:#fffaeb;border:2px solid #f59e0b;color:#7a2e0e"><b>📷 Scannez le QR du jour</b> (affiché par le professeur), comme à chaque cours : il ouvre la séance et met à jour vos validations.<div class="rangee" style="margin-top:8px"><button class="bt act" type="button" data-act="scanclasse">📷 Scanner le QR du jour</button></div></div>`}
function vFiche(){
  if(!S.eleves.length)return sansClasse()+`<h2>Ma fiche</h2><p class="carte">Ajoutez d’abord les élèves du groupe (onglet Groupe).</p>`;
  const E=elv(),pre=esc(prenom(E.nom));
  const B=GYM.bonus.filter(b=>(b.id==='barres'&&barresVisibles())||(b.id==='liaisons'&&liaisonsVisibles()));
  return sansClasse()+`<p class="leg">Fiche de :</p><div class="qui quif">${S.eleves.map((e,i)=>`<button type="button" class="${i===S.cur?'ici':''}" data-act="qui" data-v="${i}">${esc(court(e.nom))}</button>`).join('')}</div>
<h2>Fiche de ${esc(court(E.nom))}</h2>
  <p class="leg">Niveaux de <b>${pre}</b> · plein = validé par le prof (P) · rayé = validé par un camarade (E)</p>
  <div class="ats">${GYM.ateliers.map(a=>`<button class="atb" type="button" data-act="atel" data-v="${a.n}" style="--c:${COUL[a.n]}"><span class="atn">${esc(a.nom)}</span>${jauge(E.id,a)}</button>`).join('')}
</div>
  <details class="plusat"><summary>➕ Plus : mon enchaînement${B.length?', '+B.map(b=>esc(b.nom.toLowerCase())).join(', '):''}</summary><div class="ats"><!--ench-->
  ${B.map(b=>`<button class="atb opt" type="button" data-act="bonus" data-v="${b.id}" style="--c:${COUL[b.id]}"><span class="atn">${esc(b.nom)}</span></button>`).join('')}</div></details>
  <button class="secu" type="button" data-act="info" data-v="securite">⚠️ Consignes de sécurité</button>`;
}
/* atelier : le « thermomètre » A rouge → F vert du PowerPoint */
function vThermo(an){const a=atelier(an),E=elv(),cible=aTravailler(E.id,a);
  return `<div class="ban" style="--c:${COUL[a.n]}">${esc(a.nom)}</div><p class="leg" style="text-align:center">${esc(court(E.nom))} · touche un niveau</p>
  <div class="thermo">${a.niv.map(n=>{const k=a.n+n.n,st=etat(E.id,k),o=ouvert(E.id,k);
    const ci=cible&&cible.n===n.n;
    return `<button class="tniv ${o?'':'verrou'} ${ci?'cible':''}" type="button" data-act="niveau" data-v="${k}" style="--n:${NIVC[n.n]}"><span class="TL">${n.n}</span>
     <span class="tt">${ci?'<span class="vise">🎯 À travailler</span>':''}<b>${esc(n.nom)}${n.prof?' ⚠️':''}</b>${st==='p'?'<span class="etq">✅ P · validé</span>':st==='e'?'<span class="etq">✔ E · à confirmer</span>':o?'<small>'+n.crit.map(esc).join(' · ')+'</small>':''}</span>
     ${o?(n.picto?`<img src="${n.picto}" alt="">`:'<span></span>'):'<span class="cad">🔒</span>'}</button>`}).join('')}</div>`}
function vApprendre(){
  const a=GYM.ateliers;
  return `<h2>Apprendre</h2>${bandeauHL()}
  <div class="ateliers">
    <button class="tuile info" type="button" data-act="info" data-v="securite"><span class="num">Avant tout</span><b>🛡️ Sécurité, parade et aide</b></button>
    <button class="tuile info" type="button" data-act="info" data-v="validation"><span class="num">Règle du jeu</span><b>✅ Valider un niveau</b></button>
  </div>
  <h4>Les 6 ateliers</h4>
  <div class="ateliers">${a.map(x=>`<button class="tuile at" ${st(x.n)} type="button" data-act="atelier" data-v="${x.n}"><span class="num">Atelier ${x.n}</span><b>${esc(x.nom)}</b>${S&&S.eleves.length?puces(elv().id,x.n):''}</button>`).join('')}</div>
  <h4>Pour aller plus loin</h4>
  <div class="ateliers">${GYM.bonus.filter(b=>(b.id!=='barres'||barresVisibles())&&(b.id!=='liaisons'||liaisonsVisibles())).map(b=>`<button class="tuile bonus at" ${st(b.id)} type="button" data-act="bonus" data-v="${b.id}"><b>${esc(b.nom)}</b><span class="small muted">${esc(b.info)}</span></button>`).join('')}</div>`;
}
function vPile(){
  const p=NAV[NAV.length-1];
  const ret=`<button class="retour" type="button" data-act="retour">‹ Retour</button>`;
  if(p.v==='atel')return `<div class="cadre-at">${ret}${vThermo(p.a)}</div>`;
  if(p.v==='atelier'){const f=fleches(p);return `<div ${st(p.a)} class="cadre-at">${ret}${f}${vAtelier(p.a)}</div>`}
  if(p.v==='niveau'){const f=fleches(p);return `<div ${st(p.k[0])} class="cadre-at">${ret}${f}${vNiveau(p.k)}${f}</div>`}
  if(p.v==='fiche'){const f=fleches(p);return `<div ${st(p.at)} class="cadre-at">${ret}${f}<div class="carte">${p.lst&&p.lst.length>1?`<p class="small muted" style="margin:0 0 6px">${p.lst.indexOf(p.id)+1} sur ${p.lst.length}</p>`:''}${blocFiche(p.id,true)}</div>${f}</div>`}
  if(p.v==='bonus')return ret+vBonus(p.id);
  if(p.v==='info')return ret+vInfo(p.x);
  return ret;
}
/* Flèches ‹ › comme dans le PowerPoint : niveau précédent / suivant dans l'atelier, aide précédente / suivante */
function voisins(p){
  if(p.v==='atelier'){const a=+p.a;return [a>1?{v:'niveau',k:(a-1)+'F',lab:'Atelier '+(a-1)+' · niveau F'}:null,{v:'niveau',k:a+'A',lab:'Niveau A'}]}
  if(p.v==='niveau'){const a=+p.k[0],i=NIVS.indexOf(p.k[1]);
    const prec=i>0?{v:'niveau',k:a+NIVS[i-1],lab:'Niveau '+NIVS[i-1]}:{v:'atelier',a,lab:'Atelier '+a};
    const suiv=i<5?{v:'niveau',k:a+NIVS[i+1],lab:'Niveau '+NIVS[i+1]}:(a<6?{v:'atelier',a:a+1,lab:'Atelier '+(a+1)}:null);
    return [prec,suiv]}
  if(p.v==='fiche'&&p.lst&&p.lst.length>1){const i=p.lst.indexOf(p.id),m=x=>({v:'fiche',id:p.lst[x],lst:p.lst,at:p.at,lab:p.at==='liaisons'?fiche(p.lst[x]).t:'Aide '+(x+1)});
    return [i>0?m(i-1):null,i<p.lst.length-1?m(i+1):null]}
  return [null,null];
}
function fleches(p){const [a,b]=voisins(p);if(!a&&!b)return '';
  return `<div class="fleches">${a?`<button type="button" class="fl" data-act="fleche" data-v="-1" aria-label="Précédent">‹ <span>${esc(a.lab)}</span></button>`:'<span></span>'}${b?`<button type="button" class="fl" data-act="fleche" data-v="1" aria-label="Suivant"><span>${esc(b.lab)}</span> ›</button>`:'<span></span>'}</div>`}
function flecher(d){if(!NAV.length)return;const [a,b]=voisins(NAV[NAV.length-1]),c=d<0?a:b;if(!c)return;delete c.lab;NAV[NAV.length-1]=c;OBS=null;rendre();window.scrollTo(0,0)}
function vAtelier(n){
  const a=atelier(n),id=S&&S.eleves.length?elv().id:null;
  return `<h2><span class="muted">Atelier ${a.n} ·</span> ${esc(a.nom)}</h2>
  ${n===6?`<div class="carte">${blocTrampo()}</div>`:''}
  <div class="atelier" ${st(a.n)}>${a.niv.map(x=>{const k=a.n+x.n,s=id?etat(id,k):'';return `<button class="niv" type="button" data-act="niveau" data-v="${k}"><span class="L L${x.n}">${x.n}</span><span><span class="nom">${esc(x.nom)}${x.prof?' ⚠️':''}</span><div class="crit">${x.crit.map(esc).join(' · ')}</div>${x.picto?`<img class="picto" src="${x.picto}" alt="" loading="lazy">`:''}</span><span class="ep">${id?`<span class="${s?'e v':''}">E</span><span class="${s==='p'?'p':''}">P</span>`:'›'}</span></button>`}).join('')}</div>`;
}
function video(v,id){
  const [src,leg]=v,base=src.replace('.mp4','');
  return `<div class="video"><video controls playsinline preload="none" poster="media/${base}.jpg" src="media/${src}" data-vid="${base}"></video>${leg?`<div class="leg">${esc(leg)}</div>`:''}</div>
  <div class="ralenti" data-pour="${base}"><button type="button" class="ici" data-act="vitesse" data-v="1">Normal</button><button type="button" data-act="vitesse" data-v="0.5">Ralenti ×½</button><button type="button" data-act="vitesse" data-v="0.25">×¼</button><button type="button" data-act="boucle">🔁 En boucle</button><button type="button" data-act="recul">⏮ −1 s</button></div>`;
}
/* Installation de l'atelier en premier ; repliée une fois « installé » (mémorisé pour la journée sur l'appareil) */
const INST_K='gym-installe';
function instLu(){try{const o=JSON.parse(localStorage.getItem(INST_K)||'{}');return o.j===new Date().toDateString()?o:{j:new Date().toDateString(),ids:[]}}catch(e){return {ids:[]}}}
function instFait(id){return instLu().ids.includes(String(id))}
function instMarquer(id,oui){const o=instLu();o.ids=o.ids.filter(x=>x!==String(id));if(oui)o.ids.push(String(id));try{localStorage.setItem(INST_K,JSON.stringify(o))}catch(e){}}
function blocInstall(id,f){if(!f.mat.length&&!f.img.length)return '';const ok=instFait(id);
  const corps=`${f.mat.length?`<div class="mat">${f.mat.map(c=>`<span>${esc(c)}</span>`).join('')}</div>`:''}${f.img.length?`<div class="imgs">${f.img.map(i=>`<img src="img/${i}" alt="Installation" loading="lazy" data-zoom>`).join('')}</div>`:''}`;
  return ok?`<details class="install fait"><summary>🧰 Atelier installé ✓ <span class="small">· revoir l’installation</span></summary>${corps}<button class="bt mini" type="button" data-act="install" data-v="${id}" data-x="0">Ce n’est plus installé</button></details>`
   :`<section class="install"><h4>🧰 Matériel nécessaire</h4>${corps}<div class="rangee" style="margin-top:8px"><button class="bt act" type="button" data-act="install" data-v="${id}" data-x="1">✓ Atelier installé</button></div></section>`}
function blocFiche(id,titre,sansInst){
  const f=fiche(id);if(!f)return '';
  return `${titre?`<h3>${esc(f.t)}</h3>`:''}
  ${sansInst?'':blocInstall(id,f)}
  ${f.vid.map(v=>video(v,id)).join('')}
  ${f.cons.length?`<h4 class="h-cons">Consignes</h4><ol class="cons">${f.cons.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>`:''}
  ${boutonsQ(id)}`;
}
/* Le « ? » du PowerPoint : sur chaque exercice, un lien vers l'exercice de remédiation plus facile */
function boutonsQ(id){
  const q=(fiche(id).q||[]).filter(t=>fiche(t));if(!q.length)return '';
  return `<div class="qbox"><span class="qrond" aria-hidden="true">?</span><div><b>${fiche(id).rem?'Encore trop difficile ?':'Je n’y arrive pas ?'}</b><div class="rangee" style="margin-top:6px">${q.map(t=>`<button type="button" class="bt mini" data-act="fiche" data-v="${t}" data-q="1">Essaie : ${esc(fiche(t).t)} ›</button>`).join('')}</div></div></div>`;
}
// Liste d'aides à laquelle appartient une fiche (pour les flèches ‹ ›)
function listeDe(id){
  id=+id;for(const a of GYM.ateliers)for(const n of a.niv)if(n.r.includes(id))return {lst:n.r.map(String),at:String(a.n)};
  for(const b of GYM.bonus)if(b.f.includes(id))return {lst:b.f.filter(i=>b.id==='liaisons'||fiche(i).rem||i===id).map(String),at:b.id};
  return {lst:null,at:null};
}
function blocTrampo(){const t=GYM.trampo;return `<h3>Trampoline : les bases</h3><h4>Consignes</h4><ol class="cons">${t.cons.map(c=>`<li>${esc(c)}</li>`).join('')}</ol><h4>Matériel</h4><div class="mat">${t.mat.map(c=>`<span>${esc(c)}</span>`).join('')}</div><div class="imgs">${t.img.map(i=>`<img src="img/${i}" alt="" loading="lazy">`).join('')}</div>`}
function carteRem(id,i){const f=fiche(id),v=f.vid[0];return `<button class="rem" type="button" data-act="fiche" data-v="${id}">${v?`<img src="media/${v[0].replace('.mp4','.jpg')}" alt="" loading="lazy">`:'<span style="width:96px;text-align:center;font-size:28px">📄</span>'}<span><b>${typeof i==='number'?'Aide '+(i+1)+' · ':''}${esc(f.t)}</b>${f.cons[0]?`<br><span class="small muted">${esc(f.cons[0])}</span>`:''}</span></button>`}
function vNiveau(k){
  const a=atelier(k[0]),n=niveau(k);
  let h=`<div class="ttl" style="--c:${COUL[a.n]}">${esc(a.nom)}<small><span class="L L${n.n}">${n.n}</span> ${esc(n.nom)}</small></div>`;
  if(n.prof)h+=`<div class="alerte">⚠️ Seulement en présence du professeur, avec la parade en place.</div>`;
  {const vus=new Set();n.f.forEach(id=>{const f=fiche(id);if(!f)return;const sig=f.mat.join('|')+'#'+f.img.join('|');if(vus.has(sig))return;vus.add(sig);h+=blocInstall(id,f)})}
  h+=`<div class="critbox"><b>Critères de réussite</b><ul>${n.crit.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>${n.picto?`<img class="picto-grand" src="${n.vis||n.picto}" alt="Les étapes du mouvement (toucher pour agrandir)" data-zoom>`:''}</div>`;
  if(S&&S.eleves.length>1)h+=quiNiveau(k);
  h+=S&&S.eleves.length?blocValid(k):'';
  if(n.f.length)h+=n.f.map(id=>`<div class="carte">${blocFiche(id,n.f.length>1||fiche(id).t!==n.nom,true)}</div>`).join('');
  if(+k[0]===6)h+=`<div class="carte">${blocTrampo()}</div>`;
  else if(!n.f.length)h+=`<p class="carte small muted">Pas de vidéo pour ce niveau : regardez le pictogramme et les critères.</p>`;
  if(n.r.length)h+=`<h4>Je n’y arrive pas encore ? Essaie d’abord :</h4><div class="remlist" data-lst="${n.r.join(',')}" data-at="${k[0]}">${n.r.map((id,i)=>carteRem(id,i)).join('')}</div>`;
  return h;
}
/* Sur la page d'un niveau : la liste des élèves du groupe reste là, avec leur état pour CE niveau.
   Toucher un nom change d'élève sans quitter la page (avant : il fallait revenir à « Ma fiche »). */
function quiNiveau(k){const ic=x=>{const s=etat(x.id,k);return s==='p'?'✅ P':s==='e'?'✔ E':ouvert(x.id,k)?'à faire':'🔒'};
  return `<div class="quiniv"><span class="small"><b>Élève évalué :</b> touchez un nom pour passer au suivant</span><div class="qui">${S.eleves.map((x,i)=>`<button type="button" class="${i===S.cur?'ici':''}" data-act="qui" data-v="${i}">${esc(court(x.nom))}<small>${ic(x)}</small></button>`).join('')}</div></div>`}
function suivantA(k){const n=S.eleves.length;for(let j=1;j<n;j++){const i=(S.cur+j)%n,x=S.eleves[i];if(!etat(x.id,k)&&ouvert(x.id,k))return i}return -1}
function blocValid(k){
  const E=elv(),v=V(E.id,k)||{},o=ouvert(E.id,k),n=niveau(k);
  const autres=S.eleves.filter(x=>x.id!==E.id);
  const nx=suivantA(k),suiv=nx>=0?`<div class="rangee" style="margin-top:10px"><button class="bt act" type="button" data-act="qui" data-v="${nx}">▶ Élève suivant : ${esc(court(S.eleves[nx].nom))}</button></div>`:'';
  if(v.p)return `<div class="valid">${suiv}<span class="tampon p">✅ P · validé par le professeur le ${dateFr(v.p.t)}</span>${v.e?`<p class="small muted">E par ${esc(prenom(v.e.par))} le ${dateFr(v.e.t)}</p>`:''}</div>`;
  if(!o)return `<div class="valid"><p><b>🔒 Niveau fermé pour ${esc(court(E.nom))}</b> : il faut d’abord valider le niveau ${NIVS[NIVS.indexOf(k[1])-1]} (E).</p><p class="small muted">Tu peux regarder la vidéo, mais on ne travaille pas un niveau au-dessus sans avoir validé le précédent.</p><button class="bt mini" type="button" data-act="montrer" data-v="${k}" data-x="d">📲 Le professeur ouvre ce niveau</button></div>`;
  if(v.e)return `<div class="valid">${suiv}<span class="tampon e">E · validé par ${esc(prenom(v.e.par))} le ${dateFr(v.e.t)}</span><p class="small">Montre-le au professeur pour la validation <b>P</b>. Le professeur valide les P <b>à partir de la 3<sup>e</sup> séance</b> ; avant, refais-le 3 fois de suite pour être prêt.</p><div class="rangee"><button class="bt prof" type="button" data-act="montrer" data-v="${k}" data-x="p">📲 Montrer au professeur (P)</button><button class="bt mini" type="button" data-act="annulerE" data-v="${k}">Annuler E</button></div></div>`;
  return `<div class="valid"><h3>Co-évaluation (E) de ${esc(court(E.nom))}</h3>
    ${autres.length?`<p class="small"><b>Qui observe ?</b></p><div class="qui">${autres.map(x=>`<button type="button" class="${OBS===x.id?'ici':''}" data-act="obs" data-v="${x.id}">${esc(court(x.nom))}</button>`).join('')}</div>`:'<p class="small muted">Seul dans le groupe : la validation se fait avec le professeur.</p>'}
    ${n.crit.slice(0,2).map((c,i)=>`<label class="coche"><input type="checkbox" data-cr="${i}"> ${esc(c)}</label>`).join('')}
    <label class="coche"><input type="checkbox" data-cr="r1"> Conforme à la vidéo, du premier coup</label>
    <div class="rangee" style="margin-top:12px"><button class="bt ok" type="button" data-act="valE" data-v="${k}">✔ Valider E</button><button class="bt prof" type="button" data-act="montrer" data-v="${k}" data-x="p">📲 Directement P</button></div>
    <p class="small muted">« Simple et correct vaut mieux que difficile et incorrect »</p>${nx>=0?`<div class="rangee" style="margin-top:10px"><button class="bt" type="button" data-act="qui" data-v="${nx}">▶ Pas encore : passer à ${esc(court(S.eleves[nx].nom))}</button></div>`:''}</div>`;
}
let OBS=null;
function vBonus(id){
  const b=GYM.bonus.find(x=>x.id===id);
  let h=`<h2>${esc(b.nom)}</h2><p class="muted">${esc(b.info)}</p>`;
  if(id==='liaisons')return h+`<div class="remlist" data-lst="${b.f.join(',')}" data-at="liaisons">${b.f.map(i=>carteRem(i)).join('')}</div>`;
  // Flip et barres : regroupés par niveau
  const par={};b.f.forEach(i=>{const n=fiche(i).niv||'?';(par[n]=par[n]||[]).push(i)});
  return h+Object.keys(par).sort().map(n=>`<h4><span class="L L${n}" style="width:34px;height:34px;font-size:20px;vertical-align:middle">${n}</span> Niveau ${n}</h4><div class="remlist" data-lst="${par[n].filter(i=>fiche(i).rem).join(',')}" data-at="${id}">${par[n].map(i=>fiche(i).rem?carteRem(i,null):`<div class="carte">${blocFiche(i,true)}</div>`).join('')}</div>`).join('');
}
function vInfo(x){
  if(x==='securite'){const s=GYM.securite;return `<h2>🛡️ Sécurité</h2>
    <section class="carte"><h3>À chaque passage</h3><ul>${s.regles.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></section>
    <section class="carte"><h3>Parade et aide</h3><p>${esc(s.parade)}</p><p>${esc(s.aide)}</p><h4>Bien parer</h4><ul>${s.crit.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>${s.img.map(i=>`<img src="img/${i}" alt="" style="max-height:140px">`).join('')}</section>
    <div class="alerte">${s.interdit.map(esc).join('<br>')}</div>`}
  const v=GYM.validation;
  return `<h2>✅ Valider un niveau</h2><section class="carte"><h3>Un niveau est validé si…</h3><ul>${v.regles.map(r=>`<li>${esc(r)}</li>`).join('')}</ul><p>${esc(v.qui)}</p><p><b>${esc(v.devise)}</b></p></section>
  <section class="carte"><h3>Dans l’appli</h3><ol class="cons"><li>Je touche le niveau que je travaille (il s’ouvre quand le précédent est validé).</li><li>Je regarde la vidéo et les consignes. Si je n’y arrive pas, j’essaie les exercices plus faciles proposés en bas.</li><li>Un camarade m’observe et coche les critères : <b>E</b>.</li><li>Je le montre au professeur, qui tape son code : <b>P</b>.</li></ol></section>
  <section class="carte"><h3>La fiche papier</h3><img src="img/i11.png" alt="Fiche papier de co-évaluation" style="max-height:420px"></section>`;
}

/* ---------- Envoi au professeur ---------- */
// Une ligne par élève : 6 ateliers × 6 niveaux, '0' rien, 'e' validé E, 'p' validé P, 'd' débloqué par le prof
function chaine(id){return GYM.ateliers.map(a=>NIVS.map(n=>{const v=V(id,a.n+n);return v&&v.p?'p':v&&v.e?'e':v&&v.deb?'d':'0'}).join('')).join('')}
function objetEnvoi(){
  return {a:'GYM',v:1,t:'G',c:S.classe||'',g:ACTIF,lt:S.lt||'',ts:Math.round(Date.now()/1000),
    el:S.eleves.map(e=>({n:e.nom,s:chaine(e.id),d:Object.fromEntries(Object.entries(S.val[e.id]||{}).map(([k,v])=>[k,[v.e?Math.round(v.e.t/1000):0,v.e?v.e.par:'',v.p?Math.round(v.p.t/1000):0]]))}))};
}
function vEnvoi(){
  return `<h2>Envoyer au professeur</h2>
  
  ${aEnvoyer()?'<p class="alerte eps-av-ligne">'+AVM('envoyer')+'<span>Des validations n’ont pas encore été envoyées.</span></p>':S.envoi?AVT('bravo','Fiche envoyée. Bravo, à la prochaine !')+`<p class="tampon p">Envoyé le ${dateFr(S.envoi)}</p>`:''}
  <div class="rangee"><button class="bt act" type="button" data-act="qr">▦ Montrer le QR au prof</button><button class="bt" type="button" data-act="fichier">📄 Enregistrer le fichier</button>
  ${S.cfg&&S.cfg.lien?`<a class="bt" href="${esc(S.cfg.lien)}" target="_blank" rel="noopener">☁️ Ouvrir le dépôt Nuage</a>`:''}</div>
  <section class="carte" style="margin-top:16px"><h3>Résumé</h3>${S.eleves.map(e=>`<div style="border-top:1px solid var(--trait);padding:8px 0"><b>${esc(e.nom)}</b>${GYM.ateliers.map(a=>`<div class="resum-l small"><span>${a.n}. ${esc(a.court)}</span>${puces(e.id,a.n)}</div>`).join('')}</div>`).join('')}</section>`;
}
/* v1.17 : QR allégé (v:2) pour qu'il se lise toujours : dates en minutes avant l'envoi, observateur = son numéro dans
   le groupe (le QR contient déjà la liste des noms ; « professeur », « ? » ou un ancien membre restent écrits en entier),
   plus de date de validation P (l'outil prof ne garde que ses propres P). Trop long : plusieurs QR à la suite.
   Le fichier (Nuage) garde le format complet v:1. */
function objetQR(){
  const ts=Math.round(Date.now()/1000),noms=S.eleves.map(e=>e.nom);
  return {a:'GYM',v:2,t:'G',c:S.classe||'',g:ACTIF,lt:S.lt||'',ts,
    el:S.eleves.map(e=>{const d={};Object.entries(S.val[e.id]||{}).forEach(([k,v])=>{if(!v.e)return;const i=noms.indexOf(v.e.par);d[k]=[Math.max(0,Math.round((ts-v.e.t/1000)/60)),i>=0?i:(v.e.par||'')]});return {n:e.nom,s:chaine(e.id),d}})};
}
const QR_PART=750;let QRG=null;
async function montrerQR(){
  const txt=await GQR.encoder(objetQR()),n=Math.ceil(txt.length/QR_PART),id=Math.random().toString(36).slice(2,7);
  const t=Math.ceil(txt.length/n);   /* morceaux de taille égale */
  QRG={L:n<=1?[txt]:Array.from({length:n},(_,i)=>`GYMQ:${id}:${i+1}/${n}:`+txt.slice(i*t,(i+1)*t)),i:0};dessinerQR();
}
let QRT=null;
/* v1.18 : présentation comme le demi-fond — prénoms + date en haut, icône de l'appli sur le QR,
   les morceaux défilent tout seuls (le prof vise jusqu'au bout, dans n'importe quel ordre). */
function dessinerQR(){
  const q=QRG,n=q.L.length;clearInterval(QRT);let i=0;
  const noms=S.eleves.map(e=>prenom(e.nom)).join(' & ')||'Groupe';
  const jour=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  fen(`<h3>${esc(noms)} · à montrer au prof</h3><p class="small muted">Gym · ${esc(jour)} · ${esc(S.classe||'')}${n>1?' · '+n+' QR à montrer l’un après l’autre':''}</p>
   <div class="qrbox grand qric" id="gqr"></div><p class="small" id="gqn" style="text-align:center;font-weight:700"></p>${n>1?'<div class="rangee qrnav-m" style="justify-content:center;gap:8px;margin:8px 0"><button type="button" class="bt" data-qrm="-1" style="min-height:48px">◀ Précédent</button><button type="button" class="bt act" data-qrm="1" style="min-height:48px;font-weight:800">Suivant ▶</button></div>':''}
   <p class="small muted" style="text-align:center">Outil prof → « Scanner les QR ».${DEMO?' (Démo : l’outil prof l’accepte, dans sa propre démo.)':''}</p>
   <div class="rangee" style="margin-top:12px;justify-content:space-between"><button class="bt" type="button" data-act="fermer">Fermer</button><button class="bt act" type="button" data-act="qrfait">C’est scanné ✔</button></div>`);
  const z=$('#gqr'),m=$('#gqn');
  const peindre=()=>{try{z.innerHTML=GQR.svgQR(q.L[i])}catch(e){z.innerHTML='<p class="alerte">Trop de données pour un QR : utilisez le fichier.</p>'}
    if(m)m.textContent=n>1?'QR '+(i+1)+' sur '+n+(i<n-1?' : quand la tablette du prof a bipé, touche « Suivant ».':' : le dernier. Attends le grand signal de la tablette.'):'';const nv=document.querySelector('.qrnav-m');if(nv){nv.children[0].disabled=i===0;nv.children[1].disabled=i===n-1}};
  /* déc. 2026 : plus de défilement automatique, c'est l'élève qui passe au QR suivant */
  clearInterval(QRT);peindre();const nv=document.querySelector('.qrnav-m');if(nv)nv.onclick=e=>{const b=e.target.closest('[data-qrm]');if(!b||b.disabled)return;e.stopPropagation();i=Math.max(0,Math.min(n-1,i+(+b.dataset.qrm)));peindre()};
}
function nomFichier(){const sl=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'');return `gym_${sl(S.classe)||'classe'}_${S.eleves.map(e=>sl(prenom(e.nom))).join('-')}_${today()}.json`}
async function enregistrerFichier(){
  const nom=nomFichier(),txt=JSON.stringify(objetEnvoi(),null,1),file=new File([txt],nom,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Gym · fiche du groupe'});return marquerEnvoye()}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=nom;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
  marquerEnvoye();
}
function marquerEnvoye(){S.envoi=Date.now();sauver();rendre();toast('Fiche envoyée.')}

/* ---------- QR du jour (donné par le prof) ---------- */
function recevoirClasse(o){
  if(o.t!=='C')throw new Error('Ce n’est pas le QR du jour.');
  const av=ROOT.classes[o.c]||{}; /* 09/12/2026 : un QR allégé (sans liste ni P) garde ce que la tablette avait déjà */
  const cfg={classe:o.c,eleves:o.l||av.eleves||[],lien:o.u||av.lien||'',pk:o.pk||av.pk||'',pin:o.pin||av.pin||'',barres:!!o.b,liaisons:!!o.li,tc:!!o.tc};if(av.pv&&!o.pv){cfg.pv=av.pv;cfg.pts=av.pts}
  if(window.EPSCode)EPSCode.memoriserCle(o.c,o.cc);
  if(window.EPSCode&&EPSCode.appliquerJour&&o.cj)EPSCode.appliquerJour(o.c,o.cj); // QR du jour : ouvre la séance sans taper le code
  ROOT.classes[o.c]=cfg;ecrireRoot();
  if(window.EPSCode&&EPSCode.garderRelai&&o.cj&&!DEMO)EPSCode.garderRelai(o); /* relais du QR du jour */
  if(S&&(!S.classe||S.classe===o.c)){S.classe=o.c;S.cfg=JSON.parse(JSON.stringify(cfg));sauver()}
  rendre();
  return 'Classe '+o.c+' : '+cfg.eleves.length+' élèves.';
}

/* ---------- Vidéos ---------- */
let VVIT=1,VBOUCLE=false; /* ralenti et boucle gardés d'une vidéo à l'autre */
function brancherVideos(){document.querySelectorAll('.ralenti').forEach(bar=>{bar.querySelectorAll('[data-act="vitesse"]').forEach(x=>x.classList.toggle('ici',+x.dataset.v===VVIT));const bo=bar.querySelector('[data-act="boucle"]');if(bo)bo.classList.toggle('ici',VBOUCLE)});
  document.querySelectorAll('video[data-vid]').forEach(v=>{v.defaultPlaybackRate=VVIT;v.playbackRate=VVIT;v.loop=VBOUCLE;if(!v.dataset.err){v.dataset.err=1;v.addEventListener('error',()=>{const m=document.createElement('p');m.className='alerte small';m.innerHTML='Cette vidéo n’est pas encore sur le téléphone. Avec le Wi-Fi : <b>Accueil → Télécharger les vidéos</b>.';v.after(m);v.style.display='none'},true)}v.addEventListener('play',()=>{if(v.closest('.duo'))return;document.querySelectorAll('video').forEach(o=>{if(o!==v&&!o.closest('.duo'))o.pause()})})})}
/* Vidéos hors ligne par atelier (poids : media-tailles.js, généré par outils/tailles_media.py) */
function groupesHL(){
  const vids=id=>(GYM.fiches[id]||{vid:[]}).vid.map(v=>v[0]);
  const G=[...GYM.ateliers.map(a=>({id:'a'+a.n,nom:a.n+' · '+a.court,f:a.niv.flatMap(n=>n.f.concat(n.r))})),...GYM.bonus.filter(b=>(b.id!=='barres'||barresVisibles())&&(b.id!=='liaisons'||liaisonsVisibles())).map(b=>({id:b.id,nom:b.nom,f:b.f}))];
  G.forEach(g=>g.v=[...new Set(g.f.flatMap(vids))]);return G;
}
const poids=L=>[...new Set(L)].reduce((s,f)=>s+((typeof TAILLES!=='undefined'&&TAILLES[f])||0),0);
const mo=o=>o<1e6?(o?'< 1 Mo':'0 Mo'):Math.round(o/1e6)+' Mo';
let HL=new Set();
function blocHL(){return groupesHL().map(g=>{const n=g.v.filter(f=>HL.has(f)).length,ok=n===g.v.length;
  return `<div class="rangee" style="justify-content:space-between;border-top:1px solid var(--trait);padding:6px 0"><span><b>${esc(g.nom)}</b><br><span class="small muted">${g.v.length} vidéos · ${mo(poids(g.v))}${n&&!ok?' · '+n+' déjà là':''}</span></span>${ok?'<span class="tampon p">✓ sur le téléphone</span>':`<button class="bt mini" type="button" data-act="charger" data-v="${g.id}">⬇ Garder</button>`}</div>`}).join('')}
async function etatHL(){try{const ks=await caches.keys(),k=ks.find(x=>/^gym-eleves-media-v\d+$/.test(x));HL=new Set();if(k){const c=await caches.open(k);(await c.keys()).forEach(r=>HL.add(new URL(r.url).pathname.split('/').pop()))}}catch(e){}}
async function chargerHL(id){
  const G=groupesHL(),L=[...new Set((id==='tout'?G:G.filter(g=>g.id===id)).flatMap(g=>g.v))].filter(f=>!HL.has(f)).map(f=>'media/'+f);
  return toutCharger(L);
}
async function viderHL(){try{const ks=await caches.keys();await Promise.all(ks.filter(x=>/^gym-eleves-media-v\d+$/.test(x)).map(k=>caches.delete(k)))}catch(e){}HL=new Set();toast('Vidéos effacées du téléphone : elles se rechargent avec le Wi-Fi.');compterHL()}
async function toutCharger(L){
  L=L||[...new Set(Object.values(GYM.fiches).flatMap(f=>f.vid.map(v=>'media/'+v[0])))];
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  const p=$('#prog')||$('#prog2');if(p)p.hidden=false;const bb=document.querySelector('#bandhl .bt');if(bb)bb.textContent='Téléchargement… restez sur cet écran';let n=0,err=0;
  for(const u of L){try{const r=await fetch(u);if(!r.ok)err++;else await r.arrayBuffer()}catch(e){err++}n++;if(p)p.firstChild.style.width=Math.round(100*n/L.length)+'%'}
  if(p)p.hidden=true;
  toast(err?err+' vidéo(s) non téléchargée(s) : réessayez avec le Wi-Fi.':(L.length?'Vidéos gardées sur le téléphone.':'Déjà sur le téléphone.'));compterHL();
}
async function compterHL(){await etatHL();const el=$('#nb-hl');const tous=new Set(Object.values(GYM.fiches).flatMap(f=>f.vid.map(v=>v[0])));const n=[...tous].filter(f=>HL.has(f));if(el)el.textContent=n.length+' / '+tous.size+' vidéos ('+mo(poids(n))+')';document.querySelectorAll('#bandhl').forEach(b=>b.innerHTML=bandeauHLtxt());const z=$('#hl-liste');if(z)z.innerHTML=blocHL()}

/* ---------- Fenêtres ---------- */
function fen(html){$('#modal').innerHTML=`<div class="voile" data-act="fermerVoile"><div class="fen" role="dialog" aria-modal="true">${html}</div></div>`}
function fermer(){$('#modal').innerHTML=''}
let toastT;function toast(t){clearTimeout(toastT);let d=$('.toast');if(!d){d=document.createElement('div');d.className='toast';document.body.appendChild(d)}d.textContent=t;toastT=setTimeout(()=>d.remove(),2800)}
function aller(p){NAV.push(p);rendre();window.scrollTo(0,0)}

/* ---------- Évènements ---------- */
document.addEventListener('click',async ev=>{
  const z=ev.target.closest('img[data-zoom]');if(z){fen(`<div class="zoom"><img src="${z.getAttribute('src')}" alt=""></div><div class="rangee" style="margin-top:10px;justify-content:flex-end"><button class="bt noir" type="button" data-act="fermer">Fermer</button></div>`);return}
  const b=ev.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,v=b.dataset.v;
  if(act==='fermerVoile'){if(ev.target===b)fermer();return}
  switch(act){
    case 'fermer':fermer();break;
    case 'onglet':NAV=[];if(S)S.tab=v;else VUE=v;rendre();window.scrollTo(0,0);if(v==='accueil')compterHL();break;
    case 'retour':NAV.pop();rendre();break;
    case 'ouvrir':demanderCode('Carnet de '+(ROOT.groupes[v].noms||[]).join(', '),'Code secret du groupe (4 chiffres).',c=>ouvrir(v,c));break;
    case 'nouveau':{
      const C=Object.keys(ROOT.classes).sort();
      fen(`<h3>Nouveau groupe</h3><p class="small"><b>Votre classe</b></p>
      ${C.length?`<select id="nv-cl">${C.map(c=>`<option>${esc(c)}</option>`).join('')}</select>`:'<p class="small muted">La classe n’est plus à taper : elle arrive avec le QR du professeur.</p>'}
      <p class="small" style="margin-top:12px"><b>Numéro du groupe</b> (celui que donne le professeur pour la rotation des ateliers)</p>${choixLettre('',C[0]||'')}
      <div class="rangee" style="margin-top:12px;justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt act" type="button" data-act="nvsuite">Choisir notre code</button></div>`);break}
    case 'rattacher':{const c=$('#rat-cl')&&$('#rat-cl').value;if(!c)return;S.classe=c;S.cfg=JSON.parse(JSON.stringify(ROOT.classes[c]));if(ROOT.groupes[ACTIF])ROOT.groupes[ACTIF].classe=c;sauver();ecrireRoot();toast('Groupe rangé dans la classe '+c+'.');rendre();break}
    case 'install':{instMarquer(v,b.dataset.x==='1');const y=window.scrollY;rendre();window.scrollTo(0,y);break}
    case 'lettre':{const box=b.closest('.lettres');box.querySelectorAll('button').forEach(x=>x.classList.toggle('ici',x===b));if(S&&box.dataset.groupe){S.lt=v;S.grp=+v;sauver();toast('Groupe '+v+'.');rendre()}break}
    case 'nvsuite':{const s=$('#nv-cl'),t=$('#nv-cl2'),cl=(s&&s.value)||(t?t.value.trim().toUpperCase().replace(/\s+/g,''):'');/* 11/12/2026 : plus de classe tapée : choisie parmi celles reçues par QR, sinon donnée par le 1er QR du jour */const lt=(document.querySelector('.lettres .ici')||{}).dataset;const L0=lt?lt.v:'';demanderCode('Code secret du groupe','Choisissez 4 chiffres et retenez-les : ils seront demandés à chaque cours. Un autre groupe ne pourra pas ouvrir votre carnet.',c=>nouveauGroupe(cl,c,L0),true);break}
    case 'codeok':validerCode();break;
    case 'codeoubli':fen(`<h3>Code oublié</h3><p>Ce carnet est trop ancien pour que le professeur retrouve le code. Voici quoi faire :</p><ol class="small"><li><b>Créez un nouveau groupe</b> avec un nouveau code : notez-le.</li><li><b>Scannez le QR du jour</b> du professeur dans ce nouveau groupe : à l’avenir, il pourra retrouver votre code.</li><li><b>Prévenez le professeur</b> : vos validations envoyées sont chez lui, il peut vous redonner vos niveaux.</li></ol><div class="rangee"><button class="bt noir" type="button" data-act="fermer">Compris</button></div>`);break;
    case 'verrou':if(DEMO){quitterDemo();fermer();rendre();break}await verrouiller();fermer();VUE='accueil';rendre();break;
    case 'scanclasse':GQR.scanner(async t=>{const o=await GQR.decoder(t);classeQR(o);return recevoirClasse(o)},{titre:'QR du jour',aide:'Visez le QR affiché par le professeur.'});break;
    case 'choisirnoms':{
      const pris=new Set(Object.values(ROOT.groupes).filter(g=>g.classe===S.classe).flatMap(g=>g.noms||[]));
      const deja=new Set(S.eleves.map(e=>e.nom));
      fen(`<h3>Qui est dans le groupe ?</h3><p class="small muted">Cochez 2 à ${MAX_GROUPE} élèves.</p><div class="liste-el">${S.cfg.eleves.filter(n=>!deja.has(n)).map(n=>`<label><input type="checkbox" value="${esc(n)}"> ${esc(n)}${pris.has(prenom(n))?' <span class="small muted">(autre groupe ?)</span>':''}</label>`).join('')}</div>
      <div class="rangee" style="margin-top:12px;justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt act" type="button" data-act="noms-ok">Ajouter</button></div>`);break}
    case 'noms-ok':{const L=[...document.querySelectorAll('.liste-el input:checked')].map(i=>i.value);
      if(L.length>MAX_GROUPE-S.eleves.length){toast(MAX_GROUPE+' élèves maximum par groupe : décochez-en '+(L.length-(MAX_GROUPE-S.eleves.length))+'.');return}
      L.slice(0,MAX_GROUPE-S.eleves.length).forEach(n=>{const id=uid();S.eleves.push({id,nom:n})});fermer();sauver();rendre();
      if(L.length)fen(`<h3>✅ Groupe ${S.lt?esc(S.lt)+' ':''}créé</h3><p>${S.classe?'Classe <b>'+esc(S.classe)+'</b> · ':''}${S.eleves.length} élève${S.eleves.length>1?'s':''} :</p><ul>${S.eleves.map(e=>`<li><b>${esc(e.nom)}</b></li>`).join('')}</ul><p class="small">✎ <b>Notez votre code</b> au dos du carnet ou dans l’agenda.</p><div class="rangee"><button class="bt act" type="button" data-act="fermer">C’est parti</button></div>`);break}
    case 'ajoutnom':fen(`<h3>Ajouter un élève</h3><label class="small"><b>Prénom</b></label><input id="nv-pre" type="text" autocomplete="off" autocapitalize="words"><label class="small" style="display:block;margin-top:8px"><b>Nom de famille</b></label><input id="nv-nom" type="text" autocomplete="off" autocapitalize="characters"><p id="nv-msg" class="small" style="color:var(--alerte);font-weight:700;min-height:1.3em"></p><div class="rangee" style="margin-top:12px;justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt act" type="button" data-act="nom-ok">Ajouter</button></div>`);setTimeout(()=>{const i=$('#nv-pre');if(i)i.focus()},50);break;
    case 'nom-ok':{const p=($('#nv-pre').value||'').trim().replace(/\s+/g,' '),f=($('#nv-nom').value||'').trim().replace(/\s+/g,' ');
      if(!p||!f||f.length<2){$('#nv-msg').textContent='Prénom ET nom de famille complets, s’il te plaît.';return}
      const n=p.charAt(0).toUpperCase()+p.slice(1)+' '+f.toUpperCase();
      if(S.eleves.some(e=>e.nom.toLowerCase()===n.toLowerCase())){$('#nv-msg').textContent='Cet élève est déjà dans le groupe.';return}
      S.eleves.push({id:uid(),nom:n});fermer();sauver();rendre();break}
    case 'retirer':{const e=S.eleves[+v];fen(`<h3>Retirer ${esc(e.nom)} ?</h3><p class="small">Ses validations sur cette tablette seront effacées (celles déjà envoyées restent chez le professeur).</p><div class="rangee" style="justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt danger" type="button" data-act="retirer-ok" data-v="${v}">Retirer</button></div>`);break}
    case 'retirer-ok':{const e=S.eleves.splice(+v,1)[0];delete S.val[e.id];S.cur=0;fermer();sauver();rendre();break}
    case 'suppgroupe':/* v2.77 : réservé au professeur (avant : simple confirmation, un élève pouvait effacer le carnet d'un autre groupe) */demanderProf('Supprimer ce groupe',()=>fen(`<h3>Supprimer ce groupe ?</h3><p class="small">Pensez à envoyer la fiche au professeur avant.</p><div class="rangee" style="justify-content:space-between"><button class="bt" type="button" data-act="fermer">Annuler</button><button class="bt danger" type="button" data-act="supp-ok">Supprimer</button></div>`));break;
    case 'supp-ok':delete ROOT.groupes[ACTIF];S=null;ACTIF=null;CLEF=null;ecrireRoot();fermer();VUE='accueil';rendre();break;
    case 'qui':{S.cur=+v;OBS=null;sauver();rendre();const z=document.querySelector('.quiniv');if(z)z.scrollIntoView({block:'start'});break}
    case 'atelier':aller({v:'atelier',a:+v});break;
    case 'niveau':OBS=null;aller({v:'niveau',k:v});break;
    case 'atel':aller({v:'atel',a:isNaN(+v)?v:+v});break;
    case 'fiche':{const L=b.dataset.q?null:b.closest('[data-lst]'),D=L?{lst:L.dataset.lst.split(',').filter(Boolean),at:L.dataset.at}:listeDe(v);aller({v:'fiche',id:v,lst:D.lst,at:D.at});break}
    case 'fleche':flecher(+v);break;
    case 'bonus':aller({v:'bonus',id:v});break;
    case 'info':aller({v:'info',x:v});break;
    case 'obs':OBS=v;document.querySelectorAll('[data-act="obs"]').forEach(x=>x.classList.toggle('ici',x.dataset.v===v));break;
    case 'exigeok':{S.exige=new Date().toDateString();sauver();fermer();const k=v;setTimeout(()=>{const x=document.querySelector('[data-act="valE"][data-v="'+k+'"]');if(x)x.click()},50);break}
    case 'valE':{
      if(!DEMO&&S.exige!==new Date().toDateString()){fen(`<h3>⚠️ La gym est une activité exigeante</h3><p>On ne valide que ce qui est <b>parfait</b> et <b>identique à la vidéo</b> : un seul critère raté, et on recommence.</p><p class="small">« Simple et correct vaut mieux que difficile et incorrect. » Le professeur contrôle les validations, et peut les annuler.</p><div class="rangee"><button class="bt act" type="button" data-act="exigeok" data-v="${v}">J’ai compris, on est exigeants</button><button class="bt" type="button" data-act="fermer">On recommence d’abord</button></div>`);return}
      // Niveaux ⚠️ (ou tous si le prof l’a choisi pour la classe) : validation E seulement en cours (QR du jour du professeur, eps-code.js).
      /* 09/12/2026 : toute validation E demande la séance du jour ouverte (QR du jour, ou secours « Code du professeur ») */
      if(window.EPSCode&&EPSCode.etat()==='fermee'){const k=v;EPSCode.exiger(()=>{const b=document.querySelector('[data-act="valE"][data-v="'+k+'"]');if(b)b.click()});return}
      const coches=[...document.querySelectorAll('[data-cr]')];
      if(coches.some(c=>!c.checked)){toast('Toutes les cases doivent être cochées : sinon, on recommence !');return}
      const autres=S.eleves.filter(x=>x.id!==elv().id);
      if(autres.length&&!OBS){toast('Choisissez qui a observé.');return}
      const obs=S.eleves.find(x=>x.id===OBS);
      maj(elv().id,v,x=>{x.e={t:Date.now(),par:obs?obs.nom:'?'}});toast('Niveau '+v[1]+' validé E. Le niveau suivant est ouvert.');rendre();break}
    case 'montrer':montrerDemande(v,b.dataset.x||'p');break;
    case 'pcode':{const k=v,x=b.dataset.x||'p',E=elv();fermer();demanderProf(x==='d'?'Ouvrir le niveau '+k[1]:'Validation P · '+court(E.nom)+' · '+k,()=>{const t=Date.now();
      maj(E.id,k,y=>{if(x==='d')y.deb={t};else{y.p={t};if(!y.e)y.e={t,par:'professeur'}}});sauver();toast(x==='d'?'Niveau '+k[1]+' ouvert ✔':'Validé P ✔ · '+court(E.nom)+' · '+k);rendre();if(x!=='d')tampon(k,E.nom)});break} /* 09/12/2026 : validation P sans QR */
    case 'scanP':GQR.scanner(async t=>recevoirReponse(await GQR.decoder(t)),{titre:'Réponse du professeur',aide:'Vise le QR affiché sur l’iPad du professeur.'});break;
    case 'demoP':{const k=v,x=b.dataset.x;maj(elv().id,k,y=>{if(x==='d')y.deb={t:Date.now()};else{y.p={t:Date.now()};if(!y.e)y.e={t:Date.now(),par:'professeur'}}});fermer();if(x!=='d')setTimeout(()=>tampon(k,elv().nom),100);toast(x==='d'?'Niveau ouvert (démo).':'Validé P ✔ (démo)');rendre();break}
    case 'annulerE':maj(elv().id,v,x=>{delete x.e});rendre();break;
    case 'pinok':validerPin();break;
    case 'pinregle':reglerPin();break;
    case 'qr':montrerQR();break;
    case 'qrfait':fermer();marquerEnvoye();break;
    case 'qrprec':if(QRG&&QRG.i>0){QRG.i--;dessinerQR()}break;
    case 'qrsuiv':if(QRG&&QRG.i<QRG.L.length-1){QRG.i++;dessinerQR()}break;
    case 'fichier':if(DEMO){toast('Démo : le fichier n’est pas créé. En vrai, il part dans le Nuage.');break}enregistrerFichier();break;
    case 'demo':await ouvrirDemo();rendre();window.scrollTo(0,0);break;
    case 'demofin':quitterDemo();rendre();window.scrollTo(0,0);break;
    case 'bienvenueok':try{localStorage.setItem('gym-bienvenue','1')}catch(e){}rendre();window.scrollTo(0,0);break;
    case 'toutcharger':case 'charger':b.disabled=true;await chargerHL(v||'tout');b.disabled=false;break;
    case 'viderhl':if(confirm('Effacer les vidéos gardées sur ce téléphone ?'))await viderHL();break;
    case 'recul':{const bar=b.closest('.ralenti'),vid=document.querySelector(`video[data-vid="${bar.dataset.pour}"]`);if(vid){vid.currentTime=Math.max(0,vid.currentTime-1);vid.pause()}break}
    case 'vitesse':case 'boucle':{const bar=b.closest('.ralenti'),vid=document.querySelector(`video[data-vid="${bar.dataset.pour}"]`);if(!vid)return;
      if(act==='boucle'){vid.loop=!vid.loop;VBOUCLE=vid.loop;b.classList.toggle('ici',vid.loop)}
      else{VVIT=+v;vid.playbackRate=+v;vid.defaultPlaybackRate=+v;bar.querySelectorAll('[data-act="vitesse"]').forEach(x=>x.classList.toggle('ici',x===b));if(vid.paused)vid.play().catch(()=>{})}
      break}
  }
});
document.addEventListener('keydown',e=>{if(!$('#modal').innerHTML&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){if(e.key==='ArrowLeft')flecher(-1);if(e.key==='ArrowRight')flecher(1)}});
let TX=null;document.addEventListener('touchstart',e=>{TX=(e.touches.length===1&&!e.target.closest('video,.ralenti,input,.qui'))?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
document.addEventListener('touchend',e=>{if(!TX||$('#modal').innerHTML)return;const t=e.changedTouches[0],dx=t.clientX-TX.x,dy=t.clientY-TX.y;TX=null;if(Math.abs(dx)>80&&Math.abs(dx)>2*Math.abs(dy))flecher(dx<0?1:-1)},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Enter'){if($('#code'))validerCode();else if($('#pin'))validerPin()}});
if(/[?&]demo\b/.test(location.search))ouvrirDemo().then(rendre);
rendre();compterHL();

/* Séance du jour (eps-code.js v2, commun) : en gym, seuls les niveaux ⚠️ (ou tous, option du prof) demandent le QR du jour du professeur pour valider E. Aucun code à taper. */
/* 09/12/2026 : même fonctionnement que le demi-fond élève — au début du cours, le groupe scanne le QR du jour (outil prof) :
   la séance s'ouvre pour la journée ; sans QR du jour, on consulte (vidéos, fiches, envoi) mais on ne saisit pas.
   Secours : « Le QR ne passe pas ? » → le professeur tape son code sur la tablette et la séance s'ouvre. */
const LIBRE_GYM=['aide-ciblee','ajoutnom','atel','atelier','bienvenueok','boucle','charger','choisirnoms','codeok','codeoubli','demo','demoP','demofin','duo-jouer','duo-oubli','duo-vit','exigeok','fermer','fiche','fichier','fleche','grp','info','install','lettre','lire','lirecrit','montrer','niveau','nom-ok','noms-ok','nouveau','nvsuite','onglet','ouvrir','pcode','pinok','pinregle','qr','qrfait','qrprec','qrsuiv','qui','rattacher','recul','retirer','retirer-ok','retour','scanP','scanclasse','supp-ok','suppgroupe','toutcharger','verrou','viderhl','vitesse'];
const nrmC=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
/* charte 7 septies : un carnet sans classe, ou écrite autrement (« 1g3 »), prend la classe du QR ; une autre classe reste refusée */
function classeQR(o){if(!S||!o||o.t!=='C'||!o.c||S.classe===o.c)return;if(!S.classe||nrmC(S.classe)===nrmC(o.c)){S.classe=o.c;if(ROOT.groupes[ACTIF])ROOT.groupes[ACTIF].classe=o.c;ecrireRoot();sauver()}else if(window.EPSCours&&EPSCours.changerClasse(S.classe,o,S.eleves.map(e=>e.nom))){S.classe=o.c;if(ROOT.groupes[ACTIF])ROOT.groupes[ACTIF].classe=o.c;ecrireRoot();sauver()}}
if(window.EPSCode)EPSCode.eleve({qrRelai:async o=>GQR.svgQR(await GQR.encoder(o)),app:'gye',qrApp:'GYM',cleObligatoire:true,zone:'#app',libre:LIBRE_GYM,
  scanner:v=>GQR.scanner(async t=>{let o;try{o=await GQR.decoder(t)}catch(e){throw new Error('Ce QR n’est pas un QR de cette appli. Demande le QR du jour à ton professeur.')}classeQR(o);await v(o);return recevoirClasse(o)},{titre:'QR du jour',aide:'Visez le QR affiché par le professeur.'}),
  classe:()=>S?(S.classe||'—'):'',seance:()=>'G',seances:()=>['G'],nom:()=>'La séance du jour',ouvrir:()=>{},actif:()=>!!S&&!DEMO,demo:()=>DEMO});

/* ---------- Validation P par QR signé (le code du prof n’est plus tapé sur les téléphones) ----------
   1. « Montrer au professeur » : QR de demande (t:'V').  2. Le prof le scanne et valide dans son outil.
   3. « Scanner la réponse du prof » : QR (t:'P') signé ECDSA ; la clé publique vient du QR du jour. */
const nrm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
async function montrerDemande(k,x){
  const E=elv(),v=V(E.id,k)||{};
  const o={a:'GYM',v:1,t:'V',c:S.classe||'',n:E.nom,k,x,e:v.e?[Math.round(v.e.t/1000),v.e.par||'']:0};
  let svg;try{svg=GQR.svgQR(await GQR.encoder(o))}catch(e){svg='<p class="alerte">QR impossible.</p>'}
  fen(`<h3>${x==='d'?'Ouvrir le niveau':'Validation P'} · ${esc(court(E.nom))} · ${k}</h3>
    <p class="small">1. Le professeur scanne ce QR avec son iPad et regarde l’élément.<br>2. Ensuite, touche « Scanner la réponse du prof » pour voir le ${x==='d'?'niveau ouvert':'P'} ici.</p>
    <div class="qrbox" style="background:#fff;padding:10px;border-radius:12px">${svg}</div>
    <p class="small muted">Plus simple : le professeur valide ici, sur la tablette, avec son code.</p>
    <div class="rangee"><button class="bt prof" type="button" data-act="pcode" data-v="${k}" data-x="${x}">🔐 Le professeur valide ici (code)</button></div>
    <div class="rangee" style="justify-content:space-between;margin-top:10px"><button class="bt" type="button" data-act="fermer">Fermer</button>
    ${DEMO?`<button class="bt prof" type="button" data-act="demoP" data-v="${k}" data-x="${x}">Démo : simuler le prof</button>`:`<button class="bt prof" type="button" data-act="scanP">📷 Scanner la réponse du prof</button>`}</div>`);
}
async function recevoirReponse(o){
  if(o.t!=='P')throw new Error('Ce n’est pas la réponse du professeur.');
  if(!S)throw new Error('Ouvre d’abord le carnet du groupe.');
  const pk=S.cfg&&S.cfg.pk;
  if(!pk)throw new Error('Cette tablette n’a pas reçu le QR du professeur : touchez « Le professeur valide ici (code) ».');
  if(o.c!==S.classe)throw new Error('Ce QR concerne la classe '+o.c+'.');
  const deb=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
  const cle=await crypto.subtle.importKey('raw',deb(pk),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},cle,deb(o.s||''),new TextEncoder().encode(['GYMP',o.c,o.n,o.k,o.x,o.p].join('|')));
  if(!ok)throw new Error('QR non reconnu : il ne vient pas de l’outil du professeur.');
  const E=S.eleves.find(e=>nrm(e.nom)===nrm(o.n));
  if(!E)throw new Error('Ce QR concerne '+o.n+' : ouvre le carnet de son groupe.');
  maj(E.id,o.k,y=>{if(o.x==='d')y.deb={t:o.p*1000};else{y.p={t:o.p*1000};if(!y.e)y.e={t:o.p*1000,par:'professeur'}}});
  setTimeout(()=>{fermer();toast(o.x==='d'?'Niveau '+o.k[1]+' ouvert ✔':'Validé P ✔ · '+court(E.nom)+' · '+o.k);rendre();if(o.x!=='d')tampon(o.k,E.nom)},300);
  return o.x==='d'?'Niveau ouvert.':'Validé P ✔';
}

/* 09/12/2026 : « Autre classe… » fait apparaître la case pour l'écrire */
document.addEventListener('change',e=>{if(e.target&&e.target.id==='nv-cl'){const t=document.getElementById('nv-cl2');if(t){t.style.display=e.target.value?'none':'';if(!e.target.value)t.focus()}}});
