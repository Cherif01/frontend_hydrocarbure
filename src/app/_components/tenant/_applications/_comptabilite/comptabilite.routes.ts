import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';

const MENU: MenuItem[] = [
  { section: 'Général',              label: 'Tableau de bord',   icon: 'dashboard',       route: 'tableau-de-bord' },
  { section: 'Comptabilité',         label: 'Exercices',          icon: 'event_note',      route: 'exercices' },
  {                                   label: 'Plan comptable',    icon: 'account_tree',    route: 'plan-comptable' },
  {                                   label: 'Journaux',          icon: 'menu_book',       route: 'journaux' },
  {                                   label: 'Écritures',         icon: 'edit_note',       route: 'ecritures' },
  {                                   label: 'Grand livre',       icon: 'import_contacts', route: 'grand-livre' },
  {                                   label: 'Balance',           icon: 'balance',         route: 'balance' },
  { section: 'Facturation',          label: 'Factures',           icon: 'receipt_long',    route: 'factures' },
  {                                   label: 'Dépenses',          icon: 'payments',        route: 'depenses' },
  { section: 'Contrôle de gestion',  label: 'Charges & Produits', icon: 'analytics',       route: 'charges' },
  {                                   label: 'Centres de coût',   icon: 'store',           route: 'centres-cout' },
  {                                   label: 'Analyse budgétaire', icon: 'bar_chart',      route: 'analyse-budget' },
  { section: 'Rapports',             label: 'États financiers',   icon: 'description',    route: 'etats' },
];

const COMPTA_STATS = [
  { label: "Chiffre d'affaires",  value: '2,4 Mrd GNF', icon: 'trending_up',      color: '#1976d2', trend: '+8% vs N-1', trendUp: true },
  { label: 'Charges totales',     value: '1,8 Mrd GNF', icon: 'trending_down',    color: '#ef4444', trend: '-3% vs N-1', trendUp: false },
  { label: 'Résultat net',        value: '600 M GNF',   icon: 'account_balance',  color: '#10b981', trend: '+15% vs N-1', trendUp: true },
  { label: 'Factures impayées',   value: '12',           icon: 'receipt_long',     color: '#f59e0b' },
];

const DASHBOARD_DATA: ListPageData = {
  title: 'Tableau de bord Comptabilité',
  icon: 'dashboard',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Nouvelle écriture', icon: 'add', primary: true },
    { label: 'Exporter',          icon: 'download' },
    { label: 'Clôturer période',  icon: 'lock' },
  ],
  columns: [
    { key: 'libelle', header: 'Libellé' },
    { key: 'compte',  header: 'Compte' },
    { key: 'debit',   header: 'Débit (GNF)',  align: 'right' as const, type: 'amount' as const },
    { key: 'credit',  header: 'Crédit (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'date',    header: 'Date',         type: 'date' as const },
    { key: 'journal', header: 'Journal',      type: 'badge' as const },
    { key: 'statut',  header: 'Statut',       type: 'status' as const },
  ],
  rows: [
    { libelle: 'Ventes carburant — Station Conakry', compte: '701000', debit: '0',           credit: '185 400 000', date: '26/07/2026', journal: 'VTE', statut: 'Validé' },
    { libelle: 'Achat gasoil — Fournisseur SOCO',    compte: '601100', debit: '120 000 000', credit: '0',           date: '25/07/2026', journal: 'ACH', statut: 'Validé' },
    { libelle: 'Salaires juillet 2026',               compte: '641100', debit: '42 800 000',  credit: '0',           date: '25/07/2026', journal: 'OD',  statut: 'Validé' },
    { libelle: 'Règlement facture CLI-2026-089',      compte: '411000', debit: '0',           credit: '68 000 000',  date: '24/07/2026', journal: 'BQ',  statut: 'Validé' },
    { libelle: 'Ventes station Labé',                 compte: '701000', debit: '0',           credit: '95 200 000',  date: '24/07/2026', journal: 'VTE', statut: 'Validé' },
    { libelle: 'Charges locatives Q3',                compte: '613100', debit: '18 000 000',  credit: '0',           date: '23/07/2026', journal: 'OD',  statut: 'Validé' },
    { libelle: 'TVA collectée juillet',               compte: '445710', debit: '0',           credit: '45 600 000',  date: '22/07/2026', journal: 'OD',  statut: 'En attente' },
    { libelle: 'Achat lubrifiant — Import direct',   compte: '601300', debit: '28 500 000',  credit: '0',           date: '21/07/2026', journal: 'ACH', statut: 'Validé' },
    { libelle: 'Remboursement avance Diallo',         compte: '641200', debit: '2 500 000',   credit: '0',           date: '20/07/2026', journal: 'BQ',  statut: 'Validé' },
    { libelle: 'Dotation amortissement juillet',      compte: '681100', debit: '8 400 000',   credit: '0',           date: '19/07/2026', journal: 'OD',  statut: 'Validé' },
  ],
};

