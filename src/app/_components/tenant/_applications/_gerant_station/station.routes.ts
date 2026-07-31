import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { StationDashboardComponent } from './pages/station-dashboard.component';
import { OuvertureShiftComponent } from './pages/ouverture-shift.component';
import { ClotureShiftComponent }   from './pages/cloture-shift.component';
import { CreanceRapideComponent }  from './pages/creance-rapide.component';
import { EmployeesPageComponent }            from './pages/employees-page.component';
import { ClientsPageComponent }              from './pages/clients-page.component';
import { JaugeagesPageComponent }            from './pages/jaugeages-page.component';
import { ApprovissonnementsPageComponent }   from './pages/approvisionnements-page.component';
import { CaissePageComponent }               from './pages/caisse-page.component';
import { CreancesPageComponent }             from './pages/creances-page.component';
import { StockCuvesPageComponent }           from './pages/stock-cuves-page.component';
import { ShiftsPageComponent }               from './pages/shifts-page.component';
import {
  relevesResolver,
} from './station-resolvers';

const MENU: MenuItem[] = [
  // ── Vue générale ──
  { section: 'Général',           label: 'Tableau de bord',     icon: 'dashboard',           route: 'tableau-de-bord'    },

  // ── Workflow du shift en cours ──
  { section: 'Shift du jour',     label: 'Ouvrir un shift',     icon: 'play_circle',         route: 'ouverture-shift'    },
  {                                label: 'Saisir une créance',  icon: 'receipt_long',        route: 'creance-rapide'     },
  {                                label: 'Clôturer le shift',   icon: 'task_alt',            route: 'cloture-shift'      },

  // ── Consultation historique des shifts ──
  { section: 'Historique shifts', label: 'Tous les shifts',     icon: 'schedule',            route: 'shifts'             },
  {                                label: "Relevés d'index",     icon: 'speed',               route: 'releves'            },

  // ── Stocks & livraisons ──
  { section: 'Stock',             label: 'Niveaux des cuves',   icon: 'propane_tank',        route: 'stock'              },
  {                                label: 'Jaugeages',           icon: 'water_drop',          route: 'jaugeages'          },
  {                                label: 'Approvisionnements',  icon: 'local_shipping',      route: 'approvisionnements' },

  // ── Gestion commerciale ──
  { section: 'Commercial',        label: 'Clients crédit',      icon: 'people',              route: 'clients'            },
  {                                label: 'Créances',            icon: 'money_off',           route: 'creances'           },
  {                                label: 'Caisse',              icon: 'point_of_sale',       route: 'caisse'             },

  // ── RH ──
  { section: 'RH',                label: 'Employés',            icon: 'badge',               route: 'employes'           },

  // ── Rapports ──
  { section: 'Rapports',          label: 'Rapports',            icon: 'bar_chart',           route: 'rapports'           },
];

const C = '#388e3c';

// Pages sans endpoint API → structure conservée, rows vides
const emptyPage = (title: string, icon: string, cols: { key: string; header: string; type?: string; align?: string }[]): ListPageData => ({
  title, icon, color: C,
  stats:   [
    { label: '—', value: '—', icon, color: C },
  ],
  actions:  [],
  columns:  cols as ListPageData['columns'],
  rows:     [],
});

const RAPPORTS_PAGE  = emptyPage('Rapports station', 'bar_chart', [
  { key: 'rapport',  header: 'Rapport' },
  { key: 'type',     header: 'Type',   type: 'badge' },
  { key: 'periode',  header: 'Période' },
  { key: 'statut',   header: 'Statut', type: 'status' },
]);


export const stationRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO,    useValue: { name: 'Gérant de Station', icon: 'local_gas_station', color: C } },
    ],
    children: [
      { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },

      // ── Dashboard ──────────────────────────────────────────────────
      { path: 'tableau-de-bord', component: StationDashboardComponent, title: 'Station — Tableau de bord' },

      // ── Workflow shift ─────────────────────────────────────────────
      { path: 'ouverture-shift', component: OuvertureShiftComponent, title: 'Ouvrir un shift'  },
      { path: 'cloture-shift',   component: ClotureShiftComponent,   title: 'Clôturer le shift' },
      { path: 'creance-rapide',  component: CreanceRapideComponent,  title: 'Saisir une créance' },

      // ── Opérations — données API ────────────────────────────────────
      { path: 'shifts',   component: ShiftsPageComponent,  title: 'Shifts' },
      { path: 'releves',  component: AppListPageComponent, title: "Relevés d'index", resolve: { _page: relevesResolver } },
      { path: 'clients',  component: ClientsPageComponent,  title: 'Clients crédit' },
      { path: 'creances', component: CreancesPageComponent, title: 'Créances'        },
      { path: 'caisse',   component: CaissePageComponent,   title: 'Caisse'           },

      { path: 'jaugeages', component: JaugeagesPageComponent, title: 'Jaugeages'          },
      { path: 'stock',     component: StockCuvesPageComponent, title: 'Niveaux des cuves' },
      { path: 'approvisionnements', component: ApprovissonnementsPageComponent, title: 'Approvisionnements' },
      { path: 'rapports',           component: AppListPageComponent, title: 'Rapports',           data: RAPPORTS_PAGE       },
      { path: 'employes',           component: EmployeesPageComponent, title: 'Employés' },

      { path: '**', component: AppListPageComponent, title: 'Page introuvable',
        data: { title: 'Page introuvable', icon: 'search_off', color: '#64748b', stats: [], actions: [], columns: [], rows: [] } as ListPageData },
    ],
  },
];
