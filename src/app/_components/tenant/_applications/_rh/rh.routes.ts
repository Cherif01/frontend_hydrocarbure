import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';

const MENU: MenuItem[] = [
  { section: 'Général',         label: 'Tableau de bord', icon: 'dashboard',       route: 'tableau-de-bord' },
  { section: 'Gestion RH',      label: 'Employés',         icon: 'badge',           route: 'employes' },
  {                              label: 'Postes',           icon: 'work',            route: 'postes' },
  {                              label: 'Contrats',         icon: 'description',     route: 'contrats' },
  { section: 'Présences',       label: 'Pointages',        icon: 'access_time',     route: 'pointages' },
  {                              label: 'Congés',           icon: 'beach_access',    route: 'conges' },
  { section: 'Rémunération',    label: 'Avances',          icon: 'payments',        route: 'avances' },
  {                              label: 'Paie',             icon: 'account_balance', route: 'paie' },
  {                              label: 'Rubriques',        icon: 'list_alt',        route: 'rubriques' },
  { section: 'Rapports',        label: 'Rapports',         icon: 'bar_chart',       route: 'rapports' },
];

const RH_COLOR = '#d32f2f';

const EMPLOYES_ROWS: Record<string, unknown>[] = [
  { nom: 'Mamadou',    prenom: 'Diallo',      poste: 'Gérant Station',      departement: 'Station Conakry',  contrat: 'CDI', embauche: '15/03/2021', salaire: '12 000 000', statut: 'Actif' },
  { nom: 'Fatoumata',  prenom: 'Bah',         poste: 'Caissière',            departement: 'Station Labé',     contrat: 'CDI', embauche: '02/07/2022', salaire: '5 500 000',  statut: 'Actif' },
  { nom: 'Ibrahima',   prenom: 'Barry',       poste: 'Comptable principal',  departement: 'Comptabilité',     contrat: 'CDI', embauche: '10/01/2020', salaire: '15 000 000', statut: 'Actif' },
  { nom: 'Aissatou',   prenom: 'Camara',      poste: 'Opératrice pompe',    departement: 'Station Kindia',   contrat: 'CDD', embauche: '01/06/2024', salaire: '4 200 000',  statut: 'Actif' },
  { nom: 'Thierno',    prenom: 'Sylla',       poste: 'Chauffeur citerne',   departement: 'Distribution',     contrat: 'CDI', embauche: '20/09/2019', salaire: '7 800 000',  statut: 'Actif' },
  { nom: 'Mariama',    prenom: 'Touré',       poste: 'Assistante RH',       departement: 'Administration',   contrat: 'CDI', embauche: '05/04/2023', salaire: '6 000 000',  statut: 'Actif' },
  { nom: 'Abdoulaye',  prenom: 'Condé',       poste: 'Superviseur dépôt',   departement: 'Distribution',     contrat: 'CDI', embauche: '14/11/2018', salaire: '9 500 000',  statut: 'Actif' },
  { nom: 'Kadiatou',   prenom: 'Kouyaté',     poste: 'Opératrice saisie',   departement: 'Comptabilité',     contrat: 'CDD', embauche: '15/01/2025', salaire: '3 800 000',  statut: 'Actif' },
  { nom: 'Alpha',      prenom: 'Soumah',      poste: 'Opérateur pompe',     departement: 'Station Conakry',  contrat: 'CDD', embauche: '01/03/2025', salaire: '4 200 000',  statut: 'Actif' },
  { nom: 'Hadiatou',   prenom: 'Guilavogui',  poste: 'Opératrice pompe',    departement: 'Station Conakry',  contrat: 'CDD', embauche: '01/03/2025', salaire: '4 200 000',  statut: 'Inactif' },
  { nom: 'Ousmane',    prenom: 'Diallo',      poste: 'Responsable logistique', departement: 'Distribution',  contrat: 'CDI', embauche: '08/06/2017', salaire: '14 000 000', statut: 'Actif' },
  { nom: 'Aminata',    prenom: 'Bah',         poste: 'Secrétaire',          departement: 'Administration',   contrat: 'CDI', embauche: '22/02/2022', salaire: '5 200 000',  statut: 'Actif' },
  { nom: 'Sekou',      prenom: 'Camara',      poste: 'Mécanicien',          departement: 'Maintenance',      contrat: 'CDI', embauche: '30/08/2020', salaire: '6 800 000',  statut: 'Actif' },
  { nom: 'Nene',       prenom: 'Diallo',      poste: 'Caissière',            departement: 'Station Mamou',   contrat: 'CDI', embauche: '12/05/2021', salaire: '5 500 000',  statut: 'Actif' },
  { nom: 'Lansana',    prenom: 'Kouyaté',     poste: 'Chauffeur citerne',   departement: 'Distribution',     contrat: 'CDI', embauche: '03/12/2018', salaire: '7 800 000',  statut: 'Actif' },
];

