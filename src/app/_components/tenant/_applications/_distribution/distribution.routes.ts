import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';

const MENU: MenuItem[] = [
  { section: 'Général',                label: 'Tableau de bord',        icon: 'dashboard',       route: 'tableau-de-bord' },
  { section: 'Achat',                  label: 'Fournisseurs',            icon: 'business',        route: 'fournisseurs' },
  {                                     label: 'Dépôts',                  icon: 'warehouse',       route: 'depots' },
  {                                     label: 'Commandes fournisseur',   icon: 'shopping_cart',   route: 'commandes-f' },
  {                                     label: 'Livraisons fournisseur',  icon: 'inventory',       route: 'livraisons-f' },
  { section: 'Contrats & Tarification', label: 'Contrats clients',        icon: 'handshake',       route: 'contrats' },
  {                                     label: 'Tarifs & Grilles',        icon: 'price_change',    route: 'tarifs' },
  {                                     label: 'Prix spéciaux',           icon: 'local_offer',     route: 'prix-speciaux' },
  { section: 'Vente en gros',          label: 'Clients pro',             icon: 'domain',          route: 'clients-pro' },
  {                                     label: 'Commandes client',        icon: 'receipt',         route: 'commandes-c' },
  {                                     label: 'Livraisons client',       icon: 'local_shipping',  route: 'livraisons-c' },
  { section: 'Bons & Cartes',          label: 'Bons carburant',          icon: 'receipt_long',    route: 'bons-carburant' },
  {                                     label: 'Cartes professionnelles', icon: 'credit_card',     route: 'cartes-pro' },
  { section: 'Logistique',             label: 'Citernes & Parc',         icon: 'airport_shuttle', route: 'citernes' },
  {                                     label: 'Missions',                icon: 'route',           route: 'missions' },
  { section: 'Maintenance',            label: 'Entretiens',              icon: 'build',           route: 'entretiens' },
  {                                     label: 'Pannes & Réparations',    icon: 'car_crash',       route: 'pannes' },
  { section: 'Rapports',               label: 'Rapports',                icon: 'bar_chart',       route: 'rapports' },
];

const DIST_COLOR = '#f57c00';

const DIST_STATS_GLOBAL = [
  { label: 'Volume livré ce mois', value: '2,4 M L',    icon: 'water_drop',    color: DIST_COLOR, trend: '+8% vs N-1', trendUp: true },
  { label: "CA mensuel",           value: '28,8 Mrd GNF', icon: 'payments',    color: '#1976d2', trend: '+6% vs N-1', trendUp: true },
  { label: 'Commandes en cours',   value: '8',           icon: 'receipt',       color: '#10b981' },
  { label: 'Citernes actives',     value: '12',          icon: 'airport_shuttle', color: '#f97316' },
];