const EXERCICES_DATA: ListPageData = {
  title: 'Exercices comptables',
  icon: 'event_note',
  color: '#1976d2',
  stats: [
    { label: 'Exercices total', value: '3',    icon: 'event_note',    color: '#1976d2' },
    { label: 'En cours',        value: '1',    icon: 'lock_open',     color: '#10b981' },
    { label: 'Clôturés',        value: '2',    icon: 'lock',          color: '#64748b' },
    { label: 'Écritures total', value: '3 247', icon: 'edit_note',    color: '#f97316' },
  ],
  actions: [
    { label: 'Nouvel exercice', icon: 'add', primary: true },
    { label: 'Clôturer',        icon: 'lock', warn: true },
  ],
  columns: [
    { key: 'exercice',    header: 'Exercice' },
    { key: 'periode',     header: 'Période' },
    { key: 'nbEcritures', header: 'Nb écritures', align: 'center' as const },
    { key: 'totalDebit',  header: 'Total débit (GNF)',  align: 'right' as const, type: 'amount' as const },
    { key: 'totalCredit', header: 'Total crédit (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { exercice: 'Exercice 2026', periode: '01/01/2026 — 31/12/2026', nbEcritures: 1247, totalDebit: '4 820 000 000', totalCredit: '4 820 000 000', statut: 'En cours' },
    { exercice: 'Exercice 2025', periode: '01/01/2025 — 31/12/2025', nbEcritures: 1284, totalDebit: '8 640 000 000', totalCredit: '8 640 000 000', statut: 'Clôturé' },
    { exercice: 'Exercice 2024', periode: '01/01/2024 — 31/12/2024', nbEcritures: 716,  totalDebit: '5 120 000 000', totalCredit: '5 120 000 000', statut: 'Clôturé' },
  ],
};

const PLAN_COMPTABLE_DATA: ListPageData = {
  title: 'Plan comptable SYSCOHADA',
  icon: 'account_tree',
  color: '#1976d2',
  stats: [
    { label: 'Comptes total', value: '248', icon: 'account_tree',  color: '#1976d2' },
    { label: 'Classes',       value: '9',   icon: 'category',      color: '#7c3aed' },
    { label: 'Comptes actifs', value: '186', icon: 'check_circle', color: '#10b981' },
    { label: 'Mis à jour',    value: '2025', icon: 'update',       color: '#f59e0b' },
  ],
  actions: [
    { label: 'Ajouter compte', icon: 'add', primary: true },
    { label: 'Importer SYSCOHADA', icon: 'upload' },
  ],
  columns: [
    { key: 'compte',  header: 'N° Compte' },
    { key: 'intitule', header: 'Intitulé' },
    { key: 'classe',  header: 'Classe', align: 'center' as const },
    { key: 'type',    header: 'Type', type: 'badge' as const },
    { key: 'solde',   header: 'Solde (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',  header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { compte: '101000', intitule: 'Capital social',          classe: '1', type: 'Passif',  solde: '500 000 000', statut: 'Actif' },
    { compte: '211000', intitule: 'Terrains',                classe: '2', type: 'Actif',   solde: '120 000 000', statut: 'Actif' },
    { compte: '411000', intitule: 'Clients',                 classe: '4', type: 'Actif',   solde: '245 800 000', statut: 'Actif' },
    { compte: '401000', intitule: 'Fournisseurs',            classe: '4', type: 'Passif',  solde: '68 400 000',  statut: 'Actif' },
    { compte: '521000', intitule: 'Banque principale',       classe: '5', type: 'Actif',   solde: '842 600 000', statut: 'Actif' },
    { compte: '571000', intitule: 'Caisse',                  classe: '5', type: 'Actif',   solde: '18 400 000',  statut: 'Actif' },
    { compte: '601100', intitule: 'Achats carburant',        classe: '6', type: 'Charge',  solde: '1 820 000 000', statut: 'Actif' },
    { compte: '641100', intitule: 'Rémunérations personnel', classe: '6', type: 'Charge',  solde: '248 400 000', statut: 'Actif' },
    { compte: '701000', intitule: 'Ventes carburant',        classe: '7', type: 'Produit', solde: '2 480 000 000', statut: 'Actif' },
    { compte: '445710', intitule: 'TVA collectée',           classe: '4', type: 'Passif',  solde: '346 800 000', statut: 'Actif' },
  ],
};

const JOURNAUX_DATA: ListPageData = {
  title: 'Journaux comptables',
  icon: 'menu_book',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Nouveau journal', icon: 'add', primary: true },
    { label: 'Exporter',        icon: 'download' },
  ],
  columns: [
    { key: 'journal',     header: 'Journal' },
    { key: 'code',        header: 'Code' },
    { key: 'type',        header: 'Type', type: 'badge' as const },
    { key: 'nbEcritures', header: 'Nb écritures', align: 'center' as const },
    { key: 'solde',       header: 'Solde (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'responsable', header: 'Responsable' },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { journal: 'Journal des ventes',        code: 'VTE', type: 'Ventes',  nbEcritures: 456, solde: '2 480 000 000', responsable: 'Kadiatou Kouyaté', statut: 'Actif' },
    { journal: 'Journal des achats',        code: 'ACH', type: 'Achats',  nbEcritures: 284, solde: '1 820 000 000', responsable: 'Ibrahima Barry',   statut: 'Actif' },
    { journal: 'Journal de banque',         code: 'BQ',  type: 'Trésorerie', nbEcritures: 312, solde: '842 600 000', responsable: 'Ibrahima Barry', statut: 'Actif' },
    { journal: 'Journal de caisse',         code: 'CAI', type: 'Trésorerie', nbEcritures: 128, solde: '18 400 000',  responsable: 'Aminata Bah',   statut: 'Actif' },
    { journal: 'Opérations diverses',       code: 'OD',  type: 'Général', nbEcritures: 67,  solde: '0',            responsable: 'Ibrahima Barry',   statut: 'Actif' },
    { journal: 'À-nouveaux',                code: 'AN',  type: 'Général', nbEcritures: 0,   solde: '0',            responsable: 'Ibrahima Barry',   statut: 'En cours' },
  ],
};

const ECRITURES_DATA: ListPageData = {
  title: 'Saisie des écritures',
  icon: 'edit_note',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Nouvelle écriture',  icon: 'add', primary: true },
    { label: 'Saisie rapide',      icon: 'flash_on' },
    { label: 'Valider sélection',  icon: 'check' },
  ],
  columns: [
    { key: 'date',         header: 'Date',            type: 'date' as const },
    { key: 'journal',      header: 'Journal',         type: 'badge' as const },
    { key: 'libelle',      header: 'Libellé' },
    { key: 'compteDebit',  header: 'Compte Débit' },
    { key: 'compteCredit', header: 'Compte Crédit' },
    { key: 'montant',      header: 'Montant (GNF)',  align: 'right' as const, type: 'amount' as const },
    { key: 'statut',       header: 'Statut',          type: 'status' as const },
  ],
  rows: [
    { date: '26/07/2026', journal: 'VTE', libelle: 'Ventes carburant Conakry Centre', compteDebit: '411000', compteCredit: '701000', montant: '185 400 000', statut: 'Validé' },
    { date: '26/07/2026', journal: 'BQ',  libelle: 'Virement client Sotelgui',         compteDebit: '521000', compteCredit: '411000', montant: '68 000 000',  statut: 'Validé' },
    { date: '25/07/2026', journal: 'ACH', libelle: 'Achat gasoil — SOCO',              compteDebit: '601100', compteCredit: '401000', montant: '120 000 000', statut: 'Validé' },
    { date: '25/07/2026', journal: 'OD',  libelle: 'Salaires juillet',                  compteDebit: '641100', compteCredit: '421000', montant: '42 800 000',  statut: 'Validé' },
    { date: '24/07/2026', journal: 'VTE', libelle: 'Ventes station Labé',               compteDebit: '411000', compteCredit: '701000', montant: '95 200 000',  statut: 'Validé' },
    { date: '24/07/2026', journal: 'CAI', libelle: 'Recettes caisse boutique',          compteDebit: '571000', compteCredit: '707000', montant: '8 400 000',   statut: 'Validé' },
    { date: '23/07/2026', journal: 'OD',  libelle: 'Charges locatives Q3',              compteDebit: '613100', compteCredit: '401000', montant: '18 000 000',  statut: 'Validé' },
    { date: '22/07/2026', journal: 'OD',  libelle: 'TVA collectée juillet',             compteDebit: '445710', compteCredit: '447110', montant: '45 600 000',  statut: 'En attente' },
    { date: '21/07/2026', journal: 'ACH', libelle: 'Achat lubrifiant — import',         compteDebit: '601300', compteCredit: '401000', montant: '28 500 000',  statut: 'Validé' },
    { date: '20/07/2026', journal: 'BQ',  libelle: 'Paiement fournisseur Petro-Guinea', compteDebit: '401000', compteCredit: '521000', montant: '95 000 000',  statut: 'Validé' },
    { date: '19/07/2026', journal: 'OD',  libelle: 'Dotation amortissement juillet',    compteDebit: '681100', compteCredit: '281200', montant: '8 400 000',   statut: 'Validé' },
    { date: '18/07/2026', journal: 'VTE', libelle: 'Ventes Kindia + Mamou',            compteDebit: '411000', compteCredit: '701000', montant: '78 600 000',  statut: 'Validé' },
    { date: '17/07/2026', journal: 'BQ',  libelle: 'Virement client COBAG',            compteDebit: '521000', compteCredit: '411000', montant: '120 000 000', statut: 'Validé' },
    { date: '16/07/2026', journal: 'ACH', libelle: 'Achat super sans plomb',           compteDebit: '601100', compteCredit: '401000', montant: '88 000 000',  statut: 'Validé' },
    { date: '15/07/2026', journal: 'OD',  libelle: 'Avance sur salaire — Diallo M.',   compteDebit: '425000', compteCredit: '521000', montant: '3 500 000',   statut: 'Validé' },
  ],
};

const GRAND_LIVRE_DATA: ListPageData = {
  title: 'Grand livre général',
  icon: 'import_contacts',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Exporter grand livre', icon: 'download', primary: true },
    { label: 'Filtrer par compte',   icon: 'filter_list' },
  ],
  columns: [
    { key: 'date',    header: 'Date',            type: 'date' as const },
    { key: 'libelle', header: 'Libellé' },
    { key: 'debit',   header: 'Débit (GNF)',    align: 'right' as const, type: 'amount' as const },
    { key: 'credit',  header: 'Crédit (GNF)',   align: 'right' as const, type: 'amount' as const },
    { key: 'solde',   header: 'Solde (GNF)',    align: 'right' as const, type: 'amount' as const },
    { key: 'journal', header: 'Journal',         type: 'badge' as const },
  ],
  rows: [
    { date: '01/07/2026', libelle: 'Solde au 01/07',                     debit: '0',           credit: '0',           solde: '248 400 000', journal: 'AN' },
    { date: '05/07/2026', libelle: 'Ventes carburant semaine 27',        debit: '0',           credit: '485 000 000', solde: '733 400 000', journal: 'VTE' },
    { date: '10/07/2026', libelle: 'Règlement client Sotelgui',          debit: '68 000 000',  credit: '0',           solde: '665 400 000', journal: 'BQ' },
    { date: '15/07/2026', libelle: 'Ventes carburant semaine 28',        debit: '0',           credit: '462 000 000', solde: '1 127 400 000', journal: 'VTE' },
    { date: '20/07/2026', libelle: 'Règlement client COBAG',             debit: '120 000 000', credit: '0',           solde: '1 007 400 000', journal: 'BQ' },
    { date: '26/07/2026', libelle: 'Ventes semaine 29 (partiel)',        debit: '0',           credit: '185 400 000', solde: '1 192 800 000', journal: 'VTE' },
  ],
};

