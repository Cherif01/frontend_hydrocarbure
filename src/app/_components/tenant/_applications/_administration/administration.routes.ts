import { Routes } from '@angular/router';
import { AdminShellComponent } from '../../../../_shared/layouts/admin-shell/admin-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem, REQUIRE_AUTH_CODE } from '../../../../_shared/layouts/admin-shell/admin-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';

// ─── Pages dynamiques (données API réelles) ───────────────────────
import { UsersPageComponent }       from './pages/users-page.component';
import { StationsPageComponent }    from './pages/stations-page.component';
import { ModulesPageComponent }     from './pages/modules-page.component';
import { UserModulesPageComponent } from './pages/user-modules-page.component';
import { AffectationsPageComponent } from './pages/affectations-page.component';

// ─── Menu ─────────────────────────────────────────────────────────
const MENU: MenuItem[] = [
  { section: 'Vue générale', label: 'Tableau de bord',       icon: 'dashboard',           route: 'tableau-de-bord' },
  { section: 'Utilisateurs', label: 'Utilisateurs',           icon: 'group',               route: 'utilisateurs' },
  { section: 'Modules',      label: 'Modules système',        icon: 'extension',           route: 'modules' },
  {                           label: 'Affectations modules',  icon: 'assignment_ind',      route: 'affectations-modules' },
  { section: 'Stations',     label: 'Stations',               icon: 'local_gas_station',   route: 'stations' },
  {                           label: 'Affectations stations', icon: 'place',               route: 'affectations-stations' },
  { section: 'Système',      label: 'Paramètres',             icon: 'settings',            route: 'parametres' },
  {                           label: "Journal d'audit",       icon: 'history',             route: 'journal' },
  {                           label: 'Notifications',         icon: 'notifications',       route: 'notifications' },
];

// ─── Tableau de bord (statique, pas d'API dédiée) ─────────────────
const ADMIN_DASH: DashboardPageData = {
  title: 'Tableau de bord Administration', icon: 'admin_panel_settings', color: '#f97316', period: '',
  kpis: [
    { label: 'Utilisateurs',       value: '—', icon: 'group',             color: '#f97316', subvalue: 'Chargement...' },
    { label: 'Stations',           value: '—', icon: 'local_gas_station', color: '#3b82f6', subvalue: 'Chargement...' },
    { label: 'Modules actifs',     value: '—', icon: 'extension',         color: '#10b981', subvalue: 'Chargement...' },
    { label: 'Affectations',       value: '—', icon: 'place',             color: '#7c3aed', subvalue: 'Chargement...' },
  ],
  chart: {
    title: 'Répartition des rôles utilisateurs',
    icon: 'pie_chart',
    bars: [
      { label: 'Utilisateurs',       pct: 0, displayVal: '—', color: '#3b82f6' },
      { label: 'Administrateurs',    pct: 0, displayVal: '—', color: '#7c3aed' },
      { label: 'Super Admins',       pct: 0, displayVal: '—', color: '#dc2626' },
      { label: 'Clients',            pct: 0, displayVal: '—', color: '#f97316' },
    ],
  },
  gauges: {
    title: 'État du système',
    icon: 'memory',
    items: [
      { label: 'API backend',           pct: 100, display: 'En ligne',  max: '',        color: '#10b981' },
      { label: 'Base de données',       pct: 100, display: 'En ligne',  max: '',        color: '#3b82f6' },
      { label: 'Affectations actives',  pct: 0,   display: '—',         max: 'total',   color: '#f97316' },
    ],
  },
  activity: {
    title: 'Accès récents',
    icon: 'history',
    events: [],
  },
  status: {
    title: 'Services',
    icon: 'dns',
    items: [
      { label: 'API principale',  value: 'En ligne ✓', icon: 'api',     type: 'success' },
      { label: 'Authentification', value: 'Sanctum',   icon: 'lock',    type: 'success' },
    ],
  },
};

