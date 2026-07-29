import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { AppListPageComponent, ListPageData } from '../../../../_shared/components/app-list-page/app-list-page.component';
import { DashboardPageComponent, DashboardPageData } from '../../../../_shared/components/dashboard-page/dashboard-page.component';
import { OuvertureShiftComponent } from './pages/ouverture-shift.component';
import { ClotureShiftComponent }   from './pages/cloture-shift.component';
import { CreanceRapideComponent }  from './pages/creance-rapide.component';
import {
  shiftsResolver,
  relevesResolver,
  clientsResolver,
  creancesResolver,
  caisseResolver,
  jaugeagesResolver,
  stockCuvesResolver,
  approvisionsResolver,
} from './station-resolvers';

const MENU: MenuItem[] = [
  { section: 'Général',        label: 'Tableau de bord',       icon: 'dashboard',              route: 'tableau-de-bord'    },
  { section: 'Shift du jour',  label: 'Ouvrir un shift',       icon: 'play_circle',            route: 'ouverture-shift'    },
  {                             label: 'Saisir une créance',    icon: 'receipt_long',           route: 'creance-rapide'     },
  {                             label: 'Clôturer le shift',     icon: 'task_alt',               route: 'cloture-shift'      },
  { section: 'Opérations',     label: 'Shifts',                icon: 'schedule',               route: 'shifts'             },
  {                             label: "Relevés d'index",       icon: 'speed',                  route: 'releves'            },
  {                             label: 'Clôtures journalières', icon: 'lock_clock',             route: 'clotures'           },
  { section: 'Stock',          label: 'Jaugeages',             icon: 'water_drop',             route: 'jaugeages'          },
  {                             label: 'Stock cuves',           icon: 'propane_tank',           route: 'stock'              },
  {                             label: 'Approvisionnements',    icon: 'local_shipping',         route: 'approvisionnements' },
  { section: 'Bons carburant', label: 'Bons clients',          icon: 'receipt',                route: 'bons-clients'       },
  {                             label: 'Cartes carburant',      icon: 'credit_card',            route: 'cartes-carburant'   },
  {                             label: 'Créances sur bons',     icon: 'account_balance_wallet', route: 'creances-bons'      },
  { section: 'Commercial',     label: 'Clients crédit',        icon: 'people',                 route: 'clients'            },
  {                             label: 'Créances',              icon: 'money_off',              route: 'creances'           },
  {                             label: 'Caisse',                icon: 'point_of_sale',          route: 'caisse'             },
  { section: 'Boutique',       label: 'Articles',              icon: 'inventory_2',            route: 'articles'           },
  {                             label: 'Ventes boutique',       icon: 'shopping_bag',           route: 'ventes-boutique'    },
  {                             label: 'Caisse boutique',       icon: 'store',                  route: 'caisse-boutique'    },
  { section: 'Rapports',       label: 'Rapports',              icon: 'bar_chart',              route: 'rapports'           },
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

const CLOTURES_PAGE  = emptyPage('Clôtures journalières', 'lock_clock', [
  { key: 'date',      header: 'Date' },
  { key: 'operateur', header: 'Opérateur' },
  { key: 'caTotal',   header: 'CA total (GNF)',  align: 'right', type: 'amount' },
  { key: 'statut',    header: 'Statut',           type: 'status' },
]);

const BONS_PAGE      = emptyPage('Bons carburant clients', 'receipt', [
  { key: 'numBon',   header: 'N° Bon' },
  { key: 'client',   header: 'Client' },
  { key: 'produit',  header: 'Produit' },
  { key: 'quantite', header: 'Quantité (L)', align: 'right', type: 'amount' },
  { key: 'statut',   header: 'Statut',       type: 'status' },
]);
const CARTES_PAGE    = emptyPage('Cartes carburant', 'credit_card', [
  { key: 'numCarte',  header: 'N° Carte' },
  { key: 'titulaire', header: 'Titulaire' },
  { key: 'plafond',   header: 'Plafond (GNF)',  align: 'right', type: 'amount' },
  { key: 'solde',     header: 'Solde (GNF)',    align: 'right', type: 'amount' },
  { key: 'statut',    header: 'Statut',          type: 'status' },
]);
const CREANCES_BONS_PAGE = emptyPage('Créances sur bons carburant', 'account_balance_wallet', [
  { key: 'client',  header: 'Client' },
  { key: 'numBon',  header: 'Bon N°' },
  { key: 'montant', header: 'Montant (GNF)', align: 'right', type: 'amount' },
  { key: 'resteDu', header: 'Reste dû (GNF)', align: 'right', type: 'amount' },
  { key: 'statut',  header: 'Statut',          type: 'status' },
]);
const ARTICLES_PAGE  = emptyPage('Articles boutique', 'inventory_2', [
  { key: 'article',     header: 'Article' },
  { key: 'categorie',   header: 'Catégorie' },
  { key: 'prixUnitaire', header: 'Prix (GNF)', align: 'right', type: 'amount' },
  { key: 'stock',       header: 'Stock',        align: 'center' },
  { key: 'statut',      header: 'Statut',        type: 'status' },
]);
const VENTES_PAGE    = emptyPage('Ventes boutique', 'shopping_bag', [
  { key: 'date',        header: 'Date' },
  { key: 'article',     header: 'Article' },
  { key: 'qte',         header: 'Qté', align: 'center' },
  { key: 'total',       header: 'Total (GNF)', align: 'right', type: 'amount' },
  { key: 'statut',      header: 'Statut',       type: 'status' },
]);
const CAISSE_BOUTIQUE_PAGE = emptyPage('Caisse boutique', 'store', [
  { key: 'date',   header: 'Date' },
  { key: 'ventes', header: 'Ventes (GNF)', align: 'right', type: 'amount' },
  { key: 'statut', header: 'Statut',       type: 'status' },
]);
const RAPPORTS_PAGE  = emptyPage('Rapports station', 'bar_chart', [
  { key: 'rapport',  header: 'Rapport' },
  { key: 'type',     header: 'Type',   type: 'badge' },
  { key: 'periode',  header: 'Période' },
  { key: 'statut',   header: 'Statut', type: 'status' },
]);

// Dashboard statique (en attente d'endpoint agrégé)
const STATION_DASH: DashboardPageData = {
  title: 'Tableau de bord Station', icon: 'local_gas_station', color: C, period: '',
  kpis: [
    { label: 'Volume du jour',    value: '—', icon: 'water_drop',             color: C         },
    { label: 'CA du jour',        value: '—', icon: 'payments',               color: '#1976d2' },
    { label: 'Créances en cours', value: '—', icon: 'account_balance_wallet', color: '#f59e0b' },
    { label: 'Shifts actifs',     value: '—', icon: 'schedule',               color: '#10b981' },
  ],
  chart: {
    title: 'Ventes par produit',
    icon: 'local_gas_station',
    bars: [],
  },
  gauges: {
    title: 'Niveaux des cuves',
    icon: 'propane_tank',
    items: [],
  },
  activity: {
    title: "Activité de la journée",
    icon: 'receipt',
    events: [],
  },
  status: {
    title: 'État de la station',
    icon: 'verified',
    items: [],
  },
};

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
      { path: 'tableau-de-bord', component: DashboardPageComponent, title: 'Station — Tableau de bord', data: STATION_DASH },

      // ── Workflow shift ─────────────────────────────────────────────
      { path: 'ouverture-shift', component: OuvertureShiftComponent, title: 'Ouvrir un shift'  },
      { path: 'cloture-shift',   component: ClotureShiftComponent,   title: 'Clôturer le shift' },
      { path: 'creance-rapide',  component: CreanceRapideComponent,  title: 'Saisir une créance' },

      // ── Opérations — données API ────────────────────────────────────
      { path: 'shifts',   component: AppListPageComponent, title: 'Shifts',          resolve: { _page: shiftsResolver  } },
      { path: 'releves',  component: AppListPageComponent, title: "Relevés d'index", resolve: { _page: relevesResolver } },
      { path: 'clients',  component: AppListPageComponent, title: 'Clients crédit',  resolve: { _page: clientsResolver } },
      { path: 'creances', component: AppListPageComponent, title: 'Créances',        resolve: { _page: creancesResolver } },
      { path: 'caisse',   component: AppListPageComponent, title: 'Caisse',          resolve: { _page: caisseResolver  } },

      // ── Pages sans endpoint API — tableau vide ─────────────────────
      { path: 'clotures',           component: AppListPageComponent, title: 'Clôtures',          data: CLOTURES_PAGE       },
      { path: 'jaugeages',          component: AppListPageComponent, title: 'Jaugeages',          resolve: { _page: jaugeagesResolver    } },
      { path: 'stock',              component: AppListPageComponent, title: 'Stock',              resolve: { _page: stockCuvesResolver   } },
      { path: 'approvisionnements', component: AppListPageComponent, title: 'Approvisionnements', resolve: { _page: approvisionsResolver } },
      { path: 'bons-clients',       component: AppListPageComponent, title: 'Bons clients',       data: BONS_PAGE           },
      { path: 'cartes-carburant',   component: AppListPageComponent, title: 'Cartes carburant',   data: CARTES_PAGE         },
      { path: 'creances-bons',      component: AppListPageComponent, title: 'Créances sur bons',  data: CREANCES_BONS_PAGE  },
      { path: 'articles',           component: AppListPageComponent, title: 'Articles',           data: ARTICLES_PAGE       },
      { path: 'ventes-boutique',    component: AppListPageComponent, title: 'Ventes boutique',    data: VENTES_PAGE         },
      { path: 'caisse-boutique',    component: AppListPageComponent, title: 'Caisse boutique',    data: CAISSE_BOUTIQUE_PAGE },
      { path: 'rapports',           component: AppListPageComponent, title: 'Rapports',           data: RAPPORTS_PAGE       },

      { path: '**', component: AppListPageComponent, title: 'Page introuvable',
        data: { title: 'Page introuvable', icon: 'search_off', color: '#64748b', stats: [], actions: [], columns: [], rows: [] } as ListPageData },
    ],
  },
];