const BALANCE_DATA: ListPageData = {
  title: 'Balance générale',
  icon: 'balance',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Générer balance', icon: 'refresh', primary: true },
    { label: 'Exporter PDF',    icon: 'picture_as_pdf' },
    { label: 'Exporter Excel',  icon: 'download' },
  ],
  columns: [
    { key: 'compte',         header: 'Compte' },
    { key: 'intitule',       header: 'Intitulé' },
    { key: 'debitCumul',     header: 'Débit cumulé (GNF)',     align: 'right' as const, type: 'amount' as const },
    { key: 'creditCumul',    header: 'Crédit cumulé (GNF)',    align: 'right' as const, type: 'amount' as const },
    { key: 'soldeDebiteur',  header: 'Solde débiteur (GNF)',   align: 'right' as const, type: 'amount' as const },
    { key: 'soldeCrediteur', header: 'Solde créditeur (GNF)',  align: 'right' as const, type: 'amount' as const },
  ],
  rows: [
    { compte: '101000', intitule: 'Capital social',           debitCumul: '0',             creditCumul: '500 000 000', soldeDebiteur: '0',           soldeCrediteur: '500 000 000' },
    { compte: '411000', intitule: 'Clients',                  debitCumul: '4 820 000 000', creditCumul: '4 574 200 000', soldeDebiteur: '245 800 000', soldeCrediteur: '0' },
    { compte: '521000', intitule: 'Banque',                   debitCumul: '3 420 000 000', creditCumul: '2 577 400 000', soldeDebiteur: '842 600 000', soldeCrediteur: '0' },
    { compte: '601100', intitule: 'Achats carburant',         debitCumul: '1 820 000 000', creditCumul: '0',             soldeDebiteur: '1 820 000 000', soldeCrediteur: '0' },
    { compte: '641100', intitule: 'Rémunérations personnel',  debitCumul: '248 400 000',   creditCumul: '0',             soldeDebiteur: '248 400 000', soldeCrediteur: '0' },
    { compte: '701000', intitule: 'Ventes carburant',         debitCumul: '0',             creditCumul: '2 480 000 000', soldeDebiteur: '0',           soldeCrediteur: '2 480 000 000' },
  ],
};