// ─── Pages système (données statiques — pas d'API) ─────────────────
const PARAMETRES_DATA: ListPageData = {
  title: 'Paramètres système', icon: 'settings', color: '#64748b',
  stats: [
    { label: 'Paramètres', value: '—', icon: 'settings',  color: '#64748b' },
    { label: 'Catégories', value: '—', icon: 'category',  color: '#3b82f6' },
  ],
  actions: [{ label: 'Modifier', icon: 'edit', primary: true }],
  columns: [
    { key: 'parametre',   header: 'Paramètre' },
    { key: 'valeur',      header: 'Valeur' },
    { key: 'description', header: 'Description' },
    { key: 'categorie',   header: 'Catégorie', type: 'badge' as const },
  ],
  rows: [
    { parametre: 'Devise principale',  valeur: 'GNF',           description: 'Monnaie locale',       categorie: 'Comptabilité' },
    { parametre: 'Fuseau horaire',     valeur: 'Africa/Conakry', description: 'GMT+0',               categorie: 'Système' },
    { parametre: 'Format date',        valeur: 'DD/MM/YYYY',    description: 'Format d\'affichage',  categorie: 'Système' },
  ],
};

const JOURNAL_DATA: ListPageData = {
  title: "Journal d'audit", icon: 'history', color: '#475569',
  stats: [
    { label: 'Événements', value: '—', icon: 'history', color: '#475569' },
    { label: 'Erreurs',    value: '—', icon: 'warning', color: '#ef4444' },
  ],
  actions: [{ label: 'Exporter', icon: 'download', primary: true }],
  columns: [
    { key: 'horodatage',  header: 'Horodatage',   type: 'date' as const },
    { key: 'utilisateur', header: 'Utilisateur' },
    { key: 'action',      header: 'Action' },
    { key: 'module',      header: 'Module',        type: 'badge' as const },
    { key: 'resultat',    header: 'Résultat',      type: 'status' as const },
  ],
  rows: [],
};

const NOTIFICATIONS_DATA: ListPageData = {
  title: 'Notifications système', icon: 'notifications', color: '#f59e0b',
  stats: [
    { label: 'Envoyées', value: '—', icon: 'send',  color: '#f59e0b' },
    { label: 'Non lues', value: '—', icon: 'email', color: '#ef4444' },
  ],
  actions: [{ label: 'Nouvelle', icon: 'add_alert', primary: true }],
  columns: [
    { key: 'message',   header: 'Message' },
    { key: 'type',      header: 'Type',     type: 'badge' as const },
    { key: 'envoyeeLe', header: 'Envoyée le', type: 'date' as const },
    { key: 'statut',    header: 'Statut',   type: 'status' as const },
  ],
  rows: [],
};

// ─── Routes ───────────────────────────────────────────────────────
export const administrationRoutes: Routes = [
  {
    path: '',
    component: AdminShellComponent,
    providers: [
      { provide: TENANT_MENU,       useValue: MENU },
      { provide: APP_INFO,          useValue: { name: 'Administration', icon: 'admin_panel_settings', color: '#f97316' } },
      { provide: REQUIRE_AUTH_CODE, useValue: true },
    ],
    children: [
      { path: '',                      redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord',       component: DashboardPageComponent,    title: 'Administration — Tableau de bord', data: ADMIN_DASH },
      { path: 'utilisateurs',          component: UsersPageComponent,         title: 'Utilisateurs' },
      { path: 'modules',               component: ModulesPageComponent,       title: 'Modules système' },
      { path: 'affectations-modules',  component: UserModulesPageComponent,   title: 'Affectations modules' },
      { path: 'stations',              component: StationsPageComponent,      title: 'Stations' },
      { path: 'affectations-stations', component: AffectationsPageComponent,  title: 'Affectations stations' },
      { path: 'parametres',            component: AppListPageComponent,       title: 'Paramètres',        data: PARAMETRES_DATA },
      { path: 'journal',               component: AppListPageComponent,       title: "Journal d'audit",   data: JOURNAL_DATA },
      { path: 'notifications',         component: AppListPageComponent,       title: 'Notifications',     data: NOTIFICATIONS_DATA },
      { path: '**',                    redirectTo: 'tableau-de-bord' },
    ],
  },
];