const EMPLOYES_COLS = [
  { key: 'nom',         header: 'Nom' },
  { key: 'prenom',      header: 'Prénom' },
  { key: 'poste',       header: 'Poste' },
  { key: 'departement', header: 'Département' },
  { key: 'contrat',     header: 'Contrat', type: 'badge' as const },
  { key: 'embauche',    header: 'Embauche', type: 'date' as const },
  { key: 'salaire',     header: 'Salaire (GNF)', align: 'right' as const, type: 'amount' as const },
  { key: 'statut',      header: 'Statut', type: 'status' as const },
];

const EMPLOYES_STATS = [
  { label: 'Effectif total',       value: '127', icon: 'badge',        color: RH_COLOR,   trend: '+3 ce mois',  trendUp: true },
  { label: 'CDI',                  value: '98',  icon: 'verified_user', color: '#10b981' },
  { label: 'CDD',                  value: '29',  icon: 'schedule',     color: '#f59e0b' },
  { label: 'Présents aujourd\'hui', value: '119', icon: 'how_to_reg',  color: '#3b82f6' },
];

const DASHBOARD_DATA: ListPageData = {
  title: 'Tableau de bord RH', icon: 'dashboard', color: RH_COLOR,
  stats: EMPLOYES_STATS,
  actions: [
    { label: 'Pointer les présences', icon: 'how_to_reg', primary: true },
    { label: 'Nouveau contrat',        icon: 'description' },
    { label: 'Exporter',               icon: 'download' },
  ],
  columns: [
    { key: 'nom',       header: 'Nom' },
    { key: 'poste',     header: 'Poste' },
    { key: 'departement', header: 'Département' },
    { key: 'presence',  header: 'Présence', type: 'status' as const },
    { key: 'horaire',   header: 'Horaire' },
    { key: 'statut',    header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { nom: 'Mamadou Diallo',      poste: 'Gérant Station',         departement: 'Station Conakry',  presence: 'Présent',  horaire: '06h-14h', statut: 'Actif' },
    { nom: 'Fatoumata Bah',       poste: 'Caissière',              departement: 'Station Labé',     presence: 'Présent',  horaire: '08h-16h', statut: 'Actif' },
    { nom: 'Ibrahima Barry',      poste: 'Comptable principal',    departement: 'Comptabilité',     presence: 'Présent',  horaire: '08h-17h', statut: 'Actif' },
    { nom: 'Aissatou Camara',     poste: 'Opératrice pompe',       departement: 'Station Kindia',   presence: 'Présent',  horaire: '14h-22h', statut: 'Actif' },
    { nom: 'Thierno Sylla',       poste: 'Chauffeur citerne',      departement: 'Distribution',     presence: 'En mission', horaire: 'Variable', statut: 'Actif' },
    { nom: 'Mariama Touré',       poste: 'Assistante RH',          departement: 'Administration',   presence: 'Présent',  horaire: '08h-17h', statut: 'Actif' },
    { nom: 'Abdoulaye Condé',     poste: 'Superviseur dépôt',      departement: 'Distribution',     presence: 'Présent',  horaire: '07h-15h', statut: 'Actif' },
    { nom: 'Kadiatou Kouyaté',    poste: 'Opératrice saisie',      departement: 'Comptabilité',     presence: 'Présent',  horaire: '08h-17h', statut: 'Actif' },
    { nom: 'Alpha Soumah',        poste: 'Opérateur pompe',        departement: 'Station Conakry',  presence: 'Présent',  horaire: '06h-14h', statut: 'Actif' },
    { nom: 'Hadiatou Guilavogui', poste: 'Opératrice pompe',       departement: 'Station Conakry',  presence: 'Absent',   horaire: '14h-22h', statut: 'Inactif' },
    { nom: 'Ousmane Diallo',      poste: 'Responsable logistique', departement: 'Distribution',     presence: 'Présent',  horaire: '07h-16h', statut: 'Actif' },
    { nom: 'Aminata Bah',         poste: 'Secrétaire',             departement: 'Administration',   presence: 'Présent',  horaire: '08h-17h', statut: 'Actif' },
  ],
};

const EMPLOYES_DATA: ListPageData = {
  title: 'Gestion des employés', icon: 'badge', color: RH_COLOR,
  stats: EMPLOYES_STATS,
  actions: [
    { label: 'Nouvel employé', icon: 'person_add', primary: true },
    { label: 'Importer',       icon: 'upload' },
    { label: 'Exporter',       icon: 'download' },
  ],
  columns: EMPLOYES_COLS,
  rows: EMPLOYES_ROWS,
};

const POSTES_DATA: ListPageData = {
  title: 'Postes de travail', icon: 'work', color: RH_COLOR,
  stats: [
    { label: 'Postes',          value: '18', icon: 'work',            color: RH_COLOR },
    { label: 'Occupés',         value: '15', icon: 'person',          color: '#10b981' },
    { label: 'Vacants',         value: '3',  icon: 'person_off',      color: '#f59e0b' },
    { label: 'Recrutements',    value: '2',  icon: 'how_to_reg',      color: '#3b82f6' },
  ],
  actions: [
    { label: 'Nouveau poste', icon: 'add', primary: true },
    { label: 'Exporter',      icon: 'download' },
  ],
  columns: [
    { key: 'poste',       header: 'Poste' },
    { key: 'departement', header: 'Département' },
    { key: 'effectif',    header: 'Effectif', align: 'center' as const },
    { key: 'salaireMin',  header: 'Salaire min (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'salaireMax',  header: 'Salaire max (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { poste: 'Gérant Station',         departement: 'Opérations',     effectif: 4,  salaireMin: '10 000 000', salaireMax: '15 000 000', statut: 'Actif' },
    { poste: 'Caissier(ère)',           departement: 'Opérations',     effectif: 8,  salaireMin: '4 500 000',  salaireMax: '6 500 000',  statut: 'Actif' },
    { poste: 'Opérateur pompe',        departement: 'Opérations',     effectif: 24, salaireMin: '3 500 000',  salaireMax: '5 000 000',  statut: 'Actif' },
    { poste: 'Chauffeur citerne',      departement: 'Distribution',   effectif: 12, salaireMin: '6 000 000',  salaireMax: '9 000 000',  statut: 'Actif' },
    { poste: 'Comptable',              departement: 'Comptabilité',   effectif: 5,  salaireMin: '8 000 000',  salaireMax: '18 000 000', statut: 'Actif' },
    { poste: 'Superviseur dépôt',      departement: 'Distribution',   effectif: 3,  salaireMin: '8 000 000',  salaireMax: '12 000 000', statut: 'Actif' },
    { poste: 'Responsable logistique', departement: 'Distribution',   effectif: 2,  salaireMin: '12 000 000', salaireMax: '18 000 000', statut: 'Actif' },
    { poste: 'Assistant(e) RH',        departement: 'Administration', effectif: 2,  salaireMin: '5 000 000',  salaireMax: '7 500 000',  statut: 'Actif' },
    { poste: 'Mécanicien',             departement: 'Maintenance',    effectif: 3,  salaireMin: '5 500 000',  salaireMax: '8 000 000',  statut: 'Actif' },
    { poste: 'Agent de sécurité',      departement: 'Sécurité',       effectif: 6,  salaireMin: '3 000 000',  salaireMax: '4 500 000',  statut: 'Actif' },
  ],
};

const CONGES_DATA: ListPageData = {
  title: 'Gestion des congés', icon: 'beach_access', color: RH_COLOR,
  stats: [
    { label: 'En cours',        value: '5',  icon: 'beach_access',   color: '#10b981' },
    { label: 'En attente',      value: '12', icon: 'pending',        color: '#f59e0b', trend: '+4 cette semaine', trendUp: false },
    { label: 'Jours accordés',  value: '350', icon: 'event_available', color: '#3b82f6' },
    { label: 'Jours pris',      value: '148', icon: 'event_busy',    color: RH_COLOR },
  ],
  actions: [
    { label: 'Nouvelle demande', icon: 'add', primary: true },
    { label: 'Valider sélection', icon: 'check_circle' },
    { label: 'Exporter',          icon: 'download' },
  ],
  columns: [
    { key: 'employe',  header: 'Employé' },
    { key: 'type',     header: 'Type', type: 'badge' as const },
    { key: 'debut',    header: 'Du', type: 'date' as const },
    { key: 'fin',      header: 'Au', type: 'date' as const },
    { key: 'duree',    header: 'Durée', align: 'center' as const },
    { key: 'validePar', header: 'Validé par' },
    { key: 'statut',   header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { employe: 'Mamadou Diallo',      type: 'Congé annuel',  debut: '01/08/2026', fin: '15/08/2026', duree: '15 j', validePar: 'Ousmane Diallo', statut: 'Approuvé' },
    { employe: 'Fatoumata Bah',       type: 'Congé maladie', debut: '24/07/2026', fin: '28/07/2026', duree: '5 j',  validePar: 'Mariama Touré',  statut: 'En cours' },
    { employe: 'Ibrahima Barry',      type: 'Congé annuel',  debut: '04/08/2026', fin: '18/08/2026', duree: '15 j', validePar: 'En attente',     statut: 'En attente' },
    { employe: 'Aissatou Camara',     type: 'Repos compensateur', debut: '28/07/2026', fin: '29/07/2026', duree: '2 j', validePar: 'En attente',     statut: 'En attente' },
    { employe: 'Thierno Sylla',       type: 'Congé annuel',  debut: '10/08/2026', fin: '24/08/2026', duree: '15 j', validePar: 'En attente',     statut: 'En attente' },
    { employe: 'Abdoulaye Condé',     type: 'Congé exceptionnel', debut: '27/07/2026', fin: '27/07/2026', duree: '1 j', validePar: 'Ousmane Diallo', statut: 'Approuvé' },
    { employe: 'Aminata Bah',         type: 'Congé annuel',  debut: '01/09/2026', fin: '21/09/2026', duree: '21 j', validePar: 'En attente',     statut: 'En attente' },
    { employe: 'Alpha Soumah',        type: 'Congé maladie', debut: '20/07/2026', fin: '25/07/2026', duree: '6 j',  validePar: 'Mariama Touré',  statut: 'Approuvé' },
    { employe: 'Sekou Camara',        type: 'Congé annuel',  debut: '18/08/2026', fin: '01/09/2026', duree: '15 j', validePar: 'En attente',     statut: 'En attente' },
    { employe: 'Nene Diallo',         type: 'Maternité',     debut: '01/07/2026', fin: '30/09/2026', duree: '91 j', validePar: 'Ousmane Diallo', statut: 'En cours' },
    { employe: 'Lansana Kouyaté',     type: 'Congé annuel',  debut: '25/08/2026', fin: '08/09/2026', duree: '15 j', validePar: 'En attente',     statut: 'En attente' },
    { employe: 'Kadiatou Kouyaté',    type: 'Congé annuel',  debut: '15/09/2026', fin: '05/10/2026', duree: '21 j', validePar: 'En attente',     statut: 'En attente' },
  ],
};

const AVANCES_DATA: ListPageData = {
  title: 'Avances sur salaire', icon: 'payments', color: RH_COLOR,
  stats: [
    { label: 'Avances en cours',  value: '8',       icon: 'payments',        color: '#f59e0b' },
    { label: 'Montant total',     value: '24 M GNF', icon: 'account_balance', color: RH_COLOR },
    { label: 'Remboursé',         value: '18 M GNF', icon: 'check_circle',   color: '#10b981' },
    { label: 'Restant dû',        value: '6 M GNF',  icon: 'schedule',       color: '#ef4444' },
  ],
  actions: [
    { label: 'Nouvelle avance',   icon: 'add', primary: true },
    { label: 'Exporter',          icon: 'download' },
  ],
  columns: [
    { key: 'employe',  header: 'Employé' },
    { key: 'date',     header: 'Date', type: 'date' as const },
    { key: 'montant',  header: 'Montant (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'motif',    header: 'Motif' },
    { key: 'rembourse', header: 'Remboursé (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'reste',    header: 'Reste dû (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',   header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { employe: 'Thierno Sylla',    date: '10/07/2026', montant: '5 000 000', motif: 'Frais médicaux',    rembourse: '3 000 000', reste: '2 000 000', statut: 'En cours' },
    { employe: 'Aissatou Camara',  date: '05/07/2026', montant: '2 500 000', motif: 'Loyer',             rembourse: '2 500 000', reste: '0',         statut: 'Payé' },
    { employe: 'Lansana Kouyaté',  date: '01/07/2026', montant: '4 000 000', motif: 'Scolarité enfants', rembourse: '2 000 000', reste: '2 000 000', statut: 'En cours' },
    { employe: 'Alpha Soumah',     date: '20/06/2026', montant: '1 500 000', motif: 'Dépense urgente',   rembourse: '1 500 000', reste: '0',         statut: 'Payé' },
    { employe: 'Sekou Camara',     date: '15/06/2026', montant: '3 000 000', motif: 'Frais médicaux',    rembourse: '1 000 000', reste: '2 000 000', statut: 'En cours' },
    { employe: 'Fatoumata Bah',    date: '10/06/2026', montant: '2 000 000', motif: 'Loyer',             rembourse: '2 000 000', reste: '0',         statut: 'Payé' },
    { employe: 'Nene Diallo',      date: '01/06/2026', montant: '6 000 000', motif: 'Achat terrain',     rembourse: '4 000 000', reste: '2 000 000', statut: 'En cours' },
    { employe: 'Ousmane Diallo',   date: '25/05/2026', montant: '5 000 000', motif: 'Urgence familiale', rembourse: '5 000 000', reste: '0',         statut: 'Payé' },
  ],
};

const GENERIC_DATA = (title: string, icon: string): ListPageData => ({
  title, icon, color: RH_COLOR,
  stats: EMPLOYES_STATS,
  actions: [{ label: 'Ajouter', icon: 'add', primary: true }, { label: 'Exporter', icon: 'download' }],
  columns: [
    { key: 'employe', header: 'Employé' },
    { key: 'detail',  header: 'Détail' },
    { key: 'periode', header: 'Période', type: 'date' as const },
    { key: 'montant', header: 'Montant (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'statut',  header: 'Statut', type: 'status' as const },
  ],
  rows: EMPLOYES_ROWS.slice(0, 10).map(r => ({
    employe: `${r['nom']} ${r['prenom']}`,
    detail: r['poste'],
    periode: 'Juil. 2026',
    montant: r['salaire'],
    statut: r['statut'],
  })),
});

const RH_DASH: DashboardPageData = {
  title: 'Tableau de bord Ressources Humaines', icon: 'people', color: '#d32f2f', period: 'Juillet 2026',
  kpis: [
    { label: 'Effectif total',          value: '127',   icon: 'badge',        color: '#d32f2f', trend: '+3 ce mois',  trendUp: true },
    { label: 'CDI',                     value: '98',    icon: 'verified_user', color: '#10b981', subvalue: '77,2 % de l\'effectif' },
    { label: 'CDD',                     value: '29',    icon: 'schedule',     color: '#f59e0b', subvalue: '22,8 % de l\'effectif' },
    { label: 'Présents aujourd\'hui',   value: '119',   icon: 'how_to_reg',   color: '#3b82f6', subvalue: 'Taux de présence 93,7 %' },
  ],
  chart: {
    title: 'Effectif par département',
    icon: 'corporate_fare',
    bars: [
      { label: 'Stations (toutes)',  pct: 95, displayVal: '58 agents', color: '#388e3c', sub: 'Conakry, Labé, Kindia, Mamou' },
      { label: 'Distribution',      pct: 52, displayVal: '32 agents', color: '#f57c00'                                       },
      { label: 'Administration',    pct: 26, displayVal: '16 agents', color: '#d32f2f'                                       },
      { label: 'Comptabilité',      pct: 19, displayVal: '12 agents', color: '#1976d2'                                       },
      { label: 'Maintenance',       pct: 14, displayVal: '9 agents',  color: '#7c3aed'                                       },
    ],
  },
  gauges: {
    title: 'Masse salariale & présences — Juillet',
    icon: 'payments',
    items: [
      { label: 'Masse salariale consommée', pct: 86, display: '248 M GNF', max: '290 M GNF', color: '#d32f2f' },
      { label: 'Taux de présence',          pct: 94, display: '94 %',       max: 'Objectif 95 %', color: '#10b981' },
      { label: 'Congés approuvés (jours)',  pct: 30, display: '18 jours',   max: '60 jours',  color: '#f59e0b' },
      { label: 'Avances sur salaire',       pct: 42, display: '12,5 M GNF', max: '30 M GNF',  color: '#3b82f6' },
    ],
  },
  activity: {
    title: 'Activité RH récente',
    icon: 'history',
    events: [
      { time: 'Auj. 09:00',  title: 'Pointage matinal — 119 présents',  sub: '8 absents • 0 retard signalé',          type: 'success', icon: 'how_to_reg'    },
      { time: 'Hier 16:30',  title: 'Avance sur salaire — Diallo M.',   sub: '3 500 000 GNF • Approuvée',             type: 'info',    icon: 'payments'      },
      { time: '25/07',       title: 'Congé approuvé — Ibrahima Barry',  sub: '14 jours du 01/08 au 15/08/2026',       type: 'success', icon: 'beach_access'  },
      { time: '24/07',       title: 'Nouveau CDD — Fatoumata G.',       sub: 'Opératrice de pompe • Station Conakry', type: 'info',    icon: 'person_add'    },
      { time: '23/07',       title: 'Paie juillet — Virement banque',   sub: '127 agents • 248 400 000 GNF total',    type: 'success', icon: 'account_balance' },
      { time: '22/07',       title: 'Absence non justifiée — Kouyaté', sub: 'Station Labé • Avertissement émis',      type: 'warning', icon: 'warning'       },
    ],
  },
  status: {
    title: 'Résumé des ressources humaines',
    icon: 'summarize',
    items: [
      { label: 'Contrats actifs',       value: '127',         icon: 'description',  type: 'success' },
      { label: 'Congés en cours',       value: '8',           icon: 'beach_access', type: 'info'    },
      { label: 'Absences aujourd\'hui', value: '8',           icon: 'person_off',   type: 'warning' },
      { label: 'Avances en cours',      value: '4',           icon: 'payments',     type: 'neutral' },
      { label: 'CDD expirant < 30j',   value: '3',           icon: 'timer',        type: 'error'   },
      { label: 'Formations planifiées', value: '2 en août',   icon: 'school',       type: 'info'    },
    ],
  },
};

export const rhRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO, useValue: { name: 'Ressources Humaines', icon: 'people', color: RH_COLOR } },
    ],
    children: [
      { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord', component: DashboardPageComponent, title: 'RH — Tableau de bord', data: RH_DASH },
      { path: 'employes',        component: AppListPageComponent, title: 'Employés',                  data: EMPLOYES_DATA  },
      { path: 'postes',          component: AppListPageComponent, title: 'Postes de travail',         data: POSTES_DATA    },
      { path: 'contrats',        component: AppListPageComponent, title: 'Contrats de travail',       data: GENERIC_DATA('Contrats de travail', 'description') },
      { path: 'pointages',       component: AppListPageComponent, title: 'Pointages du personnel',    data: GENERIC_DATA('Pointages du personnel', 'access_time') },
      { path: 'conges',          component: AppListPageComponent, title: 'Gestion des congés',        data: CONGES_DATA    },
      { path: 'avances',         component: AppListPageComponent, title: 'Avances sur salaire',       data: AVANCES_DATA   },
      { path: 'paie',            component: AppListPageComponent, title: 'Bulletins de paie',         data: GENERIC_DATA('Bulletins de paie', 'account_balance') },
      { path: 'rubriques',       component: AppListPageComponent, title: 'Rubriques de paie',         data: GENERIC_DATA('Rubriques de paie', 'list_alt') },
      { path: 'rapports',        component: AppListPageComponent, title: 'Rapports RH',               data: GENERIC_DATA('Rapports RH', 'bar_chart') },
      { path: '**',              component: AppListPageComponent, title: 'Page introuvable',           data: GENERIC_DATA('Page introuvable', 'search_off') },
    ],
  },
];