const FACTURES_DATA: ListPageData = {
  title: 'Factures clients',
  icon: 'receipt_long',
  color: '#1976d2',
  stats: [
    { label: 'Total factures', value: '156', icon: 'receipt_long', color: '#1976d2' },
    { label: 'Payées',         value: '132', icon: 'check_circle', color: '#10b981', trend: '85%', trendUp: true },
    { label: 'En attente',     value: '18',  icon: 'pending',      color: '#f59e0b' },
    { label: 'Impayées',       value: '6',   icon: 'warning',      color: '#ef4444' },
  ],
  actions: [
    { label: 'Nouvelle facture', icon: 'add', primary: true },
    { label: 'Relancer impayées', icon: 'email', warn: true },
    { label: 'Exporter',         icon: 'download' },
  ],
  columns: [
    { key: 'numero',  header: 'N° Facture' },
    { key: 'client',  header: 'Client' },
    { key: 'date',    header: 'Date',          type: 'date' as const },
    { key: 'montantHT', header: 'Montant HT (GNF)',  align: 'right' as const, type: 'amount' as const },
    { key: 'tva',     header: 'TVA (GNF)',      align: 'right' as const, type: 'amount' as const },
    { key: 'totalTTC', header: 'Total TTC (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',  header: 'Statut',         type: 'status' as const },
  ],
  rows: [
    { numero: 'FAC-2026-156', client: 'Sotelgui SA',          date: '26/07/2026', montantHT: '250 000 000', tva: '45 000 000', totalTTC: '295 000 000', statut: 'Payé' },
    { numero: 'FAC-2026-155', client: 'COBAG',                date: '25/07/2026', montantHT: '180 000 000', tva: '32 400 000', totalTTC: '212 400 000', statut: 'En attente' },
    { numero: 'FAC-2026-154', client: 'Guinée Alumina Corp',   date: '24/07/2026', montantHT: '420 000 000', tva: '75 600 000', totalTTC: '495 600 000', statut: 'Payé' },
    { numero: 'FAC-2026-153', client: 'Orange Guinée',        date: '23/07/2026', montantHT: '85 000 000',  tva: '15 300 000', totalTTC: '100 300 000', statut: 'Payé' },
    { numero: 'FAC-2026-152', client: 'BCRG',                 date: '22/07/2026', montantHT: '320 000 000', tva: '57 600 000', totalTTC: '377 600 000', statut: 'Impayé' },
    { numero: 'FAC-2026-151', client: 'Ministère des Mines',  date: '20/07/2026', montantHT: '650 000 000', tva: '117 000 000', totalTTC: '767 000 000', statut: 'Payé' },
    { numero: 'FAC-2026-150', client: 'Port Autonome Conakry', date: '18/07/2026', montantHT: '195 000 000', tva: '35 100 000', totalTTC: '230 100 000', statut: 'Payé' },
    { numero: 'FAC-2026-149', client: 'NTA Mining SA',        date: '15/07/2026', montantHT: '380 000 000', tva: '68 400 000', totalTTC: '448 400 000', statut: 'Impayé' },
    { numero: 'FAC-2026-148', client: 'Guinée Power',         date: '12/07/2026', montantHT: '120 000 000', tva: '21 600 000', totalTTC: '141 600 000', statut: 'Payé' },
    { numero: 'FAC-2026-147', client: 'Ciment Guinée CILU',   date: '10/07/2026', montantHT: '290 000 000', tva: '52 200 000', totalTTC: '342 200 000', statut: 'En attente' },
    { numero: 'FAC-2026-146', client: 'Société des Eaux SEG', date: '08/07/2026', montantHT: '155 000 000', tva: '27 900 000', totalTTC: '182 900 000', statut: 'Payé' },
    { numero: 'FAC-2026-145', client: 'ENCO Distribution',    date: '05/07/2026', montantHT: '78 000 000',  tva: '14 040 000', totalTTC: '92 040 000',  statut: 'Payé' },
    { numero: 'FAC-2026-144', client: 'Telecel Guinée',       date: '03/07/2026', montantHT: '210 000 000', tva: '37 800 000', totalTTC: '247 800 000', statut: 'Payé' },
    { numero: 'FAC-2026-143', client: 'SMB Winning',          date: '01/07/2026', montantHT: '580 000 000', tva: '104 400 000', totalTTC: '684 400 000', statut: 'Impayé' },
    { numero: 'FAC-2026-142', client: 'FRIGUIA Aluminium',    date: '28/06/2026', montantHT: '348 000 000', tva: '62 640 000', totalTTC: '410 640 000', statut: 'Payé' },
  ],
};

