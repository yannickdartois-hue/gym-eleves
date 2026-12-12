/* Élève virtuel · Gym élève (12/12/2026)
   Parcours en démo (groupe de 3 élèves) : accueil, code du groupe, Ma fiche pour chaque élève, Apprendre
   (chaque atelier, un niveau, une fiche d'élément), Groupe, Envoyer. Contrôles : tests/eps-verif.js.
   En local : python3 -m http.server 8830 (dossier parent), puis node gym-eleves/tests/parcours.js */
'use strict';
const V = require('./eps-verif.js');
const js = (page, f, a) => page.evaluate(f, a);
const demo = p => js(p, async () => {if(!DEMO)await ouvrirDemo();NAV = [];document.querySelectorAll('.toast').forEach(t => t.remove());fermer && document.querySelector('.modal,.fen,dialog[open]') && fermer()});
const clicN = (p, sel, n) => js(p, ({sel, n}) => {const l = document.querySelectorAll(sel);if(!l[n])return false;l[n].click();return true}, {sel, n});
const ecrans = [
  {nom:'Accueil (appareil neuf)', aller:p => js(p, () => {if(DEMO)quitterDemo();rendre()})},
  {nom:'Code du groupe (4 cases)', aller:p => js(p, () => demanderCode && demanderCode('Ouvrir le carnet', 'Code secret du groupe', async c => {if(c !== '1234')throw new Error('Code faux.')}, false))},
];
for(let i = 0; i < 3; i++)ecrans.push({nom:`Ma fiche · élève ${i + 1}`, max:3, aller:async p => {await demo(p);await js(p, i => {S.tab = 'fiche';S.cur = i;NAV = [];rendre()}, i)}});
ecrans.push({nom:'Apprendre', aller:async p => {await demo(p);await js(p, () => {S.tab = 'apprendre';NAV = [];rendre()})}});
for(let a = 0; a < 7; a++)ecrans.push({nom:`Apprendre · atelier ${a + 1}`, max:3, aller:async p => {await demo(p);await js(p, () => {S.tab = 'apprendre';NAV = [];rendre()});if(!await clicN(p, '[data-act="atelier"]', a))throw new Error('SAUTER')}});
ecrans.push(
  {nom:'Apprendre · un niveau', aller:async p => {await demo(p);await js(p, () => {S.tab = 'apprendre';NAV = [];rendre()});await clicN(p, '[data-act="atelier"]', 0);if(!await clicN(p, '[data-act="niveau"]', 1))throw new Error('SAUTER')}},
  {nom:'Apprendre · fiche d\'un élément', aller:async p => {if(!await clicN(p, '[data-act="fiche"]', 0))throw new Error('SAUTER')}},
  {nom:'Groupe', aller:async p => {await demo(p);await js(p, () => {S.tab = 'groupe';NAV = [];rendre()})}},
  {nom:'Envoyer', aller:async p => {await demo(p);await js(p, () => {S.tab = 'envoi';NAV = [];rendre()})}},
);
V.lancer({appli:'gym-eleves', ecrans});
