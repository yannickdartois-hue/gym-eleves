/* aide.js — mode d'emploi de l'appli élève de gymnastique (lu par eps-aide.js) */
window.EPS_AIDE={communsSauf:['cours','maj'],appli:'Gymnastique · Élève',partageNote:'Juste après l’installation, <b>ouvre l’appli depuis son icône, avec le Wi-Fi, et touche « Télécharger les vidéos »</b> (environ 90 Mo) : sinon certaines vidéos ne se chargeront pas au gymnase.',bouton:false,publics:[
{id:'eleve',titre:'Élève',chapitres:[
{t:'📷 QR du jour (à chaque cours)',html:`<ul>
<li>Au début du cours, ouvrez votre carnet (code du groupe) : l’appli demande de <b>scanner le QR du jour</b> affiché par le professeur. La séance s’ouvre pour la journée.</li>
<li>Sans QR du jour, vous pouvez regarder les vidéos et les fiches, mais pas valider.</li>
<li>Le QR ne passe pas ? Touchez « Le QR ne passe pas ? Code du professeur » : le professeur tape son code et la séance s’ouvre.</li>
<li>À la fin du cours, onglet <b>Envoyer</b> : montrez le QR de votre tablette au professeur, qui le scanne.</li>
</ul>`},

{t:'Commencer (premier cours)',html:`<ol>
<li><b>Avant tout, avec le Wi-Fi</b> : installe l’appli sur l’écran d’accueil, ouvre-la depuis son icône et touche <span class="bouton">⬇ Télécharger les vidéos</span> (environ 90 Mo). Sans ça, certaines vidéos ne se chargeront pas au gymnase. Tant qu’il en manque, un bandeau orange le rappelle sur l’accueil.</li>
<li><span class="bouton">📷 Liste de la classe (facultatif)</span> : vise le QR que le professeur affiche. La liste de la classe arrive sur la tablette. Sans QR, écris vos noms : la classe arrivera avec le QR du jour.</li>
<li><span class="bouton">＋ Nouveau groupe</span> : choisis ta classe, puis un <b>code secret à 4 chiffres</b> (tapé deux fois). Retenez-le : il ouvre votre carnet à chaque cours. Un autre groupe ne peut pas le lire.</li>
<li>Onglet <b>Groupe</b> : cochez vos noms dans la liste de la classe (2 à 8 élèves). Un nom manque ? Touchez « Écrire prénom et nom ». Un nom écrit autrement que dans la liste est signalé sur « Ma fiche » : choisissez le bon, les validations sont gardées.</li>
<li><b>Ne rien perdre</b> : installez l’appli sur l’écran d’accueil, et envoyez la fiche au professeur à chaque fin de cours (un rappel s’affiche si des validations attendent depuis 15 min).</li>
</ol><p class="astuce">Aux cours suivants : touche votre groupe sur l’accueil, puis le code. Le carnet se verrouille seul après 20 minutes sans toucher l’écran sur une tablette partagée, après 2 h sur un téléphone qui n’a que votre carnet.</p>`},
{t:'Ma fiche : E et P',html:`<ul>
<li>En haut, touche le <b>prénom de l’élève</b> qui travaille : chacun a sa fiche.</li>
<li>6 ateliers, niveaux <b>A à F</b>. Touche un niveau pour voir la vidéo, les consignes, le matériel et les critères.</li>
<li><b>E</b> : un camarade t’observe. Il choisit son nom dans « Qui observe ? », coche les 2 critères, « réussi du premier coup » et « réception maîtrisée », puis <span class="bouton">✔ Valider E</span>.</li>
<li>Raté ? Il laisse décochés les critères ratés et touche <span class="bouton">✗ Pas encore réussi</span> : l’appli te propose un exercice plus facile pour travailler ce point.</li>
<li><b>P</b> : le professeur valide les P <b>à partir de la 3<sup>e</sup> séance</b> seulement. Touche <span class="bouton">📲 Montrer au professeur</span>. Il scanne le QR, te regarde faire et valide sur son iPad. Puis touche <span class="bouton">📷 Scanner la réponse du prof</span> et vise son écran : le P s’affiche. S’il n’a pas le temps, le P arrivera avec le QR du jour.</li>
<li>Un niveau s’ouvre quand le précédent est validé E (🔒 sinon). « Simple et correct vaut mieux que difficile et incorrect ».</li>
</ul>`},
{t:'Sécurité et niveaux ⚠️',html:`<ul>
<li>Les niveaux marqués ⚠️ (saltos, trampoline E et F) se travaillent <b>seulement en présence du professeur</b>, parade en place.</li>
<li>Pour les débloquer, chaque élève réussit d’abord le <b>quiz sécurité</b> (6 questions, toutes justes).</li>
<li>Page <b>Apprendre → Sécurité, parade et aide</b> : à relire avant chaque séance.</li>
</ul>`},
{t:'Apprendre : vidéos, aides, flèches',html:`<ul>
<li>Onglet <b>Apprendre</b> : les 6 ateliers (cadre de couleur), le flip arrière et les éléments de liaison. Pas besoin d’ouvrir le carnet.</li>
<li>Sous chaque vidéo : <span class="bouton">Ralenti ×½</span>, <span class="bouton">×¼</span>, <span class="bouton">🔁 En boucle</span>.</li>
<li>Le <b>?</b> rouge « Je n’y arrive pas ? » mène à un exercice plus facile ; « Encore trop difficile ? » au suivant.</li>
<li>Flèches <b>‹ ›</b> (ou glisser le doigt) : niveau précédent / suivant, aide précédente / suivante.</li>
<li>🔊 lit les consignes et les critères à voix haute. Touche une image pour l’agrandir.</li>
</ul>`},
{t:'Me filmer, objectif, enchaînement',html:`<ul>
<li><b>🎥 Me filmer et me comparer</b> (sur la page d’un niveau) : un camarade te filme, puis ta vidéo s’affiche à côté du modèle, au ralenti. Elle n’est <b>pas enregistrée</b> : elle disparaît quand tu quittes la page.</li>
<li><b>🎯 Mon objectif du jour</b> : touche-le sur le niveau que tu travailles aujourd’hui ; il s’affiche en haut de ta fiche et le professeur le voit.</li>
<li><b>🧩 Mon enchaînement</b> : assemble tes éléments validés et des éléments de liaison, dans l’ordre que tu veux (↑ ↓).</li>
<li><b>🔄 Rotation</b> : si le professeur a lancé une rotation, indique votre numéro de groupe ; la fiche affiche l’atelier où aller et le temps restant.</li>
</ul>`},
{t:'Fin du cours : envoyer',html:`<ol>
<li>Onglet <b>Envoyer</b> : <span class="bouton">▦ Montrer le QR au prof</span>, qui le scanne. Ou <span class="bouton">📄 Enregistrer le fichier</span> puis déposez-le dans le Nuage (lien donné par le professeur).</li>
<li><span class="bouton">🔒 Fermer</span> en haut pour verrouiller le carnet.</li>
</ol><p class="astuce">Code oublié ? Touchez votre groupe, puis <b>Code oublié ?</b> : un QR s’affiche, le professeur le scanne et vous redonne votre code. (Possible dès que le groupe a scanné le QR du jour puis tapé son code une fois.) Sinon : créez un nouveau groupe et choisissez vos noms dans la liste ; les niveaux déjà reçus par le professeur reviennent avec le QR du jour.</p>`},
{t:'Changer de téléphone ou de tablette',html:`<ol>
<li>Sur l’<b>ancien</b> téléphone : ouvrez le carnet → onglet <b>Groupe</b> → <span class="bouton">Transférer vers un autre téléphone</span>. Un QR code s’affiche.</li>
<li>Sur le <b>nouveau</b> téléphone : Accueil → <span class="bouton">📲 Reprendre un carnet</span> → <span class="bouton">📷 Scanner le QR</span>, puis tapez votre code secret habituel.</li>
<li>Quand le carnet s’affiche sur le nouveau téléphone : sur l’ancien, touchez <span class="bouton">C’est transféré : retirer d’ici</span>. Ensuite, travaillez seulement sur le nouveau.</li>
</ol><p class="astuce">Pas de caméra ou QR trop gros ? <span class="bouton">📄 Fichier (secours)</span> : envoyez le fichier au nouveau téléphone (AirDrop, Bluetooth, message), puis <b>Reprendre un carnet → Choisir le fichier</b>. Le fichier est chiffré : sans votre code, il ne s’ouvre pas.</p>`},
{t:'Nouvelle version, hors ligne, démo',html:`<ul>
<li>Un bandeau jaune « Nouvelle version » : touche <span class="bouton">Mettre à jour</span> (le carnet est enregistré avant).</li>
<li>Sans Wi-Fi, l’appli fonctionne. Pour voir les vidéos au gymnase sans Wi-Fi : Accueil → <b>Réglages : vidéos hors ligne</b> → <span class="bouton">⬇ Garder</span> sur les ateliers que tu travailles (le poids est affiché), avec le Wi-Fi. <span class="bouton">Effacer les vidéos du téléphone</span> libère la place.</li>
<li><span class="bouton">Essayer l’appli (démo)</span> sur l’accueil : un groupe fictif pour tout essayer, rien n’est enregistré (le bouton « Démo : simuler le prof » remplace l’iPad du professeur).</li>
</ul>`},
{t:'Apprendre en groupe',html:`<ul><li>Volet <b>👥 Où en est le groupe</b> : la meilleure lettre de chacun dans chaque atelier (pleine = validée par le professeur, contour = validée par un camarade). Touchez un nom pour le choisir, sans quitter Apprendre. Le triangle replie le volet.</li>
<li>Dans un atelier, sous chaque niveau : les prénoms (abrégés) de ceux qui l’ont validé.</li></ul>`},
{t:'Mon personnage',html:`<ul><li>Sur <b>Ma fiche</b>, chaque élève a son personnage gymnaste. Bouton <span class="bouton">Changer de personnage</span> pour en choisir un autre.</li>
<li><b>Un nouveau personnage tous les 3 niveaux validés</b> (par un camarade ou par le professeur). 12 personnages en tout.</li>
<li><b>Ton personnage grandit</b> avec ton meilleur niveau validé par le professeur : A–B petit, C–D plus grand avec sa figure (ATR, roue, saut), E–F grand et habile (salto, vrille, saut écart).</li>
<li>Ton choix part avec l’envoi : le professeur voit ton personnage.</li></ul>`}

]},
{id:'prof',titre:'Professeur',chapitres:[
{t:'Avant le premier cours',html:`<ol>
<li>Outil prof → Réglages : importez la liste Pronote.</li>
<li>Au début de chaque cours, affichez le <b>QR du jour</b> (outil prof → ▦ QR du jour) : chaque groupe le scanne en ouvrant son carnet. Il apporte aussi la liste de la classe et votre code. Si une tablette ne lit pas le QR : « Code du professeur », vous tapez votre code. Sans QR reçu, la tablette vous demande de choisir votre code la première fois (prenez celui de l’outil prof).</li>
<li>Si le gymnase n’a pas de Wi-Fi : demandez aux élèves, la veille et avec le Wi-Fi, de garder les vidéos des ateliers du jour (Accueil → Réglages : vidéos hors ligne ; 2 à 20 Mo par atelier, 87 Mo en tout).</li>
</ol>`},
{t:'Sur la tablette d’un groupe',html:`<ul>
<li><b>Validation P</b> : l’élève touche « Montrer au professeur » ; dans votre outil, À valider → <span class="bouton">📷 Valider un élève</span>, scannez, validez, puis montrez votre réponse à l’élève. Même chemin pour « Le professeur ouvre ce niveau ». Aucun code n’est tapé sur les téléphones.</li>
<li>Le QR du jour porte aussi vos validations P : refaites-le scanner pour que les P donnés dans l’outil prof apparaissent sur les tablettes.</li>
<li>Barres asymétriques : cachées tant que vous ne les activez pas pour la classe (outil prof → Réglages).</li>
</ul>`}
]}
]};