const DEPENSES_DATA: ListPageData = {
  title: 'Dépenses & charges',
  icon: 'payments',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Nouvelle dépense', icon: 'add', primary: true },
    { label: 'Valider sélection', icon: 'check' },
  ],
  columns: [
    { key: 'date',       header: 'Date',              type: 'date' as const },
    { key: 'categorie',  header: 'Catégorie',          type: 'badge' as const },
    { key: 'fournisseur', header: 'Fournisseur' },
    { key: 'montant',    header: 'Montant (GNF)',      align: 'right' as const, type: 'amount' as const },
    { key: 'paiement',   header: 'Mode de paiement' },
    { key: 'validePar',  header: 'Validé par' },
    { key: 'statut',     header: 'Statut',             type: 'status' as const },
  ],
  rows: [
    { date: '26/07/2026', categorie: 'Carburant',    fournisseur: 'SOCO Guinée',        montant: '120 000 000', paiement: 'Virement',  validePar: 'Ibrahima Barry',  statut: 'Validé' },
    { date: '25/07/2026', categorie: 'Personnel',    fournisseur: 'Masse salariale',    montant: '42 800 000',  paiement: 'Virement',  validePar: 'Mamadou Diallo',  statut: 'Validé' },
    { date: '24/07/2026', categorie: 'Location',     fournisseur: 'Immo-Invest Guinée', montant: '18 000 000', paiement: 'Chèque',    validePar: 'Ibrahima Barry',  statut: 'Validé' },
    { date: '23/07/2026', categorie: 'Maintenance',  fournisseur: 'TechServ SARL',      montant: '8 500 000',  paiement: 'Espèces',   validePar: 'Fatoumata Bah',   statut: 'Validé' },
    { date: '22/07/2026', categorie: 'Transport',    fournisseur: 'Trans-Guinée',        montant: '6 200 000',  paiement: 'Espèces',   validePar: 'Fatoumata Bah',   statut: 'Validé' },
    { date: '20/07/2026', categorie: 'Fournitures',  fournisseur: 'Bureau Plus',         montant: '1 850 000',  paiement: 'Espèces',   validePar: 'Aminata Bah',     statut: 'En attente' },
  ],
};

