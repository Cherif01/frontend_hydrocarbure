import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';

const MENU: MenuItem[] = [
  { section: 'Vue globale',          label: 'Tableau de bord exécutif', icon: 'monitoring',              route: 'tableau-de-bord' },
  {                                   label: 'KPIs & Indicateurs',        icon: 'speed',                   route: 'kpis' },
  {                                   label: 'Alertes & Seuils',          icon: 'notifications_active',    route: 'alertes' },
  {                                   label: 'Performance globale',       icon: 'trending_up',             route: 'performance' },
  { section: 'Contrôle de gestion',  label: 'Budget & Plan',             icon: 'account_balance_wallet',  route: 'budget' },
  {                                   label: 'Centres de profit',         icon: 'store',                   route: 'centres-profit' },
  {                                   label: 'Analyse des charges',       icon: 'analytics',               route: 'charges' },
  {                                   label: 'Rentabilité par site',      icon: 'leaderboard',             route: 'rentabilite' },
  {                                   label: 'Marges & Coûts',           icon: 'calculate',               route: 'marges' },
  { section: 'Prévisions',           label: 'Projections de ventes',     icon: 'bar_chart',               route: 'projections' },
  {                                   label: 'Saisonnalité',              icon: 'calendar_month',          route: 'saisonnalite' },
  {                                   label: 'Benchmarks',                icon: 'compare_arrows',          route: 'benchmarks' },
  { section: 'Rapports',             label: 'Rapports exécutifs',        icon: 'description',             route: 'rapports' },
  {                                   label: 'Exports & Synthèses',       icon: 'download',                route: 'exports' },
];

const PIL_COLOR = '#4338ca';

const GLOBAL_STATS = [
  { label: 'CA global mensuel',  value: '31,2 Mrd GNF', icon: 'payments',       color: PIL_COLOR,  trend: '+6,4% vs N-1', trendUp: true },
  { label: 'Marge nette',        value: '4,8 Mrd GNF',  icon: 'trending_up',    color: '#10b981',  trend: '+1,2% vs N-1', trendUp: true },
  { label: 'Volume total (L)',   value: '4,2 M L',       icon: 'water_drop',     color: '#3b82f6',  trend: '+4,8% vs N-1', trendUp: true },
  { label: 'Alertes actives',    value: '3',             icon: 'notifications_active', color: '#ef4444' },
];

