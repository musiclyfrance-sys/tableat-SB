# TABLEAT — Le playbook

Ce document = la source de vérité du fonctionnement. Avant chaque correction
de bug, on relit les règles et on teste les scénarios clés.

---

## 1. Les 5 règles d'or

Ce sont les règles qui doivent **toujours** être vraies. Si l'une est cassée,
c'est un bug — quelle que soit la manière dont ça arrive.

| # | Règle |
|---|---|
| **R1** | Une table affichée "Libre" = personne n'est à table **ET** aucune addition impayée |
| **R2** | Un client voit le bouton "Payer l'addition" tant qu'il a au moins un plat non payé dans sa session |
| **R3** | La cuisine voit un plat tant qu'il n'est pas encore marqué "Servi" par le serveur (peu importe le paiement) |
| **R4** | La vue Serveur "Cash à encaisser" affiche **uniquement** les plats non réglés (jamais les plats déjà payés par carte) |
| **R5** | Quand un client paye, les autres clients à la même table **ne perdent jamais** l'accès à leurs plats ni à leur propre bouton "Payer" |
| **R6** | Pourboire carte : intégré dans l'app (5/10/20/libre), s'ajoute au paiement, redistribué équitablement entre serveurs |
| **R7** | Pourboire cash : **jamais dans l'app**. Le client le donne directement au serveur, c'est pour lui personnellement |
| **R8** | Le **manager est le seul à confirmer le cash encaissé** (depuis le panneau de la table dans le plan de salle). La Vue Serveur affiche l'info en lecture seule. |
| **R9** | En cuisine, **chaque plat a son propre statut** (confirmed / preparing / ready). Le statut de la commande = min des statuts de ses plats. Quand un plat passe "Prête", il déclenche une alerte serveur **pour ce plat uniquement** — les autres peuvent rester en prépa. |
| **R10** | Les choix de personnalisation du client (cuisson, accompagnement, extras, etc.) sont **affichés sous chaque plat** dans toutes les vues restaurant (cuisine, serveur, panneau manager) et figés au moment de la commande (snapshot des noms et prix). |

---

## 2. Les 4 statuts de table (ce que le manager voit)

| Statut | Ce que ça veut dire | Ce que le manager peut faire |
|---|---|---|
| ⬜ **Libre** | Table vide, prête pour de nouveaux clients | Rien (table propre) |
| 🟢 **Commande en cours** | Cuisine en train de préparer | Rien (attendre) |
| 🟠 **Servi** | Plats à table, addition pas encore réglée | Attendre paiement **ou** libérer manuellement |
| 🔴 **Cash à encaisser** | Client a demandé le serveur pour payer en cash | Encaisser + confirmer dans la vue Serveur |

---

## 3. Les 12 scénarios de test

**Utilisation** : après chaque déploiement, on teste ces 10 cas dans l'ordre.
Si l'un casse → on sait exactement où chercher.