const CHARGES_DATA: ListPageData = {
  title: 'Charges & Produits',
  icon: 'analytics',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Analyser charges', icon: 'analytics', primary: true },
    { label: 'Exporter',          icon: 'download' },
  ],
  columns: [
    { key: 'charge',     header: 'Nature de charge' },
    { key: 'categorie',  header: 'Catégorie',       type: 'badge' as const },
    { key: 'montant',    header: 'Montant (GNF)',   align: 'right' as const, type: 'amount' as const },
    { key: 'centreCout', header: 'Centre de coût' },
    { key: 'periode',    header: 'Période' },
    { key: 'statut',     header: 'Statut',          type: 'status' as const },
  ],
  rows: [
    { charge: 'Achats carburant brut',   categorie: 'Achat',       montant: '1 820 000 000', centreCout: 'Distribution',  periode: 'Juil. 2026', statut: 'Validé' },
    { charge: 'Masse salariale',         categorie: 'Personnel',   montant: '248 400 000',   centreCout: 'RH',            periode: 'Juil. 2026', statut: 'Validé' },
    { charge: 'Charges locatives',       categorie: 'Immobilier',  montant: '54 000 000',    centreCout: 'Direction',     periode: 'Juil. 2026', statut: 'Validé' },
    { charge: 'Entretiens véhicules',    categorie: 'Maintenance', montant: '28 500 000',    centreCout: 'Logistique',    periode: 'Juil. 2026', statut: 'Validé' },
    { charge: 'Télécom & Informatique',  categorie: 'Services',    montant: '12 400 000',    centreCout: 'Informatique',  periode: 'Juil. 2026', statut: 'Validé' },
    { charge: 'Assurances',              categorie: 'Assurance',   montant: '18 600 000',    centreCout: 'Direction',     periode: 'Juil. 2026', statut: 'Validé' },
  ],
};

const CENTRES_COUT_DATA: ListPageData = {
  title: 'Centres de coût',
  icon: 'store',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Nouveau centre', icon: 'add', primary: true },
    { label: 'Exporter',       icon: 'download' },
  ],
  columns: [
    { key: 'centre',      header: 'Centre' },
    { key: 'code',        header: 'Code' },
    { key: 'responsable', header: 'Responsable' },
    { key: 'budget',      header: 'Budget (GNF)',    align: 'right' as const, type: 'amount' as const },
    { key: 'realise',     header: 'Réalisé (GNF)',   align: 'right' as const, type: 'amount' as const },
    { key: 'ecart',       header: 'Écart (GNF)',     align: 'right' as const, type: 'amount' as const },
    { key: 'statut',      header: 'Statut',           type: 'status' as const },
  ],
  rows: [
    { centre: 'Station Conakry Centre', code: 'STA-001', responsable: 'Fatoumata Bah',    budget: '850 000 000',   realise: '780 000 000', ecart: '70 000 000',  statut: 'En cours' },
    { centre: 'Station Ratoma',          code: 'STA-002', responsable: 'Aissatou Camara', budget: '420 000 000',   realise: '398 000 000', ecart: '22 000 000',  statut: 'En cours' },
    { centre: 'Distribution',            code: 'DIS-001', responsable: 'Thierno Sylla',   budget: '1 200 000 000', realise: '1 180 000 000', ecart: '20 000 000', statut: 'En cours' },
    { centre: 'RH & Administration',    code: 'ADM-001', responsable: 'Mamadou Diallo',   budget: '320 000 000',   realise: '285 000 000', ecart: '35 000 000',  statut: 'En cours' },
    { centre: 'Logistique',              code: 'LOG-001', responsable: 'Ousmane Diallo',  budget: '280 000 000',   realise: '312 000 000', ecart: '-32 000 000', statut: 'En attente' },
  ],
};