const DASHBOARD_DATA: ListPageData = {
  title: 'Tableau de bord exécutif', icon: 'monitoring', color: PIL_COLOR,
  stats: GLOBAL_STATS,
  actions: [
    { label: 'Générer rapport', icon: 'description', primary: true },
    { label: 'Exporter PDF',    icon: 'picture_as_pdf' },
    { label: 'Paramétrer alertes', icon: 'tune' },
  ],
  columns: [
    { key: 'site',       header: 'Site / Entité' },
    { key: 'ca',         header: 'CA du mois (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'volume',     header: 'Volume (L)', align: 'right' as const, type: 'amount' as const },
    { key: 'marge',      header: 'Marge (%)', align: 'right' as const },
    { key: 'vsObjectif', header: 'vs Objectif', type: 'status' as const },
    { key: 'tendance',   header: 'Tendance', type: 'badge' as const },
    { key: 'statut',     header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { site: 'Station Conakry Nord',  ca: '5 840 000 000', volume: '486 000', marge: '15,2%', vsObjectif: 'Confirmé',  tendance: '↑ +4,2%', statut: 'Actif' },
    { site: 'Station Conakry Sud',   ca: '4 920 000 000', volume: '410 000', marge: '14,8%', vsObjectif: 'Confirmé',  tendance: '↑ +2,8%', statut: 'Actif' },
    { site: 'Station Labé',          ca: '3 120 000 000', volume: '260 000', marge: '16,1%', vsObjectif: 'En cours',  tendance: '→ 0,1%',  statut: 'Actif' },
    { site: 'Station Kindia',        ca: '2 640 000 000', volume: '220 000', marge: '13,9%', vsObjectif: 'Confirmé',  tendance: '↑ +6,5%', statut: 'Actif' },
    { site: 'Station Mamou',         ca: '1 920 000 000', volume: '160 000', marge: '14,5%', vsObjectif: 'En attente', tendance: '↓ -1,2%', statut: 'Actif' },
    { site: 'Dépôt Conakry',         ca: '8 400 000 000', volume: '700 000', marge: '11,2%', vsObjectif: 'Confirmé',  tendance: '↑ +8,4%', statut: 'Actif' },
    { site: 'Dépôt Kankan',          ca: '3 600 000 000', volume: '300 000', marge: '12,0%', vsObjectif: 'En cours',  tendance: '→ +0,5%', statut: 'Actif' },
    { site: 'Distribution Nationale', ca: '760 000 000', volume: '664 000', marge: '15,8%', vsObjectif: 'Confirmé',  tendance: '↑ +5,2%', statut: 'Actif' },
  ],
};

const KPIS_DATA: ListPageData = {
  title: 'KPIs & Indicateurs de performance', icon: 'speed', color: PIL_COLOR,
  stats: GLOBAL_STATS,
  actions: [
    { label: 'Configurer KPIs', icon: 'tune', primary: true },
    { label: 'Exporter',        icon: 'download' },
  ],
  columns: [
    { key: 'indicateur', header: 'Indicateur' },
    { key: 'valeur',     header: 'Valeur actuelle' },
    { key: 'objectif',   header: 'Objectif' },
    { key: 'ecart',      header: 'Écart', type: 'badge' as const },
    { key: 'tendance',   header: 'Tendance' },
    { key: 'periode',    header: 'Période' },
    { key: 'alerte',     header: 'Alerte', type: 'status' as const },
  ],
  rows: [
    { indicateur: "Chiffre d'affaires mensuel",  valeur: '31,2 Mrd GNF', objectif: '30 Mrd GNF',   ecart: '+4%',   tendance: '↑ Haussier', periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Volume total vendu',           valeur: '4,2 M L',      objectif: '4 M L',        ecart: '+5%',   tendance: '↑ Haussier', periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Marge nette globale',          valeur: '15,4%',        objectif: '14%',          ecart: '+1,4%', tendance: '↑ Stable',   periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Taux de recouvrement',         valeur: '87,2%',        objectif: '90%',          ecart: '-2,8%', tendance: '↓ Négatif',  periode: 'Juil. 2026', alerte: 'En attente' },
    { indicateur: 'Disponibilité citernes',       valeur: '80%',          objectif: '85%',          ecart: '-5%',   tendance: '↓ Négatif',  periode: 'Juil. 2026', alerte: 'En attente' },
    { indicateur: 'Rotation stock (jours)',       valeur: '4,2 jours',    objectif: '≤5 jours',     ecart: 'OK',    tendance: '→ Stable',   periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Créances clients (jours)',     valeur: '28 jours',     objectif: '≤30 jours',    ecart: 'OK',    tendance: '→ Stable',   periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Coût de revient logistique',   valeur: '820 GNF/L',    objectif: '≤900 GNF/L',  ecart: '-8,9%', tendance: '↑ Favorable', periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Taux incidents qualité',       valeur: '0,3%',         objectif: '≤0,5%',       ecart: '-0,2%', tendance: '↑ Favorable', periode: 'Juil. 2026', alerte: 'Actif' },
    { indicateur: 'Satisfaction client',          valeur: '84/100',       objectif: '≥80/100',     ecart: '+4',    tendance: '↑ Haussier', periode: 'Juil. 2026', alerte: 'Actif' },
  ],
};

const ALERTES_DATA: ListPageData = {
  title: 'Alertes & Seuils critiques', icon: 'notifications_active', color: '#ef4444',
  stats: [
    { label: 'Alertes actives',   value: '3',  icon: 'error',          color: '#ef4444' },
    { label: 'En attente',        value: '7',  icon: 'warning',        color: '#f59e0b' },
    { label: 'Résolues ce mois',  value: '24', icon: 'check_circle',  color: '#10b981' },
    { label: 'Désactivées',       value: '2',  icon: 'notifications_off', color: '#94a3b8' },
  ],
  actions: [
    { label: 'Configurer seuils', icon: 'tune', primary: true },
    { label: 'Marquer résolues',  icon: 'check_circle' },
  ],
  columns: [
    { key: 'alerte',      header: 'Alerte' },
    { key: 'severite',    header: 'Sévérité', type: 'status' as const },
    { key: 'site',        header: 'Site concerné' },
    { key: 'detecte',     header: 'Détectée le', type: 'date' as const },
    { key: 'responsable', header: 'Responsable' },
    { key: 'statut',      header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { alerte: 'Stock gasoil < seuil minimum — Dépôt Kankan',       severite: 'Actif',  site: 'Dépôt Kankan',       detecte: '26/07/2026 06:15', responsable: 'Abdoulaye Condé', statut: 'En cours' },
    { alerte: 'Taux recouvrement < 85% — Clients crédit',          severite: 'En attente', site: 'Toutes stations', detecte: '25/07/2026 18:00', responsable: 'Ibrahima Barry',  statut: 'En attente' },
    { alerte: 'Citerne HC-07 en maintenance prolongée > 72h',      severite: 'Actif',  site: 'Distribution',        detecte: '24/07/2026 09:00', responsable: 'Ousmane Diallo',  statut: 'En cours' },
    { alerte: 'Écart caisse > 50 000 GNF — Station Labé Soir',    severite: 'Actif',  site: 'Station Labé',        detecte: '26/07/2026 22:15', responsable: 'Fatoumata Bah',   statut: 'En cours' },
    { alerte: "CA journalier -15% vs objectif — Station Mamou",    severite: 'En attente', site: 'Station Mamou', detecte: '26/07/2026 20:00', responsable: 'Mariama Touré',   statut: 'En attente' },
  ],
};

const BUDGET_DATA: ListPageData = {
  title: 'Budget & Plan annuel', icon: 'account_balance_wallet', color: PIL_COLOR,
  stats: [
    { label: 'Budget annuel',   value: '380 Mrd GNF', icon: 'account_balance_wallet', color: PIL_COLOR },
    { label: 'Réalisé YTD',     value: '218 Mrd GNF', icon: 'payments',               color: '#10b981', trend: '57,4% du budget', trendUp: true },
    { label: 'Écart cumulé',    value: '+12,4 Mrd',    icon: 'trending_up',            color: '#16a34a' },
    { label: 'Reste à réaliser', value: '162 Mrd GNF', icon: 'schedule',              color: '#f59e0b' },
  ],
  actions: [
    { label: 'Réviser budget', icon: 'edit', primary: true },
    { label: 'Exporter Excel', icon: 'table_chart' },
  ],
  columns: [
    { key: 'poste',     header: 'Poste budgétaire' },
    { key: 'budget',    header: 'Budget annuel (GNF)', align: 'right' as const, type: 'amount' as const },
    { key: 'q1',        header: 'Q1 réalisé', align: 'right' as const, type: 'amount' as const },
    { key: 'q2',        header: 'Q2 réalisé', align: 'right' as const, type: 'amount' as const },
    { key: 'q3Prev',    header: 'Q3 prévision', align: 'right' as const, type: 'amount' as const },
    { key: 'ecart',     header: 'Écart (%)', align: 'right' as const },
    { key: 'statut',    header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { poste: 'Ventes carburants',       budget: '320 000 000 000', q1: '78 400 000 000', q2: '82 800 000 000', q3Prev: '83 200 000 000', ecart: '+3,2%', statut: 'Confirmé' },
    { poste: 'Achats hydrocarbures',    budget: '240 000 000 000', q1: '58 800 000 000', q2: '62 400 000 000', q3Prev: '62 000 000 000', ecart: '+1,8%', statut: 'Confirmé' },
    { poste: 'Charges de personnel',    budget: '24 000 000 000',  q1: '5 800 000 000',  q2: '5 900 000 000',  q3Prev: '6 000 000 000',  ecart: '-0,8%', statut: 'Confirmé' },
    { poste: 'Charges logistiques',     budget: '18 000 000 000',  q1: '4 200 000 000',  q2: '4 600 000 000',  q3Prev: '4 500 000 000',  ecart: '+2,2%', statut: 'En cours' },
    { poste: 'Entretien & Maintenance', budget: '6 000 000 000',   q1: '1 200 000 000',  q2: '1 800 000 000',  q3Prev: '1 500 000 000',  ecart: '+8,3%', statut: 'En attente' },
    { poste: 'Frais administratifs',    budget: '4 800 000 000',   q1: '1 140 000 000',  q2: '1 200 000 000',  q3Prev: '1 200 000 000',  ecart: '0%',    statut: 'Confirmé' },
  ],
};

const GENERIC_PIL = (title: string, icon: string): ListPageData => ({
  title, icon, color: PIL_COLOR,
  stats: GLOBAL_STATS,
  actions: [{ label: 'Analyser', icon: 'analytics', primary: true }, { label: 'Exporter', icon: 'download' }],
  columns: [
    { key: 'entite',    header: 'Entité / Site' },
    { key: 'valeur',    header: 'Valeur', align: 'right' as const, type: 'amount' as const },
    { key: 'periode',   header: 'Période' },
    { key: 'variation', header: 'Variation', type: 'badge' as const },
    { key: 'statut',    header: 'Statut', type: 'status' as const },
  ],
  rows: [
    { entite: 'Station Conakry Nord',   valeur: '5 840 000 000', periode: 'Juil. 2026', variation: '↑ +4,2%', statut: 'Confirmé' },
    { entite: 'Station Conakry Sud',    valeur: '4 920 000 000', periode: 'Juil. 2026', variation: '↑ +2,8%', statut: 'Confirmé' },
    { entite: 'Station Labé',           valeur: '3 120 000 000', periode: 'Juil. 2026', variation: '→ 0,1%',  statut: 'En cours' },
    { entite: 'Station Kindia',         valeur: '2 640 000 000', periode: 'Juil. 2026', variation: '↑ +6,5%', statut: 'Confirmé' },
    { entite: 'Station Mamou',          valeur: '1 920 000 000', periode: 'Juil. 2026', variation: '↓ -1,2%', statut: 'En attente' },
    { entite: 'Dépôt Conakry',          valeur: '8 400 000 000', periode: 'Juil. 2026', variation: '↑ +8,4%', statut: 'Confirmé' },
    { entite: 'Dépôt Kankan',           valeur: '3 600 000 000', periode: 'Juil. 2026', variation: '→ +0,5%', statut: 'En cours' },
    { entite: 'Distribution Nationale', valeur: '760 000 000',   periode: 'Juil. 2026', variation: '↑ +5,2%', statut: 'Confirmé' },
  ],
});

const PIL_DASH: DashboardPageData = {
  title: 'Tableau de bord Exécutif', icon: 'monitoring', color: '#4338ca', period: 'Juillet 2026',
  kpis: [
    { label: 'CA global mensuel',  value: '31,2 Mrd GNF', icon: 'payments',              color: '#4338ca', trend: '+6,4% vs N-1', trendUp: true },
    { label: 'Marge nette',        value: '4,8 Mrd GNF',  icon: 'trending_up',           color: '#10b981', trend: '+1,2 pt vs N-1', trendUp: true },
    { label: 'Volume total',       value: '4,2 M L',      icon: 'water_drop',            color: '#3b82f6', trend: '+4,8% vs N-1', trendUp: true },
    { label: 'Alertes actives',    value: '3',            icon: 'notifications_active',  color: '#ef4444', subvalue: 'Sur 5 sites • 5 en attente' },
  ],
  chart: {
    title: "CA par entité — Juillet 2026",
    icon: 'leaderboard',
    bars: [
      { label: 'Dépôt Conakry',         pct: 95, displayVal: '8,40 Mrd', color: '#4338ca', sub: 'Carburant gros volume' },
      { label: 'Station Conakry Nord',  pct: 66, displayVal: '5,84 Mrd', color: '#3b82f6'                               },
      { label: 'Station Conakry Sud',   pct: 55, displayVal: '4,92 Mrd', color: '#6366f1'                               },
      { label: 'Dépôt Kankan',          pct: 40, displayVal: '3,60 Mrd', color: '#7c3aed'                               },
      { label: 'Station Labé',          pct: 35, displayVal: '3,12 Mrd', color: '#8b5cf6'                               },
      { label: 'Station Kindia',        pct: 30, displayVal: '2,64 Mrd', color: '#a78bfa'                               },
      { label: 'Station Mamou',         pct: 22, displayVal: '1,92 Mrd', color: '#c4b5fd'                               },
      { label: 'Distribution Nat.',     pct:  9, displayVal: '760 M',    color: '#64748b'                               },
    ],
  },
  gauges: {
    title: 'Budget annuel — Suivi d\'exécution (YTD)',
    icon: 'account_balance_wallet',
    items: [
      { label: 'Ventes carburant',      pct: 57, display: '183 Mrd GNF', max: '320 Mrd GNF', color: '#4338ca' },
      { label: 'Achats hydrocarbures',  pct: 51, display: '122 Mrd GNF', max: '240 Mrd GNF', color: '#ef4444' },
      { label: 'Charges de personnel',  pct: 49, display: '11,7 Mrd GNF', max: '24 Mrd GNF', color: '#10b981' },
      { label: 'Investissements',       pct: 35, display: '420 M GNF',   max: '1,2 Mrd GNF', color: '#f59e0b' },
    ],
  },
  activity: {
    title: 'Alertes & événements exécutifs',
    icon: 'notifications_active',
    events: [
      { time: 'Auj. 06:15',  title: 'Stock gasoil < seuil — Dépôt Kankan ⚠', sub: 'Niveau critique • Resp. : Abdoulaye Condé', type: 'error',   icon: 'warning'        },
      { time: 'Hier 22:15',  title: 'Écart caisse — Station Labé Soir',       sub: '50 000 GNF d\'écart • À vérifier',          type: 'error',   icon: 'point_of_sale'  },
      { time: 'Hier 18:00',  title: 'Recouvrement < 85% (objectif)',          sub: '87,2% actuel vs 90% objectif',              type: 'warning', icon: 'trending_down'  },
      { time: 'Hier 09:00',  title: 'CA Station Mamou : -15% vs objectif',    sub: 'En cours d\'analyse',                       type: 'warning', icon: 'trending_down'  },
      { time: 'Auj.',        title: 'CA global juillet : +6,4% vs N-1 ✓',    sub: '31,2 Mrd GNF réalisés / 30 Mrd objectif',  type: 'success', icon: 'trending_up'    },
      { time: '25/07',       title: 'Volume mensuel : objectif dépassé ✓',    sub: '+5% sur objectif de 4 M L',                 type: 'success', icon: 'check_circle'   },
    ],
  },
  status: {
    title: 'Tableau de bord stratégique',
    icon: 'dashboard',
    items: [
      { label: 'Sites performants',   value: '6 / 8',   icon: 'trending_up',           type: 'success' },
      { label: 'Budget YTD réalisé',  value: '57,4 %',  icon: 'account_balance_wallet', type: 'success' },
      { label: 'Alertes actives',     value: '5 total', icon: 'notifications_active',   type: 'error'   },
      { label: 'Marge nette globale', value: '15,4 %',  icon: 'percent',               type: 'success' },
      { label: 'Taux recouvrement',   value: '87,2 %',  icon: 'account_balance',       type: 'warning' },
      { label: 'Prochaine revue DG',  value: '01/08',   icon: 'event',                 type: 'neutral' },
    ],
  },
};

export const pilotageRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO, useValue: { name: 'Pilotage', icon: 'monitoring', color: PIL_COLOR } },
    ],
    children: [
      { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord', component: DashboardPageComponent, title: 'Pilotage — Tableau de bord', data: PIL_DASH },
      { path: 'kpis',            component: AppListPageComponent, title: 'KPIs & Indicateurs',                data: KPIS_DATA      },
      { path: 'alertes',         component: AppListPageComponent, title: 'Alertes & Seuils',                  data: ALERTES_DATA   },
      { path: 'performance',     component: AppListPageComponent, title: 'Performance globale',                data: GENERIC_PIL('Performance globale', 'trending_up') },
      { path: 'budget',          component: AppListPageComponent, title: 'Budget & Plan annuel',               data: BUDGET_DATA    },
      { path: 'centres-profit',  component: AppListPageComponent, title: 'Centres de profit',                  data: GENERIC_PIL('Centres de profit', 'store') },
      { path: 'charges',         component: AppListPageComponent, title: 'Analyse des charges',                data: GENERIC_PIL('Analyse des charges', 'analytics') },
      { path: 'rentabilite',     component: AppListPageComponent, title: 'Rentabilité par site',               data: GENERIC_PIL('Rentabilité par site', 'leaderboard') },
      { path: 'marges',          component: AppListPageComponent, title: 'Marges & Coûts',                    data: GENERIC_PIL('Marges & Coûts', 'calculate') },
      { path: 'projections',     component: AppListPageComponent, title: 'Projections de ventes',             data: GENERIC_PIL('Projections de ventes', 'bar_chart') },
      { path: 'saisonnalite',    component: AppListPageComponent, title: 'Analyse saisonnière',               data: GENERIC_PIL('Analyse saisonnière', 'calendar_month') },
      { path: 'benchmarks',      component: AppListPageComponent, title: 'Benchmarks & comparaisons',         data: GENERIC_PIL('Benchmarks & comparaisons', 'compare_arrows') },
      { path: 'rapports',        component: AppListPageComponent, title: 'Rapports exécutifs',                data: GENERIC_PIL('Rapports exécutifs', 'description') },
      { path: 'exports',         component: AppListPageComponent, title: 'Exports & Synthèses',               data: GENERIC_PIL('Exports & Synthèses', 'download') },
      { path: '**',              component: AppListPageComponent, title: 'Page introuvable',                  data: GENERIC_PIL('Page introuvable', 'search_off') },
    ],
  },
];