| # | Scénario | Côté client (téléphone) | Côté restaurant (dashboard) |
|---|---|---|---|
| **S1** | 1 client, commande, mangé, payé par **carte** | Menu → Paiement → "Paiement confirmé, à bientôt !" | Libre → Commande en cours → Servi → Libre |
| **S2** | 1 client, commande, mangé, payé en **cash** | Menu → "Le serveur arrive" → Confirmation | Libre → Commande en cours → Servi → Cash à encaisser → Libre |
| **S3** | 2 clients, chacun paye sa part par **carte** | Les 2 voient leur propre "Paiement confirmé" séparément | Libre → Commande → Servi (1er paye, 2e reste) → Libre (2e paye) |
| **S4** | 2 clients, A paye **toute l'addition** par carte | A : "Paiement confirmé". B : bannière verte "Régalé par A ! 🎉" | Libre → Commande → Servi → Libre (quand tout livré) |
| **S5** | 2 clients, A paye sa part **cash**, B paye sa part **carte** | Chacun sa confirmation séparément | Libre → Commande → Servi → Cash (A) → Servi (A payé, B reste) → Libre (B paye) |
| **S6** | 1 client paye par **carte AVANT** d'être servi | Paiement → "Paiement confirmé, restez à table on vous apporte ça" → Confirmation finale quand livré | Libre → Commande → Libre (quand cuisine livre le dernier plat) |
| **S7** | 1 client paye en **cash AVANT** d'être servi | Appel serveur → Manager confirme → "Paiement confirmé, restez à table" → Confirmation finale quand livré | Libre → Commande → Cash à encaisser → Commande (manager a encaissé, cuisine continue) → Libre |
| **S8** | Manager **libère la table** manuellement (client parti sans payer) | Session expirée → retour à l'accueil automatique (3 secondes max) | Table passe Libre, addition impayée notée en "Pertes" dans l'historique |
| **S9** | Cuisine marque un plat **"Épuisé"** pendant le service | Le plat disparaît du menu en temps réel | Bouton "Épuisé" dans Menu côté manager |
| **S10** | **2 clients même commande** (1 téléphone), A paye son plat carte, B veut payer son plat cash | A : "Régalé !" sur son plat, B : bouton "Payer" toujours visible pour son plat | Serveur voit uniquement le plat de B (pas celui de A déjà payé) avec le bon montant |
| **S11** | 1 client commande une **entrecôte avec cuisson "Saignant" + accompagnement "Frites"** (plat avec groupes de choix) | Picker s'ouvre au "+" → sélection cuisson (requis) + accompagnement → ajout au panier → modifiers affichés dans le panier | Cuisine voit `↳ Cuisson : Saignant` et `↳ Accompagnement : Frites` sous le plat. Serveur idem dans l'alerte "ready". OrderPanel manager idem. |
| **S12** | **2 clients même commande**, chacun commande la **même entrecôte mais avec une cuisson différente** (1 Saignant, 1 Bien cuit) | Panier affiche **2 lignes distinctes** (même plat, mais lineId différents) — chacune avec son badge de cuisson | Cuisine affiche les 2 plats séparément avec la bonne cuisson. Serveur idem. Le paiement split affiche les 2 lignes indépendamment. |

---

## 4. Ce que le client voit à chaque étape

| Étape | Écran | Ce qui s'affiche |
|---|---|---|
| Scan QR | Accueil | Logo restaurant, langue (FR/AR/EN), bouton "Commander" |
| Première fois | Identification | Prénom + email |
| Menu | Catégories + plats | Photos HD, prix, panier, bouton "Appeler le serveur" en haut |
| Commande envoyée | Overlay animé 2s | "Commande envoyée ! 🎉" puis retour au menu avec bannière suivi |
| Suivi dans le menu | Bannière colorée en haut du menu | En attente → En préparation → Prêt à servir (disparaît quand livré) |
| Prêt à payer | Bannière orange | "Prêt à payer ? Cliquez pour régler votre addition" |
| Payeur autre | Bannière verte | "Addition réglée ! Merci à [Prénom] ! 🎉" |
| Paiement | Vue Paiement | Récap, mode (carte/cash), pourboire (5/10/20/libre), bouton payer |
| Confirmé (cash) | Écran d'attente | "Le serveur arrive !" jusqu'à confirmation |
| Confirmé avant livraison | Suivi après paiement | "Paiement confirmé, restez à table on vous apporte ça" |
| Confirmé après livraison | Confirmation finale | "Paiement confirmé, à bientôt" + avis Google |

---

## 5. Ce que chaque vue restaurant voit

### Vue Manager
- Plan de salle temps réel avec statuts couleur
- Clic sur une table → panneau droit avec les sessions + commandes + bouton "Libérer"
- Commandes (historique + actives)
- Menu (gérer plats, prix, disponibilité)
- Analytics
- Paramètres restaurant