const ANALYSE_BUDGET_DATA: ListPageData = {
  title: 'Analyse budgétaire',
  icon: 'bar_chart',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Réviser budget', icon: 'edit', primary: true },
    { label: 'Exporter',       icon: 'download' },
  ],
  columns: [
    { key: 'poste',         header: 'Poste budgétaire' },
    { key: 'budgetInitial', header: 'Budget initial (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'revise',        header: 'Révisé (GNF)',          align: 'right' as const, type: 'amount' as const },
    { key: 'realise',       header: 'Réalisé (GNF)',         align: 'right' as const, type: 'amount' as const },
    { key: 'ecart',         header: 'Écart (GNF)',           align: 'right' as const, type: 'amount' as const },
    { key: 'tauxExec',      header: 'Taux exec.' },
  ],
  rows: [
    { poste: 'Achats carburant',   budgetInitial: '12 000 000 000', revise: '12 000 000 000', realise: '10 980 000 000', ecart: '1 020 000 000', tauxExec: '91,5%' },
    { poste: 'Masse salariale',    budgetInitial: '2 880 000 000',  revise: '2 880 000 000',  realise: '1 740 000 000', ecart: '1 140 000 000', tauxExec: '60,4%' },
    { poste: 'Charges locatives',  budgetInitial: '648 000 000',    revise: '648 000 000',    realise: '378 000 000',  ecart: '270 000 000',   tauxExec: '58,3%' },
    { poste: 'Maintenance',        budgetInitial: '420 000 000',    revise: '480 000 000',    realise: '385 000 000',  ecart: '95 000 000',    tauxExec: '80,2%' },
    { poste: 'Investissements',    budgetInitial: '1 200 000 000',  revise: '900 000 000',    realise: '420 000 000',  ecart: '480 000 000',   tauxExec: '46,7%' },
  ],
};

