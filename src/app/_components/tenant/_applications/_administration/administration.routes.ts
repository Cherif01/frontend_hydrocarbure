import { Routes } from '@angular/router';
import { AdminShellComponent } from '../../../../_shared/layouts/admin-shell/admin-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem, REQUIRE_AUTH_CODE } from '../../../../_shared/layouts/admin-shell/admin-menu.token';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';

// ─── Pages dynamiques (données API réelles) ───────────────────────
import { UsersPageComponent }       from './pages/users-page.component';
import { StationsPageComponent }    from './pages/stations-page.component';
import { ModulesPageComponent }     from './pages/modules-page.component';
import { UserModulesPageComponent } from './pages/user-modules-page.component';
import { AffectationsPageComponent }   from './pages/affectations-page.component';
import { HydrocarburesPageComponent }  from './pages/hydrocarbures-page.component';
import { RhPostsPageComponent }        from './pages/rh-posts-page.component';
import { CiternesPageComponent }             from './pages/citernes-page.component';
import { AffectationCiternesPageComponent }  from './pages/affectation-citernes-page.component';
import { ParametresPageComponent }           from './pages/parametres-page.component';
import { EmployeesAdminPageComponent }       from './pages/employees-admin-page.component';
import { CaissesAdminPageComponent }         from './pages/caisses-admin-page.component';
import { ComptesAdminPageComponent }         from './pages/comptes-admin-page.component';
import { VersementsAdminPageComponent }      from './pages/versements-admin-page.component';

// ─── Menu ─────────────────────────────────────────────────────────
const MENU: MenuItem[] = [
  // ── Vue générale ──
  { section: 'Général',        label: 'Tableau de bord',    icon: 'dashboard',           route: 'tableau-de-bord'       },

  // ── Utilisateurs & accès ──
  { section: 'Accès',          label: 'Utilisateurs',        icon: 'group',               route: 'utilisateurs'          },
  {                             label: 'Modules',             icon: 'extension',           route: 'modules'               },
  {                             label: 'Accès modules',       icon: 'assignment_ind',      route: 'affectations-modules'  },

  // ── Stations ──
  { section: 'Stations',       label: 'Stations',            icon: 'local_gas_station',   route: 'stations'              },
  {                             label: 'Accès stations',      icon: 'place',               route: 'affectations-stations' },

  // ── Référentiels ──
  { section: 'Référentiels',   label: 'Hydrocarbures',       icon: 'local_gas_station',   route: 'hydrocarbures'         },

  // ── RH ──
  { section: 'RH',             label: 'Employés',            icon: 'badge',               route: 'employes'              },
  {                             label: 'Postes',              icon: 'work',                route: 'postes-rh'             },

  // ── Transport ──
  { section: 'Transport',      label: 'Citernes',            icon: 'local_shipping',      route: 'citernes'              },
  {                             label: 'Affectations',        icon: 'assignment_ind',      route: 'affectations-citernes' },

  // ── Comptabilité ──
  { section: 'Comptabilité',   label: 'Caisses',             icon: 'point_of_sale',       route: 'caisses'               },
  {                             label: 'Comptes entreprise',  icon: 'account_balance',     route: 'comptes'               },
  {                             label: 'Versements',          icon: 'account_balance_wallet', route: 'versements'         },

  // ── Système ──
  { section: 'Système',        label: 'Paramètres',          icon: 'settings',            route: 'parametres'            },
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
      { path: 'hydrocarbures',         component: HydrocarburesPageComponent, title: 'Hydrocarbures' },
      { path: 'employes',              component: EmployeesAdminPageComponent,       title: 'Employés' },
      { path: 'postes-rh',             component: RhPostsPageComponent,              title: 'Postes RH' },
      { path: 'citernes',              component: CiternesPageComponent,             title: 'Citernes' },
      { path: 'affectations-citernes', component: AffectationCiternesPageComponent,  title: 'Affectations citernes' },
      { path: 'caisses',               component: CaissesAdminPageComponent,         title: 'Caisses' },
      { path: 'comptes',               component: ComptesAdminPageComponent,         title: 'Comptes entreprise' },
      { path: 'versements',            component: VersementsAdminPageComponent,      title: 'Versements & Transferts' },
      { path: 'parametres',            component: ParametresPageComponent,           title: 'Paramètres' },
      { path: '**',                    redirectTo: 'tableau-de-bord' },
    ],
  },
];