### Vue Serveur (épurée, mobile)
- Alertes en liste :
  - 🔔 Appel serveur (client a cliqué "Appeler")
  - 🍽️ **Plats prêts à servir** (par plat — voir R9) — affiche le nom et les choix de personnalisation (cuisson, etc.) sous chaque plat
  - 💵 Cash à encaisser (**uniquement le montant réellement à régler** — lecture seule, voir R8)
- Bouton "Pris en charge" / "Servi" avec annulation 8s
- ⚠️ **Plus de bouton "Cash encaissé" côté serveur** — seulement le manager peut confirmer (depuis le plan de salle)

### Vue Cuisine (tablette fixe)
- **1 carte par table** (refonte avril 2026, règle R9) — chaque plat a son propre statut et son propre bouton d'avancement
- Chaque plat passe indépendamment : À préparer → En prépa → Prête
- Les choix de personnalisation du client (cuisson, accompagnement…) sont affichés **sous le nom du plat** pour que le chef sache exactement quoi cuisiner
- Quand un plat passe "Prête" → alerte automatique dans Vue Serveur (uniquement pour ce plat)
- Les plats **ne disparaissent pas** tant qu'ils ne sont pas livrés (même si la commande est déjà payée)

---

## 6. Personnalisation des plats (groupes de choix)

Les plats peuvent avoir **0 à N groupes de choix** que le client sélectionne
avant d'ajouter le plat au panier. Retours terrain qui ont guidé le design :

- **Entrecôte** → groupe "Cuisson" (single, requis) : Saignant, À point, Bien cuit
- **Burger** → groupe "Accompagnement" (single, requis) : Frites (+0), Patate douce (+10 MAD)
- **Pizza** → groupe "Extras" (multi, max 3) : Champignons +5, Olives +5, Fromage +10

### Règles
- Un groupe peut être `single` (radio) ou `multi` (checkboxes)
- Un groupe peut être **requis** (le client doit choisir) ou optionnel
- Pour `multi` : on peut définir `min_select` et `max_select`
- Chaque option a un `price_delta` (peut être 0, positif, ou négatif pour un rabais)
- Les options peuvent être désactivées individuellement (rupture d'un ingrédient par exemple)

### Côté client
- Un plat **sans** groupe → ajout direct au panier au clic sur "+"
- Un plat **avec** groupes → picker s'ouvre, le client choisit, valide → ligne panier créée
- Deux plats identiques mais avec des choix différents → **2 lignes de panier distinctes** (voir S12)

### Côté restaurant
- Le manager configure les groupes depuis le drawer "Modifier le plat" → bouton "Personnalisation du plat"
- Les choix du client sont affichés dans toutes les vues opérationnelles (cuisine, serveur, panneau manager)
- À la commande, un **snapshot** des noms et prix est figé dans `order_item_modifiers` — modifier un groupe après coup ne change PAS l'historique

---

## 7. Méthode de travail pour éviter les régressions

1. **Avant chaque fix**, je liste explicitement les scénarios impactés.
   Exemple : *"Ce fix touche S3, S5 et S10. Voici ce qui se passe dans chaque cas..."*

2. **Après chaque déploiement**, tu testes dans cet ordre :
   - S1 (le flow le plus simple)
   - Le scénario directement concerné par le fix
   - S3 et S4 (les cas multi-personnes, les plus fragiles)
   - S10 (le cas "même commande, paiements séparés")

3. **Si un bug apparaît**, on l'ajoute comme scénario S11, S12, etc.
   Pour qu'il soit retesté à chaque prochain fix.

4. **Si une règle d'or est cassée**, c'est prioritaire absolu.
   Tout le reste peut attendre.

---

*Dernière mise à jour : 22 avril 2026 — refonte avril 2026 (règles R8/R9/R10 + scénarios S11/S12 : cash manager-only, status par plat, personnalisation).*