const ETATS_DATA: ListPageData = {
  title: 'États financiers',
  icon: 'description',
  color: '#1976d2',
  stats: COMPTA_STATS,
  actions: [
    { label: 'Générer état', icon: 'refresh', primary: true },
    { label: 'Exporter PDF', icon: 'picture_as_pdf' },
  ],
  columns: [
    { key: 'etat',       header: 'État financier' },
    { key: 'type',       header: 'Type', type: 'badge' as const },
    { key: 'exercice',   header: 'Exercice' },
    { key: 'genereLe',   header: 'Généré le', type: 'date' as const },
    { key: 'taille',     header: 'Taille' },
    { key: 'statut',     header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { etat: 'Bilan actif / passif',           type: 'SYSCOHADA', exercice: '2026 (S1)', genereLe: '01/07/2026', taille: '842 Ko', statut: 'Validé' },
    { etat: 'Compte de résultat',             type: 'SYSCOHADA', exercice: '2026 (S1)', genereLe: '01/07/2026', taille: '620 Ko', statut: 'Validé' },
    { etat: 'Tableau de flux de trésorerie',  type: 'SYSCOHADA', exercice: '2026 (S1)', genereLe: '01/07/2026', taille: '490 Ko', statut: 'Validé' },
    { etat: 'Balance générale',               type: 'Interne',   exercice: 'Juil. 2026', genereLe: '26/07/2026', taille: '1,2 Mo', statut: 'Validé' },
    { etat: 'Grand livre consolidé',          type: 'Interne',   exercice: 'Juil. 2026', genereLe: '26/07/2026', taille: '3,8 Mo', statut: 'En cours' },
  ],
};

const COMPTA_DASH: DashboardPageData = {
  title: 'Tableau de bord Comptabilité', icon: 'account_balance', color: '#1976d2', period: 'Juillet 2026',
  kpis: [
    { label: "Chiffre d'affaires", value: '2,48 Mrd GNF', icon: 'trending_up',    color: '#1976d2', trend: '+8% vs N-1',  trendUp: true  },
    { label: 'Charges totales',    value: '1,82 Mrd GNF', icon: 'payments',        color: '#ef4444', trend: '-3% vs N-1',  trendUp: false },
    { label: 'Résultat net',       value: '660 M GNF',    icon: 'account_balance', color: '#10b981', trend: '+15% vs N-1', trendUp: true  },
    { label: 'Factures impayées',  value: '3',            icon: 'warning',         color: '#f59e0b', subvalue: 'Montant : 1,38 Mrd GNF' },
  ],
  chart: {
    title: 'Volume mouvementé par journal (GNF)',
    icon: 'menu_book',
    bars: [
      { label: 'VTE — Ventes',        pct: 95, displayVal: '2,48 Mrd GNF', color: '#1976d2' },
      { label: 'ACH — Achats',        pct: 70, displayVal: '1,82 Mrd GNF', color: '#ef4444' },
      { label: 'BQ — Banque',         pct: 32, displayVal: '843 M GNF',    color: '#10b981' },
      { label: 'OD — Opé. diverses',  pct: 18, displayVal: '466 M GNF',    color: '#7c3aed' },
      { label: 'CAI — Caisse',        pct:  1, displayVal: '18 M GNF',     color: '#64748b' },
    ],
  },
  gauges: {
    title: 'Indicateurs financiers clés',
    icon: 'speed',
    items: [
      { label: 'Trésorerie disponible',     pct: 70, display: '843 M GNF',  max: '1 200 M GNF', color: '#10b981' },
      { label: 'Taux de recouvrement',      pct: 87, display: '87 %',        max: 'Objectif ≥ 90 %', color: '#1976d2' },
      { label: 'Budget charges réalisé',    pct: 91, display: '91,5 %',      max: '100 %',       color: '#f59e0b' },
      { label: 'TVA déclarée / TVA perçue', pct: 69, display: '69 %',        max: '100 %',       color: '#7c3aed' },
    ],
  },
  activity: {
    title: 'Dernières opérations comptables',
    icon: 'history',
    events: [
      { time: 'Auj. 08:30',  title: 'Ventes carburant — Station Conakry', sub: '+185 400 000 GNF • Journal VTE',        type: 'success', icon: 'arrow_upward'   },
      { time: 'Hier 16:00',  title: 'Achat gasoil SOCO Guinée',           sub: '−120 000 000 GNF • Journal ACH',        type: 'info',    icon: 'shopping_cart'  },
      { time: 'Hier 14:30',  title: 'Salaires juillet 2026',              sub: '−42 800 000 GNF • Journal OD',          type: 'warning', icon: 'people'         },
      { time: '24/07 09:00', title: 'Règlement client Sotelgui',          sub: '+68 000 000 GNF • Journal BQ',          type: 'success', icon: 'check_circle'   },
      { time: '22/07 18:00', title: 'TVA collectée en attente',           sub: 'Déclaration à faire — 45 600 000 GNF', type: 'warning', icon: 'assignment'     },
      { time: '22/07 10:00', title: 'Facture BCRG — Impayée ⚠',         sub: 'FAC-2026-152 — 377 600 000 GNF',        type: 'error',   icon: 'warning'        },
    ],
  },
  status: {
    title: 'État comptable du mois',
    icon: 'verified',
    items: [
      { label: 'Balance générale',    value: 'Équilibrée',    icon: 'balance',      type: 'success' },
      { label: 'Exercice 2026',       value: 'En cours',      icon: 'event_note',   type: 'info'    },
      { label: 'Dernière clôture',    value: '30 juin 2026',  icon: 'lock',         type: 'neutral' },
      { label: 'Factures impayées',   value: '3 urgentes',   icon: 'receipt_long', type: 'error'   },
      { label: 'Prochaine TVA',       value: '31 juil. 2026', icon: 'assignment',   type: 'warning' },
      { label: 'États financiers S1', value: 'Générés ✓',    icon: 'description',  type: 'success' },
    ],
  },
};

export const comptabiliteRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO, useValue: { name: 'Comptabilité', icon: 'account_balance', color: '#1976d2' } },
    ],
    children: [
      { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord', component: DashboardPageComponent, title: 'Comptabilité — Tableau de bord', data: COMPTA_DASH },
      { path: 'exercices',       component: AppListPageComponent, title: 'Exercices',          data: EXERCICES_DATA },
      { path: 'plan-comptable',  component: AppListPageComponent, title: 'Plan comptable',     data: PLAN_COMPTABLE_DATA },
      { path: 'journaux',        component: AppListPageComponent, title: 'Journaux',           data: JOURNAUX_DATA },
      { path: 'ecritures',       component: AppListPageComponent, title: 'Écritures',          data: ECRITURES_DATA },
      { path: 'grand-livre',     component: AppListPageComponent, title: 'Grand livre',        data: GRAND_LIVRE_DATA },
      { path: 'balance',         component: AppListPageComponent, title: 'Balance',            data: BALANCE_DATA },
      { path: 'factures',        component: AppListPageComponent, title: 'Factures',           data: FACTURES_DATA },
      { path: 'depenses',        component: AppListPageComponent, title: 'Dépenses',           data: DEPENSES_DATA },
      { path: 'charges',         component: AppListPageComponent, title: 'Charges & Produits', data: CHARGES_DATA },
      { path: 'centres-cout',    component: AppListPageComponent, title: 'Centres de coût',   data: CENTRES_COUT_DATA },
      { path: 'analyse-budget',  component: AppListPageComponent, title: 'Analyse budgétaire', data: ANALYSE_BUDGET_DATA },
      { path: 'etats',           component: AppListPageComponent, title: 'États financiers',   data: ETATS_DATA },
      { path: '**',              component: AppListPageComponent, title: 'Page introuvable',   data: { title: 'Page introuvable', icon: 'search_off', color: '#64748b', stats: [], actions: [], columns: [], rows: [] } as ListPageData },
    ],
  },
];