const DASHBOARD_DATA: ListPageData = {
  title: 'Tableau de bord Distribution',
  icon: 'dashboard',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Nouvelle commande', icon: 'add',           primary: true },
    { label: 'Planifier mission', icon: 'route' },
    { label: 'Rapport du jour',   icon: 'bar_chart' },
  ],
  columns: [
    { key: 'date',    header: 'Date', type: 'date' as const },
    { key: 'client',  header: 'Client' },
    { key: 'produit', header: 'Produit' },
    { key: 'volume',  header: 'Volume (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'montant', header: 'Montant (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',  header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { date: '26/07/2026', client: 'Guinée Alumina Corp',    produit: 'Gasoil',  volume: '200 000', montant: '2 380 000 000', statut: 'Livré' },
    { date: '26/07/2026', client: 'SMB Winning',            produit: 'Gasoil',  volume: '150 000', montant: '1 785 000 000', statut: 'En cours' },
    { date: '25/07/2026', client: 'COBAG',                  produit: 'Super',   volume: '80 000',  montant: '1 000 000 000', statut: 'Livré' },
    { date: '25/07/2026', client: 'Port Autonome Conakry',  produit: 'Gasoil',  volume: '120 000', montant: '1 428 000 000', statut: 'Livré' },
    { date: '24/07/2026', client: 'Sotelgui SA',            produit: 'Gasoil',  volume: '60 000',  montant: '714 000 000',  statut: 'Livré' },
    { date: '24/07/2026', client: 'FRIGUIA Aluminium',      produit: 'Gasoil',  volume: '180 000', montant: '2 142 000 000', statut: 'Livré' },
    { date: '23/07/2026', client: 'Orange Guinée',          produit: 'Super',   volume: '50 000',  montant: '625 000 000',  statut: 'Livré' },
    { date: '23/07/2026', client: 'NTA Mining SA',          produit: 'Gasoil',  volume: '250 000', montant: '2 975 000 000', statut: 'Livré' },
    { date: '22/07/2026', client: 'Ciment Guinée CILU',     produit: 'Gasoil',  volume: '100 000', montant: '1 190 000 000', statut: 'Livré' },
    { date: '22/07/2026', client: 'Guinée Power',           produit: 'Gasoil',  volume: '300 000', montant: '3 570 000 000', statut: 'En cours' },
  ],
};

const FOURNISSEURS_DATA: ListPageData = {
  title: 'Gestion des fournisseurs',
  icon: 'business',
  color: DIST_COLOR,
  stats: [
    { label: 'Fournisseurs', value: '8',       icon: 'business',       color: DIST_COLOR },
    { label: 'Actifs',       value: '6',       icon: 'check_circle',   color: '#10b981' },
    { label: 'Volume mensuel acheté', value: '3,2 M L', icon: 'water_drop', color: '#1976d2' },
    { label: 'Délai moyen', value: '3,2 jours', icon: 'schedule',      color: '#f59e0b' },
  ],
  actions: [
    { label: 'Ajouter fournisseur', icon: 'add', primary: true },
    { label: 'Exporter',            icon: 'download' },
  ],
  columns: [
    { key: 'fournisseur',  header: 'Fournisseur' },
    { key: 'contact',      header: 'Contact' },
    { key: 'telephone',    header: 'Téléphone' },
    { key: 'produits',     header: 'Produits' },
    { key: 'volumeMensuel', header: 'Vol. mensuel (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'delaiMoyen',   header: 'Délai moyen' },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { fournisseur: 'SOCO Guinée',         contact: 'Mamadou Kouyaté',  telephone: '+224 622 10 20 30', produits: 'Super, Gasoil', volumeMensuel: '1 200 000', delaiMoyen: '2 jours', statut: 'Actif' },
    { fournisseur: 'Petro-Guinea SA',     contact: 'Ibrahima Condé',   telephone: '+224 655 30 40 50', produits: 'Gasoil, Pétrole', volumeMensuel: '800 000',  delaiMoyen: '3 jours', statut: 'Actif' },
    { fournisseur: 'ENCO Distribution',   contact: 'Alpha Soumah',     telephone: '+224 664 50 60 70', produits: 'Lubrifiants',   volumeMensuel: '120 000',  delaiMoyen: '5 jours', statut: 'Actif' },
    { fournisseur: 'Importation directe', contact: 'Fatoumata Guilavogui', telephone: '+224 621 70 80 90', produits: 'Gasoil', volumeMensuel: '600 000', delaiMoyen: '14 jours', statut: 'Actif' },
    { fournisseur: 'TotalEnergies Gn',   contact: 'Thierno Barry',    telephone: '+224 628 90 01 11', produits: 'Lubrifiants',   volumeMensuel: '80 000',   delaiMoyen: '4 jours', statut: 'Actif' },
    { fournisseur: 'Shell Guinée',        contact: 'Aissatou Bah',     telephone: '+224 662 11 22 33', produits: 'Super, Gasoil', volumeMensuel: '400 000',  delaiMoyen: '3 jours', statut: 'Inactif' },
  ],
};

const DEPOTS_DATA: ListPageData = {
  title: 'Dépôts de stockage',
  icon: 'warehouse',
  color: DIST_COLOR,
  stats: [
    { label: 'Dépôts', value: '4',      icon: 'warehouse',    color: DIST_COLOR },
    { label: 'Capacité totale', value: '8 M L', icon: 'water_drop', color: '#1976d2' },
    { label: 'Stock actuel',  value: '5,2 M L', icon: 'propane_tank', color: '#10b981', trend: '65% rempli', trendUp: true },
    { label: 'Alertes',       value: '1', icon: 'warning',     color: '#ef4444' },
  ],
  actions: [
    { label: 'Nouveau dépôt', icon: 'add_location', primary: true },
    { label: 'Inventaire',    icon: 'inventory' },
  ],
  columns: [
    { key: 'depot',       header: 'Dépôt' },
    { key: 'localisation', header: 'Localisation' },
    { key: 'capacite',    header: 'Capacité (m³)', align: 'right' as const, type: 'amount' as const },
    { key: 'stockActuel', header: 'Stock actuel (m³)', align: 'right' as const, type: 'amount' as const },
    { key: 'produits',    header: 'Produits' },
    { key: 'responsable', header: 'Responsable' },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { depot: 'Dépôt principal Conakry', localisation: 'Conakry — Port',   capacite: '4 000', stockActuel: '2 840', produits: 'Super, Gasoil, Pétrole', responsable: 'Ousmane Diallo',  statut: 'Actif' },
    { depot: 'Dépôt Labé',              localisation: 'Labé — Zone ind.', capacite: '1 500', stockActuel: '980',   produits: 'Super, Gasoil',         responsable: 'Thierno Sylla',   statut: 'Actif' },
    { depot: 'Dépôt Kankan',            localisation: 'Kankan — Centre',  capacite: '1 200', stockActuel: '820',   produits: 'Gasoil',                 responsable: 'Abdoulaye Condé', statut: 'Actif' },
    { depot: 'Dépôt Nzérékoré',         localisation: 'Nzérékoré — Sud', capacite: '1 300', stockActuel: '560',   produits: 'Super, Gasoil',         responsable: 'Kadiatou Kouyaté', statut: 'En cours' },
  ],
};

const COMMANDES_F_DATA: ListPageData = {
  title: 'Bons de commande fournisseur',
  icon: 'shopping_cart',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Nouveau BDC',  icon: 'add',      primary: true },
    { label: 'Valider',      icon: 'check' },
    { label: 'Exporter',     icon: 'download' },
  ],
  columns: [
    { key: 'numBdc',       header: 'N° BDC' },
    { key: 'fournisseur',  header: 'Fournisseur' },
    { key: 'produit',      header: 'Produit' },
    { key: 'volume',       header: 'Volume (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'prixUnit',     header: 'Prix unit. (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'montant',      header: 'Montant (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'dateLivraison', header: 'Date livraison', type: 'date' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numBdc: 'BDC-2026-045', fournisseur: 'SOCO Guinée',     produit: 'Gasoil', volume: '400 000', prixUnit: '10 800', montant: '4 320 000 000', dateLivraison: '28/07/2026', statut: 'Confirmé' },
    { numBdc: 'BDC-2026-044', fournisseur: 'Petro-Guinea',    produit: 'Super',  volume: '200 000', prixUnit: '11 200', montant: '2 240 000 000', dateLivraison: '27/07/2026', statut: 'En cours' },
    { numBdc: 'BDC-2026-043', fournisseur: 'SOCO Guinée',     produit: 'Gasoil', volume: '600 000', prixUnit: '10 800', montant: '6 480 000 000', dateLivraison: '25/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-042', fournisseur: 'Petro-Guinea',    produit: 'Pétrole', volume: '100 000', prixUnit: '8 500', montant: '850 000 000', dateLivraison: '22/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-041', fournisseur: 'ENCO Distribution', produit: 'Lubrifiants', volume: '20 000', prixUnit: '28 000', montant: '560 000 000', dateLivraison: '20/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-040', fournisseur: 'SOCO Guinée',     produit: 'Super',  volume: '200 000', prixUnit: '11 200', montant: '2 240 000 000', dateLivraison: '18/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-039', fournisseur: 'Importation directe', produit: 'Gasoil', volume: '500 000', prixUnit: '10 500', montant: '5 250 000 000', dateLivraison: '15/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-038', fournisseur: 'Petro-Guinea',    produit: 'Gasoil', volume: '300 000', prixUnit: '10 800', montant: '3 240 000 000', dateLivraison: '12/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-037', fournisseur: 'TotalEnergies',   produit: 'Lubrifiants', volume: '15 000', prixUnit: '28 000', montant: '420 000 000', dateLivraison: '10/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-036', fournisseur: 'SOCO Guinée',     produit: 'Gasoil', volume: '400 000', prixUnit: '10 600', montant: '4 240 000 000', dateLivraison: '08/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-035', fournisseur: 'Petro-Guinea',    produit: 'Super',  volume: '180 000', prixUnit: '11 000', montant: '1 980 000 000', dateLivraison: '05/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-034', fournisseur: 'SOCO Guinée',     produit: 'Gasoil', volume: '350 000', prixUnit: '10 600', montant: '3 710 000 000', dateLivraison: '03/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-033', fournisseur: 'Importation directe', produit: 'Gasoil', volume: '400 000', prixUnit: '10 400', montant: '4 160 000 000', dateLivraison: '01/07/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-032', fournisseur: 'ENCO Distribution', produit: 'Lubrifiants', volume: '18 000', prixUnit: '27 500', montant: '495 000 000', dateLivraison: '28/06/2026', statut: 'Livré' },
    { numBdc: 'BDC-2026-031', fournisseur: 'SOCO Guinée',     produit: 'Super',  volume: '250 000', prixUnit: '11 000', montant: '2 750 000 000', dateLivraison: '25/06/2026', statut: 'Livré' },
  ],
};

const LIVRAISONS_F_DATA: ListPageData = {
  title: 'Réceptions fournisseur',
  icon: 'inventory',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Réceptionner', icon: 'add', primary: true },
    { label: 'Valider réception', icon: 'check' },
  ],
  columns: [
    { key: 'numBr',          header: 'N° BR' },
    { key: 'fournisseur',    header: 'Fournisseur' },
    { key: 'date',           header: 'Date', type: 'date' as const },
    { key: 'produit',        header: 'Produit' },
    { key: 'volumeCommande', header: 'Vol. commandé (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'volumeRecu',     header: 'Vol. reçu (L)',     align: 'right' as const, type: 'amount' as const },
    { key: 'citerne',        header: 'Citerne' },
    { key: 'statut',         header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numBr: 'BR-2026-043', fournisseur: 'SOCO Guinée',     date: '25/07/2026', produit: 'Gasoil', volumeCommande: '600 000', volumeRecu: '598 400', citerne: 'CI-2026-043', statut: 'Validé' },
    { numBr: 'BR-2026-042', fournisseur: 'Petro-Guinea',    date: '22/07/2026', produit: 'Pétrole', volumeCommande: '100 000', volumeRecu: '100 000', citerne: 'CI-2026-042', statut: 'Validé' },
    { numBr: 'BR-2026-041', fournisseur: 'ENCO Distribution', date: '20/07/2026', produit: 'Lubrifiants', volumeCommande: '20 000', volumeRecu: '20 000', citerne: 'CI-2026-041', statut: 'Validé' },
    { numBr: 'BR-2026-040', fournisseur: 'SOCO Guinée',     date: '18/07/2026', produit: 'Super',  volumeCommande: '200 000', volumeRecu: '199 800', citerne: 'CI-2026-040', statut: 'Validé' },
    { numBr: 'BR-2026-039', fournisseur: 'Importation directe', date: '15/07/2026', produit: 'Gasoil', volumeCommande: '500 000', volumeRecu: '497 200', citerne: 'CI-2026-039', statut: 'Validé' },
  ],
};

const CONTRATS_DATA: ListPageData = {
  title: 'Contrats clients',
  icon: 'handshake',
  color: DIST_COLOR,
  stats: [
    { label: 'Contrats actifs', value: '28', icon: 'handshake',   color: DIST_COLOR },
    { label: 'Volume mensuel',  value: '2,4 M L', icon: 'water_drop', color: '#1976d2' },
    { label: 'CA contractuel',  value: '28,8 Mrd GNF', icon: 'payments', color: '#10b981' },
    { label: 'Expirent < 30j',  value: '4',  icon: 'warning',     color: '#f59e0b' },
  ],
  actions: [
    { label: 'Nouveau contrat', icon: 'add', primary: true },
    { label: 'Renouveler',      icon: 'refresh' },
    { label: 'Exporter',        icon: 'download' },
  ],
  columns: [
    { key: 'numContrat',   header: 'N° Contrat' },
    { key: 'client',       header: 'Client' },
    { key: 'type',         header: 'Type', type: 'badge' as const },
    { key: 'produit',      header: 'Produit' },
    { key: 'volumeMensuel', header: 'Vol. mensuel (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'prixNegocie',  header: 'Prix négocié (GNF/L)', align: 'right' as const, type: 'amount' as const },
    { key: 'debut',        header: 'Début', type: 'date' as const },
    { key: 'fin',          header: 'Fin', type: 'date' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numContrat: 'CTR-2026-001', client: 'Guinée Alumina Corp',   type: 'Annuel',    produit: 'Gasoil', volumeMensuel: '600 000', prixNegocie: '11 700', debut: '01/01/2026', fin: '31/12/2026', statut: 'Actif' },
    { numContrat: 'CTR-2026-002', client: 'SMB Winning',           type: 'Annuel',    produit: 'Gasoil', volumeMensuel: '450 000', prixNegocie: '11 600', debut: '01/01/2026', fin: '31/12/2026', statut: 'Actif' },
    { numContrat: 'CTR-2026-003', client: 'FRIGUIA Aluminium',     type: 'Semestriel', produit: 'Gasoil', volumeMensuel: '540 000', prixNegocie: '11 750', debut: '01/07/2026', fin: '31/12/2026', statut: 'Actif' },
    { numContrat: 'CTR-2026-004', client: 'COBAG',                 type: 'Trimestriel', produit: 'Super', volumeMensuel: '240 000', prixNegocie: '12 200', debut: '01/07/2026', fin: '30/09/2026', statut: 'Actif' },
    { numContrat: 'CTR-2026-005', client: 'Guinée Power',          type: 'Annuel',    produit: 'Gasoil', volumeMensuel: '900 000', prixNegocie: '11 500', debut: '01/01/2026', fin: '31/12/2026', statut: 'Actif' },
    { numContrat: 'CTR-2025-018', client: 'Port Autonome',         type: 'Annuel',    produit: 'Gasoil', volumeMensuel: '360 000', prixNegocie: '11 650', debut: '01/01/2025', fin: '31/08/2026', statut: 'En attente' },
  ],
};

const TARIFS_DATA: ListPageData = {
  title: 'Tarifs & Grilles tarifaires',
  icon: 'price_change',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Nouveau tarif', icon: 'add', primary: true },
    { label: 'Valider grille', icon: 'check' },
  ],
  columns: [
    { key: 'produit',     header: 'Produit' },
    { key: 'clientType',  header: 'Type client', type: 'badge' as const },
    { key: 'prixHT',      header: 'Prix HT (GNF/L)', align: 'right' as const, type: 'amount' as const },
    { key: 'tva',         header: 'TVA (GNF/L)',     align: 'right' as const, type: 'amount' as const },
    { key: 'prixTTC',     header: 'Prix TTC (GNF/L)', align: 'right' as const, type: 'amount' as const },
    { key: 'unite',       header: 'Unité' },
    { key: 'applicableDes', header: 'Applicable dès', type: 'date' as const },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { produit: 'Super sans plomb', clientType: 'Standard',    prixHT: '10 593', tva: '1 907', prixTTC: '12 500', unite: 'Litre', applicableDes: '01/07/2026', statut: 'Actif' },
    { produit: 'Super sans plomb', clientType: 'Pro (>10m³)', prixHT: '10 339', tva: '1 861', prixTTC: '12 200', unite: 'Litre', applicableDes: '01/07/2026', statut: 'Actif' },
    { produit: 'Gasoil',           clientType: 'Standard',    prixHT: '10 085', tva: '1 815', prixTTC: '11 900', unite: 'Litre', applicableDes: '01/07/2026', statut: 'Actif' },
    { produit: 'Gasoil',           clientType: 'Pro (>50m³)', prixHT: '9 915',  tva: '1 785', prixTTC: '11 700', unite: 'Litre', applicableDes: '01/07/2026', statut: 'Actif' },
    { produit: 'Pétrole lampant',  clientType: 'Standard',    prixHT: '7 797',  tva: '1 403', prixTTC: '9 200',  unite: 'Litre', applicableDes: '01/07/2026', statut: 'Actif' },
    { produit: 'Lubrifiants',      clientType: 'Standard',    prixHT: '29 661', tva: '5 339', prixTTC: '35 000', unite: 'Litre', applicableDes: '01/07/2026', statut: 'Actif' },
  ],
};

const PRIX_SPECIAUX_DATA: ListPageData = {
  title: 'Prix spéciaux clients',
  icon: 'local_offer',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Accorder prix spécial', icon: 'local_offer', primary: true },
    { label: 'Exporter',              icon: 'download' },
  ],
  columns: [
    { key: 'client',       header: 'Client' },
    { key: 'produit',      header: 'Produit' },
    { key: 'prixStandard', header: 'Prix standard (GNF/L)', align: 'right' as const, type: 'amount' as const },
    { key: 'prixNegocie',  header: 'Prix négocié (GNF/L)', align: 'right' as const, type: 'amount' as const },
    { key: 'remise',       header: 'Remise', align: 'center' as const },
    { key: 'validite',     header: 'Validité', type: 'date' as const },
    { key: 'approuvePar',  header: 'Approuvé par' },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { client: 'Guinée Alumina Corp', produit: 'Gasoil', prixStandard: '11 900', prixNegocie: '11 500', remise: '3,4%', validite: '31/12/2026', approuvePar: 'Mamadou Diallo', statut: 'Actif' },
    { client: 'SMB Winning',         produit: 'Gasoil', prixStandard: '11 900', prixNegocie: '11 600', remise: '2,5%', validite: '31/12/2026', approuvePar: 'Mamadou Diallo', statut: 'Actif' },
    { client: 'Guinée Power',        produit: 'Gasoil', prixStandard: '11 900', prixNegocie: '11 400', remise: '4,2%', validite: '31/12/2026', approuvePar: 'Mamadou Diallo', statut: 'Actif' },
    { client: 'FRIGUIA Aluminium',   produit: 'Gasoil', prixStandard: '11 900', prixNegocie: '11 700', remise: '1,7%', validite: '31/12/2026', approuvePar: 'Ibrahima Barry', statut: 'Actif' },
    { client: 'NTA Mining SA',       produit: 'Gasoil', prixStandard: '11 900', prixNegocie: '11 650', remise: '2,1%', validite: '30/09/2026', approuvePar: 'Ibrahima Barry', statut: 'En attente' },
  ],
};

const CLIENTS_PRO_DATA: ListPageData = {
  title: 'Clients professionnels',
  icon: 'domain',
  color: DIST_COLOR,
  stats: [
    { label: 'Clients pro',    value: '34',          icon: 'domain',    color: DIST_COLOR },
    { label: 'Vol. mensuel',   value: '2,4 M L',    icon: 'water_drop', color: '#1976d2' },
    { label: 'CA mensuel',     value: '28,8 Mrd GNF', icon: 'payments', color: '#10b981' },
    { label: 'Contrats actifs', value: '28',         icon: 'handshake', color: '#f97316' },
  ],
  actions: [
    { label: 'Nouveau client pro', icon: 'domain_add', primary: true },
    { label: 'Exporter',           icon: 'download' },
  ],
  columns: [
    { key: 'entreprise',   header: 'Entreprise' },
    { key: 'contact',      header: 'Contact' },
    { key: 'telephone',    header: 'Téléphone' },
    { key: 'volumeMensuel', header: 'Vol. mensuel (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'contrat',      header: 'Contrat' },
    { key: 'solde',        header: 'Solde dû (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { entreprise: 'Guinée Alumina Corp',  contact: 'Thierno Kouyaté',    telephone: '+224 628 11 00 22', volumeMensuel: '600 000', contrat: 'CTR-2026-001', solde: '0',          statut: 'Actif' },
    { entreprise: 'SMB Winning',          contact: 'Kadiatou Guilavogui', telephone: '+224 621 66 77 88', volumeMensuel: '450 000', contrat: 'CTR-2026-002', solde: '58 400 000', statut: 'Actif' },
    { entreprise: 'Guinée Power',         contact: 'Ousmane Soumah',     telephone: '+224 664 22 33 44', volumeMensuel: '900 000', contrat: 'CTR-2026-005', solde: '0',          statut: 'Actif' },
    { entreprise: 'FRIGUIA Aluminium',    contact: 'Mariama Condé',      telephone: '+224 655 44 55 66', volumeMensuel: '540 000', contrat: 'CTR-2026-003', solde: '0',          statut: 'Actif' },
    { entreprise: 'COBAG',               contact: 'Alpha Barry',         telephone: '+224 622 55 66 77', volumeMensuel: '240 000', contrat: 'CTR-2026-004', solde: '45 200 000', statut: 'Actif' },
    { entreprise: 'NTA Mining SA',        contact: 'Ibrahima Touré',     telephone: '+224 628 77 88 99', volumeMensuel: '750 000', contrat: 'CTR-2025-015', solde: '0',          statut: 'Actif' },
    { entreprise: 'Port Autonome Conakry', contact: 'Fatoumata Sylla',   telephone: '+224 662 33 44 55', volumeMensuel: '360 000', contrat: 'CTR-2025-018', solde: '14 280 000', statut: 'En attente' },
    { entreprise: 'Ciment Guinée CILU',   contact: 'Abdoulaye Bah',      telephone: '+224 664 88 99 00', volumeMensuel: '300 000', contrat: 'CTR-2026-006', solde: '0',          statut: 'Actif' },
  ],
};

const COMMANDES_C_DATA: ListPageData = {
  title: 'Bons de commande client',
  icon: 'receipt',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Nouvelle commande', icon: 'add',      primary: true },
    { label: 'Valider',           icon: 'check' },
    { label: 'Exporter',          icon: 'download' },
  ],
  columns: [
    { key: 'numBdc',       header: 'N° BDC' },
    { key: 'client',       header: 'Client' },
    { key: 'produit',      header: 'Produit' },
    { key: 'volume',       header: 'Volume (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'prixUnit',     header: 'Prix unit. (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'montant',      header: 'Montant (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'dateLivraison', header: 'Livraison', type: 'date' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numBdc: 'CDC-2026-089', client: 'Guinée Alumina Corp',  produit: 'Gasoil', volume: '200 000', prixUnit: '11 500', montant: '2 300 000 000', dateLivraison: '28/07/2026', statut: 'Confirmé' },
    { numBdc: 'CDC-2026-088', client: 'SMB Winning',          produit: 'Gasoil', volume: '150 000', prixUnit: '11 600', montant: '1 740 000 000', dateLivraison: '27/07/2026', statut: 'En cours' },
    { numBdc: 'CDC-2026-087', client: 'Guinée Power',         produit: 'Gasoil', volume: '300 000', prixUnit: '11 400', montant: '3 420 000 000', dateLivraison: '28/07/2026', statut: 'Confirmé' },
    { numBdc: 'CDC-2026-086', client: 'FRIGUIA Aluminium',    produit: 'Gasoil', volume: '180 000', prixUnit: '11 700', montant: '2 106 000 000', dateLivraison: '26/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-085', client: 'COBAG',                produit: 'Super',  volume: '80 000',  prixUnit: '12 200', montant: '976 000 000',  dateLivraison: '25/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-084', client: 'NTA Mining SA',        produit: 'Gasoil', volume: '250 000', prixUnit: '11 650', montant: '2 912 500 000', dateLivraison: '24/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-083', client: 'Port Autonome',        produit: 'Gasoil', volume: '120 000', prixUnit: '11 700', montant: '1 404 000 000', dateLivraison: '23/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-082', client: 'Ciment Guinée',        produit: 'Gasoil', volume: '100 000', prixUnit: '11 900', montant: '1 190 000 000', dateLivraison: '22/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-081', client: 'Guinée Alumina Corp',  produit: 'Gasoil', volume: '200 000', prixUnit: '11 500', montant: '2 300 000 000', dateLivraison: '21/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-080', client: 'SMB Winning',          produit: 'Gasoil', volume: '150 000', prixUnit: '11 600', montant: '1 740 000 000', dateLivraison: '20/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-079', client: 'Guinée Power',         produit: 'Gasoil', volume: '300 000', prixUnit: '11 400', montant: '3 420 000 000', dateLivraison: '19/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-078', client: 'Orange Guinée',        produit: 'Super',  volume: '50 000',  prixUnit: '12 200', montant: '610 000 000',  dateLivraison: '18/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-077', client: 'Sotelgui SA',          produit: 'Gasoil', volume: '60 000',  prixUnit: '11 700', montant: '702 000 000',  dateLivraison: '17/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-076', client: 'FRIGUIA Aluminium',    produit: 'Gasoil', volume: '180 000', prixUnit: '11 700', montant: '2 106 000 000', dateLivraison: '16/07/2026', statut: 'Livré' },
    { numBdc: 'CDC-2026-075', client: 'Guinée Alumina Corp',  produit: 'Gasoil', volume: '200 000', prixUnit: '11 500', montant: '2 300 000 000', dateLivraison: '15/07/2026', statut: 'Livré' },
  ],
};

const LIVRAISONS_C_DATA: ListPageData = {
  title: 'Livraisons client',
  icon: 'local_shipping',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Créer bon de livraison', icon: 'add', primary: true },
    { label: 'Valider livraison',       icon: 'check' },
  ],
  columns: [
    { key: 'numBl',       header: 'N° BL' },
    { key: 'client',      header: 'Client' },
    { key: 'date',        header: 'Date', type: 'date' as const },
    { key: 'chauffeur',   header: 'Chauffeur' },
    { key: 'citerne',     header: 'Citerne' },
    { key: 'volumeLivre', header: 'Vol. livré (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'signature',   header: 'Signature' },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numBl: 'BL-2026-086', client: 'FRIGUIA Aluminium',   date: '26/07/2026', chauffeur: 'Abdoulaye Condé', citerne: 'C-05 (60m³)',  volumeLivre: '180 000', signature: 'Reçu', statut: 'Livré' },
    { numBl: 'BL-2026-085', client: 'COBAG',               date: '25/07/2026', chauffeur: 'Thierno Diallo',  citerne: 'C-03 (40m³)',  volumeLivre: '80 000',  signature: 'Reçu', statut: 'Livré' },
    { numBl: 'BL-2026-084', client: 'NTA Mining SA',       date: '24/07/2026', chauffeur: 'Alpha Kouyaté',  citerne: 'C-08 (60m³)',  volumeLivre: '250 000', signature: 'Reçu', statut: 'Livré' },
    { numBl: 'BL-2026-083', client: 'Port Autonome',       date: '23/07/2026', chauffeur: 'Abdoulaye Condé', citerne: 'C-02 (40m³)', volumeLivre: '120 000', signature: 'Reçu', statut: 'Livré' },
    { numBl: 'BL-2026-082', client: 'Ciment Guinée',       date: '22/07/2026', chauffeur: 'Ousmane Barry',  citerne: 'C-07 (40m³)',  volumeLivre: '100 000', signature: 'Reçu', statut: 'Livré' },
    { numBl: 'BL-2026-089', client: 'Guinée Alumina Corp', date: '28/07/2026', chauffeur: 'Thierno Diallo', citerne: 'C-01 (60m³)',  volumeLivre: '200 000', signature: '—',    statut: 'En cours' },
    { numBl: 'BL-2026-090', client: 'Guinée Power',        date: '28/07/2026', chauffeur: 'Alpha Kouyaté', citerne: 'C-06 (60m³)',  volumeLivre: '300 000', signature: '—',    statut: 'En cours' },
  ],
};

const BONS_CARBURANT_DATA: ListPageData = {
  title: 'Bons carburant distribution',
  icon: 'receipt_long',
  color: DIST_COLOR,
  stats: [
    { label: 'Bons actifs',     value: '142', icon: 'receipt_long',         color: DIST_COLOR },
    { label: 'Valeur totale',   value: '4,8 Mrd GNF', icon: 'payments',     color: '#1976d2' },
    { label: 'Utilisés ce mois', value: '89', icon: 'check',                color: '#10b981' },
    { label: 'Expirés',         value: '12',  icon: 'timer_off',            color: '#ef4444' },
  ],
  actions: [
    { label: 'Émettre bons', icon: 'add', primary: true },
    { label: 'Valider',      icon: 'check' },
    { label: 'Exporter',     icon: 'download' },
  ],
  columns: [
    { key: 'numBon',     header: 'N° Bon' },
    { key: 'societe',    header: 'Société' },
    { key: 'produit',    header: 'Produit' },
    { key: 'volumeAutorise', header: 'Vol. autorisé (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'utilise',    header: 'Utilisé (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'emisLe',     header: 'Émis le', type: 'date' as const },
    { key: 'expireLe',   header: 'Expire le', type: 'date' as const },
    { key: 'statut',     header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numBon: 'BON-D-142', societe: 'Guinée Alumina Corp',  produit: 'Gasoil', volumeAutorise: '200 000', utilise: '140 000', emisLe: '01/07/2026', expireLe: '31/07/2026', statut: 'En cours' },
    { numBon: 'BON-D-141', societe: 'SMB Winning',          produit: 'Gasoil', volumeAutorise: '150 000', utilise: '150 000', emisLe: '01/07/2026', expireLe: '31/07/2026', statut: 'Validé' },
    { numBon: 'BON-D-140', societe: 'Guinée Power',         produit: 'Gasoil', volumeAutorise: '300 000', utilise: '210 000', emisLe: '01/07/2026', expireLe: '31/07/2026', statut: 'En cours' },
    { numBon: 'BON-D-139', societe: 'COBAG',                produit: 'Super',  volumeAutorise: '80 000',  utilise: '80 000',  emisLe: '01/07/2026', expireLe: '31/07/2026', statut: 'Validé' },
    { numBon: 'BON-D-138', societe: 'Orange Guinée',        produit: 'Super',  volumeAutorise: '50 000',  utilise: '48 200',  emisLe: '01/07/2026', expireLe: '31/07/2026', statut: 'En cours' },
  ],
};

const CARTES_PRO_DATA: ListPageData = {
  title: 'Cartes professionnelles',
  icon: 'credit_card',
  color: DIST_COLOR,
  stats: [
    { label: 'Cartes actives', value: '68',         icon: 'credit_card', color: DIST_COLOR },
    { label: 'Plafond mensuel', value: '2,4 Mrd GNF', icon: 'account_balance_wallet', color: '#1976d2' },
    { label: 'Consommé ce mois', value: '1,8 Mrd GNF', icon: 'payments', color: '#f97316' },
    { label: 'Solde restant',   value: '600 M GNF', icon: 'savings',    color: '#10b981' },
  ],
  actions: [
    { label: 'Nouvelle carte', icon: 'add_card', primary: true },
    { label: 'Recharger',      icon: 'refresh' },
  ],
  columns: [
    { key: 'numCarte',     header: 'N° Carte' },
    { key: 'titulaire',    header: 'Titulaire' },
    { key: 'societe',      header: 'Société' },
    { key: 'plafondMensuel', header: 'Plafond mensuel (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'consomme',     header: 'Consommé (GNF)',  align: 'right' as const, type: 'amount' as const },
    { key: 'solde',        header: 'Solde (GNF)',     align: 'right' as const, type: 'amount' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { numCarte: 'CPRO-001', titulaire: 'Thierno Kouyaté',    societe: 'Guinée Alumina Corp',  plafondMensuel: '240 000 000', consomme: '168 000 000', solde: '72 000 000',  statut: 'Actif' },
    { numCarte: 'CPRO-002', titulaire: 'Kadiatou Guilavogui', societe: 'SMB Winning',          plafondMensuel: '180 000 000', consomme: '180 000 000', solde: '0',           statut: 'Annulé' },
    { numCarte: 'CPRO-003', titulaire: 'Ousmane Soumah',     societe: 'Guinée Power',         plafondMensuel: '360 000 000', consomme: '245 000 000', solde: '115 000 000', statut: 'Actif' },
    { numCarte: 'CPRO-004', titulaire: 'Mariama Condé',      societe: 'FRIGUIA Aluminium',    plafondMensuel: '216 000 000', consomme: '148 000 000', solde: '68 000 000',  statut: 'Actif' },
    { numCarte: 'CPRO-005', titulaire: 'Alpha Barry',        societe: 'COBAG',                plafondMensuel: '96 000 000',  consomme: '96 000 000',  solde: '0',           statut: 'Annulé' },
  ],
};

const CITERNES_DATA: ListPageData = {
  title: 'Citernes & Parc auto',
  icon: 'airport_shuttle',
  color: DIST_COLOR,
  stats: [
    { label: 'Citernes totales', value: '15', icon: 'airport_shuttle', color: DIST_COLOR },
    { label: 'Disponibles',      value: '8',  icon: 'check_circle',    color: '#10b981' },
    { label: 'En mission',       value: '5',  icon: 'route',           color: '#f97316' },
    { label: 'Maintenance',      value: '2',  icon: 'build',           color: '#ef4444' },
  ],
  actions: [
    { label: 'Ajouter citerne', icon: 'add', primary: true },
    { label: 'Planifier mission', icon: 'route' },
  ],
  columns: [
    { key: 'numCiterne', header: 'N° Citerne' },
    { key: 'immat',      header: 'Immatriculation' },
    { key: 'chauffeur',  header: 'Chauffeur' },
    { key: 'capacite',   header: 'Capacité (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'produit',    header: 'Produit' },
    { key: 'statut',     header: 'Statut', type: 'status' as const },
    { key: 'kmTotal',    header: 'Km total', align: 'right' as const, type: 'amount' as const },
  ],
  rows: [
    { numCiterne: 'C-01', immat: 'RC 1245 A',  chauffeur: 'Thierno Diallo',   capacite: '60 000', produit: 'Gasoil', statut: 'En cours', kmTotal: '284 500' },
    { numCiterne: 'C-02', immat: 'RC 2348 B',  chauffeur: 'Abdoulaye Condé',  capacite: '40 000', produit: 'Super',  statut: 'Actif',     kmTotal: '198 200' },
    { numCiterne: 'C-03', immat: 'RC 3412 C',  chauffeur: 'Thierno Diallo',   capacite: '40 000', produit: 'Gasoil', statut: 'Actif',     kmTotal: '312 800' },
    { numCiterne: 'C-04', immat: 'RC 4521 D',  chauffeur: 'Ousmane Barry',    capacite: '60 000', produit: 'Gasoil', statut: 'Actif',     kmTotal: '156 400' },
    { numCiterne: 'C-05', immat: 'RC 5634 E',  chauffeur: 'Abdoulaye Condé',  capacite: '60 000', produit: 'Gasoil', statut: 'En cours', kmTotal: '245 600' },
    { numCiterne: 'C-06', immat: 'RC 6745 F',  chauffeur: 'Alpha Kouyaté',    capacite: '60 000', produit: 'Gasoil', statut: 'En cours', kmTotal: '189 300' },
    { numCiterne: 'C-07', immat: 'RC 7856 G',  chauffeur: 'Ousmane Barry',    capacite: '40 000', produit: 'Super',  statut: 'Actif',     kmTotal: '278 100' },
    { numCiterne: 'C-08', immat: 'RC 8967 H',  chauffeur: 'Alpha Kouyaté',    capacite: '60 000', produit: 'Gasoil', statut: 'En cours', kmTotal: '134 700' },
    { numCiterne: 'C-09', immat: 'RC 9078 I',  chauffeur: '—',                capacite: '40 000', produit: 'Gasoil', statut: 'Actif',     kmTotal: '356 200' },
    { numCiterne: 'C-10', immat: 'RC 1189 J',  chauffeur: '—',                capacite: '60 000', produit: 'Gasoil', statut: 'Annulé',    kmTotal: '412 800' },
  ],
};

const MISSIONS_DATA: ListPageData = {
  title: 'Missions de livraison',
  icon: 'route',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Créer mission', icon: 'add', primary: true },
    { label: 'Carte temps réel', icon: 'map' },
  ],
  columns: [
    { key: 'mission',    header: 'Mission' },
    { key: 'citerne',    header: 'Citerne' },
    { key: 'chauffeur',  header: 'Chauffeur' },
    { key: 'client',     header: 'Client' },
    { key: 'volume',     header: 'Volume (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'depart',     header: 'Départ', type: 'date' as const },
    { key: 'arrivee',    header: 'Arrivée estimée', type: 'date' as const },
    { key: 'statut',     header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { mission: 'MSN-2026-089', citerne: 'C-01', chauffeur: 'Thierno Diallo',   client: 'Guinée Alumina Corp',  volume: '200 000', depart: '26/07 08:00', arrivee: '26/07 12:00', statut: 'En cours' },
    { mission: 'MSN-2026-090', citerne: 'C-06', chauffeur: 'Alpha Kouyaté',    client: 'Guinée Power',         volume: '300 000', depart: '26/07 09:00', arrivee: '26/07 14:00', statut: 'En cours' },
    { mission: 'MSN-2026-088', citerne: 'C-05', chauffeur: 'Abdoulaye Condé',  client: 'FRIGUIA Aluminium',    volume: '180 000', depart: '25/07 07:00', arrivee: '25/07 11:00', statut: 'Livré' },
    { mission: 'MSN-2026-087', citerne: 'C-08', chauffeur: 'Alpha Kouyaté',    client: 'NTA Mining SA',        volume: '250 000', depart: '24/07 06:00', arrivee: '24/07 16:00', statut: 'Livré' },
    { mission: 'MSN-2026-086', citerne: 'C-02', chauffeur: 'Abdoulaye Condé',  client: 'Port Autonome',        volume: '120 000', depart: '23/07 08:00', arrivee: '23/07 11:00', statut: 'Livré' },
  ],
};

const ENTRETIENS_DATA: ListPageData = {
  title: 'Entretiens & maintenance préventive',
  icon: 'build',
  color: DIST_COLOR,
  stats: [
    { label: 'Entretiens ce mois', value: '12', icon: 'build',         color: DIST_COLOR },
    { label: 'Coût total',         value: '28 M GNF', icon: 'payments', color: '#1976d2' },
    { label: 'À planifier',        value: '4',  icon: 'event',        color: '#f59e0b' },
    { label: 'Véhicules en révision', value: '2', icon: 'car_repair', color: '#ef4444' },
  ],
  actions: [
    { label: 'Planifier entretien', icon: 'event', primary: true },
    { label: 'Rapport maintenance', icon: 'bar_chart' },
  ],
  columns: [
    { key: 'vehicule',     header: 'Véhicule' },
    { key: 'typeEntretien', header: 'Type entretien', type: 'badge' as const },
    { key: 'date',         header: 'Date', type: 'date' as const },
    { key: 'km',           header: 'Km', align: 'right' as const, type: 'amount' as const },
    { key: 'cout',         header: 'Coût (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'garage',       header: 'Garage' },
    { key: 'prochain',     header: 'Prochain entretien', type: 'date' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { vehicule: 'C-01 (RC 1245 A)',  typeEntretien: 'Vidange',     date: '20/07/2026', km: '284 500', cout: '1 800 000', garage: 'Mécanique Conakry', prochain: '20/10/2026', statut: 'Validé' },
    { vehicule: 'C-03 (RC 3412 C)',  typeEntretien: 'Révision 50k', date: '15/07/2026', km: '312 800', cout: '8 500 000', garage: 'AutoServ SA',     prochain: '15/01/2027', statut: 'Validé' },
    { vehicule: 'C-07 (RC 7856 G)',  typeEntretien: 'Vidange',     date: '10/07/2026', km: '278 100', cout: '2 000 000', garage: 'Mécanique Conakry', prochain: '10/10/2026', statut: 'Validé' },
    { vehicule: 'C-09 (RC 9078 I)',  typeEntretien: 'Pneumatiques', date: '05/07/2026', km: '356 200', cout: '12 400 000', garage: 'Pneus Guinée',   prochain: '05/07/2027', statut: 'Validé' },
    { vehicule: 'C-04 (RC 4521 D)',  typeEntretien: 'Vidange',     date: '01/07/2026', km: '156 400', cout: '1 600 000', garage: 'AutoServ SA',       prochain: '01/10/2026', statut: 'Validé' },
  ],
};

const PANNES_DATA: ListPageData = {
  title: 'Pannes & réparations',
  icon: 'car_crash',
  color: DIST_COLOR,
  stats: [
    { label: 'Pannes en cours',   value: '2',       icon: 'car_crash', color: '#ef4444' },
    { label: 'Immobilisées',      value: '2',       icon: 'do_not_disturb', color: '#ef4444' },
    { label: 'Réparées ce mois',  value: '5',       icon: 'check',     color: '#10b981' },
    { label: 'Coût total',        value: '18,4 M GNF', icon: 'payments', color: '#f97316' },
  ],
  actions: [
    { label: 'Déclarer panne', icon: 'report', primary: true, warn: true },
    { label: 'Exporter',       icon: 'download' },
  ],
  columns: [
    { key: 'date',         header: 'Date', type: 'date' as const },
    { key: 'vehicule',     header: 'Véhicule' },
    { key: 'panne',        header: 'Description panne' },
    { key: 'immobiliseDes', header: 'Immobilisé depuis' },
    { key: 'garage',       header: 'Garage' },
    { key: 'coutEstime',   header: 'Coût estimé (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',       header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { date: '24/07/2026', vehicule: 'C-10 (RC 1189 J)', panne: 'Casse moteur',          immobiliseDes: '24/07/2026', garage: 'AutoServ SA',     coutEstime: '8 500 000', statut: 'En cours' },
    { date: '22/07/2026', vehicule: 'C-11 (RC 2290 K)', panne: 'Fuite circuit hydraulique', immobiliseDes: '22/07/2026', garage: 'TechAuto Guinée', coutEstime: '3 200 000', statut: 'En cours' },
    { date: '18/07/2026', vehicule: 'C-05 (RC 5634 E)', panne: 'Pneu éclaté en mission', immobiliseDes: '18/07/2026', garage: 'Pneus Guinée',    coutEstime: '1 800 000', statut: 'Validé' },
    { date: '12/07/2026', vehicule: 'C-09 (RC 9078 I)', panne: 'Batterie défaillante',   immobiliseDes: '12/07/2026', garage: 'Électro Auto',    coutEstime: '2 400 000', statut: 'Validé' },
    { date: '05/07/2026', vehicule: 'C-03 (RC 3412 C)', panne: 'Frein avant défectueux', immobiliseDes: '05/07/2026', garage: 'AutoServ SA',     coutEstime: '2 500 000', statut: 'Validé' },
  ],
};

const RAPPORTS_DIST_DATA: ListPageData = {
  title: 'Rapports distribution',
  icon: 'bar_chart',
  color: DIST_COLOR,
  stats: DIST_STATS_GLOBAL,
  actions: [
    { label: 'Générer rapport', icon: 'add', primary: true },
    { label: 'Exporter tout',   icon: 'download' },
  ],
  columns: [
    { key: 'rapport',  header: 'Rapport' },
    { key: 'type',     header: 'Type', type: 'badge' as const },
    { key: 'periode',  header: 'Période' },
    { key: 'genereLe', header: 'Généré le', type: 'date' as const },
    { key: 'statut',   header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { rapport: 'Rapport livraisons juillet',   type: 'Mensuel',     periode: 'Juil. 2026',  genereLe: '26/07/2026', statut: 'En cours' },
    { rapport: 'Analyse clients pro S29',      type: 'Hebdomadaire', periode: 'S29 - 2026', genereLe: '20/07/2026', statut: 'Validé' },
    { rapport: 'Rapport maintenance parc',     type: 'Mensuel',     periode: 'Juil. 2026',  genereLe: '01/07/2026', statut: 'En cours' },
    { rapport: 'Performance commerciale juin', type: 'Mensuel',     periode: 'Juin 2026',   genereLe: '01/07/2026', statut: 'Validé' },
    { rapport: 'Analyse rentabilité S1 2026',  type: 'Semestriel',  periode: 'S1 - 2026',   genereLe: '01/07/2026', statut: 'Validé' },
  ],
};

const DIST_DASH: DashboardPageData = {
  title: 'Tableau de bord Distribution', icon: 'local_shipping', color: '#f57c00', period: 'Juillet 2026',
  kpis: [
    { label: 'Volume livré (mois)',   value: '2,4 M L',       icon: 'water_drop',       color: '#f57c00', trend: '+8% vs N-1',  trendUp: true  },
    { label: 'CA mensuel',            value: '28,8 Mrd GNF',  icon: 'payments',          color: '#1976d2', trend: '+6% vs N-1',  trendUp: true  },
    { label: 'Commandes en cours',    value: '8',             icon: 'receipt',           color: '#10b981', subvalue: '2 confirmées aujourd\'hui' },
    { label: 'Citernes actives',      value: '12 / 15',       icon: 'airport_shuttle',   color: '#f97316', subvalue: '2 en maintenance, 2 en panne' },
  ],
  chart: {
    title: 'Volume livré par client ce mois (L)',
    icon: 'leaderboard',
    bars: [
      { label: 'Guinée Power',         pct: 95, displayVal: '900 000 L', color: '#f57c00', sub: 'CTR-2026-005 • Gasoil' },
      { label: 'Guinée Alumina Corp',  pct: 63, displayVal: '600 000 L', color: '#ef4444', sub: 'CTR-2026-001 • Gasoil' },
      { label: 'FRIGUIA Aluminium',    pct: 57, displayVal: '540 000 L', color: '#7c3aed', sub: 'CTR-2026-003 • Gasoil' },
      { label: 'NTA Mining SA',        pct: 47, displayVal: '450 000 L', color: '#10b981'                              },
      { label: 'SMB Winning',          pct: 32, displayVal: '300 000 L', color: '#3b82f6'                              },
      { label: 'Port Autonome',        pct: 25, displayVal: '240 000 L', color: '#6366f1'                              },
      { label: 'COBAG',                pct: 19, displayVal: '180 000 L', color: '#14b8a6'                              },
      { label: 'Orange Guinée',        pct:  8, displayVal: '80 000 L',  color: '#64748b'                              },
    ],
  },
  gauges: {
    title: 'Niveaux de stock — Dépôts',
    icon: 'warehouse',
    items: [
      { label: 'Dépôt Conakry  (4 000 m³)',   pct: 71, display: '2 840 m³', max: '4 000 m³', color: '#10b981' },
      { label: 'Dépôt Labé     (1 500 m³)',   pct: 65, display: '980 m³',   max: '1 500 m³', color: '#f57c00' },
      { label: 'Dépôt Kankan   (1 200 m³)',   pct: 68, display: '820 m³',   max: '1 200 m³', color: '#3b82f6' },
      { label: 'Dépôt Nzérékoré (1 300 m³)', pct: 43, display: '560 m³',   max: '1 300 m³', color: '#7c3aed' },
    ],
  },
  activity: {
    title: 'Livraisons & événements récents',
    icon: 'local_shipping',
    events: [
      { time: 'Auj. 09:00',  title: 'Guinée Alumina Corp — En route',  sub: '200 000 L Gasoil • BL-2026-089 • Citerne C-01', type: 'info',    icon: 'local_shipping' },
      { time: 'Auj. 09:00',  title: 'Guinée Power — En route',         sub: '300 000 L Gasoil • BL-2026-090 • Citerne C-06', type: 'info',    icon: 'local_shipping' },
      { time: 'Hier 14:00',  title: 'FRIGUIA Aluminium — Livré ✓',    sub: '180 000 L Gasoil • BL-2026-086 • Confirmé',     type: 'success', icon: 'check_circle'   },
      { time: 'Hier 10:00',  title: 'COBAG — Livré ✓',                sub: '80 000 L Super • BL-2026-085',                  type: 'success', icon: 'check_circle'   },
      { time: '24/07',       title: 'Citerne C-10 — Panne moteur ⚠', sub: 'Hors service • AutoServ SA • Coût : 8,5 M GNF', type: 'error',   icon: 'car_crash'      },
      { time: '26/07 08:00', title: 'BDC-2026-045 confirmé',          sub: '400 000 L Gasoil • SOCO • Livraison 28/07',     type: 'success', icon: 'receipt_long'   },
    ],
  },
  status: {
    title: 'État du parc & des opérations',
    icon: 'verified',
    items: [
      { label: 'Citernes disponibles',  value: '8 / 15',  icon: 'airport_shuttle', type: 'success' },
      { label: 'Missions en cours',     value: '2',       icon: 'route',           type: 'info'    },
      { label: 'En maintenance',        value: '2',       icon: 'build',           type: 'warning' },
      { label: 'En panne',              value: '2',       icon: 'car_crash',       type: 'error'   },
      { label: 'Contrats actifs',       value: '28',      icon: 'handshake',       type: 'success' },
      { label: 'Dépôts opérationnels',  value: '4',       icon: 'warehouse',       type: 'success' },
    ],
  },
};

export const distributionRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO, useValue: { name: 'Distribution', icon: 'local_shipping', color: '#f57c00' } },
    ],
    children: [
      { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord', component: DashboardPageComponent, title: 'Distribution — Tableau de bord', data: DIST_DASH },
      { path: 'fournisseurs',    component: AppListPageComponent, title: 'Fournisseurs',          data: FOURNISSEURS_DATA },
      { path: 'depots',          component: AppListPageComponent, title: 'Dépôts',                data: DEPOTS_DATA },
      { path: 'commandes-f',     component: AppListPageComponent, title: 'Commandes fournisseur', data: COMMANDES_F_DATA },
      { path: 'livraisons-f',    component: AppListPageComponent, title: 'Livraisons fournisseur', data: LIVRAISONS_F_DATA },
      { path: 'contrats',        component: AppListPageComponent, title: 'Contrats clients',      data: CONTRATS_DATA },
      { path: 'tarifs',          component: AppListPageComponent, title: 'Tarifs & Grilles',      data: TARIFS_DATA },
      { path: 'prix-speciaux',   component: AppListPageComponent, title: 'Prix spéciaux',         data: PRIX_SPECIAUX_DATA },
      { path: 'clients-pro',     component: AppListPageComponent, title: 'Clients pro',           data: CLIENTS_PRO_DATA },
      { path: 'commandes-c',     component: AppListPageComponent, title: 'Commandes client',      data: COMMANDES_C_DATA },
      { path: 'livraisons-c',    component: AppListPageComponent, title: 'Livraisons client',     data: LIVRAISONS_C_DATA },
      { path: 'bons-carburant',  component: AppListPageComponent, title: 'Bons carburant',        data: BONS_CARBURANT_DATA },
      { path: 'cartes-pro',      component: AppListPageComponent, title: 'Cartes professionnelles', data: CARTES_PRO_DATA },
      { path: 'citernes',        component: AppListPageComponent, title: 'Citernes',              data: CITERNES_DATA },
      { path: 'missions',        component: AppListPageComponent, title: 'Missions',              data: MISSIONS_DATA },
      { path: 'entretiens',      component: AppListPageComponent, title: 'Entretiens',            data: ENTRETIENS_DATA },
      { path: 'pannes',          component: AppListPageComponent, title: 'Pannes',                data: PANNES_DATA },
      { path: 'rapports',        component: AppListPageComponent, title: 'Rapports',              data: RAPPORTS_DIST_DATA },
      { path: '**',              component: AppListPageComponent, title: 'Page introuvable',      data: { title: 'Page introuvable', icon: 'search_off', color: '#64748b', stats: [], actions: [], columns: [], rows: [] } as ListPageData },
    ],
  },
];
