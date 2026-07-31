import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';

import { DashboardComptaPageComponent }      from './pages/dashboard-compta-page.component';
import { OperationsStationsPageComponent }    from './pages/operations-stations-page.component';
import { VersionementsFluxPageComponent }     from './pages/versements-flux-page.component';
import { CreancesRecouvrementPageComponent }  from './pages/creances-recouvrement-page.component';
import { RhMasseSalarialePageComponent }      from './pages/rh-masse-salariale-page.component';
import { DepensesTransportPageComponent }     from './pages/depenses-transport-page.component';
import { AnalyseStationsPageComponent }       from './pages/analyse-stations-page.component';
import { RapportFinancierPageComponent }      from './pages/rapport-financier-page.component';

const MENU: MenuItem[] = [
  // ── Vue générale ──
  { section: 'Général',        label: 'Tableau de bord',      icon: 'dashboard',               route: 'tableau-de-bord'       },
  {                             label: 'Opérations stations',  icon: 'receipt_long',            route: 'operations-stations'   },

  // ── Trésorerie ──
  { section: 'Trésorerie',     label: 'Versements & Flux',    icon: 'swap_horiz',              route: 'versements-flux'       },
  {                             label: 'Créances & Recouv.',   icon: 'account_balance_wallet',  route: 'creances-recouvrement' },

  // ── Analyse ──
  { section: 'Analyse',        label: 'Par station',          icon: 'store',                   route: 'analyse-stations'      },
  {                             label: 'Rapport financier',    icon: 'summarize',               route: 'rapport-financier'     },

  // ── RH & Transport ──
  { section: 'RH & Transport', label: 'Masse salariale',      icon: 'people',                  route: 'rh-masse-salariale'    },
  {                             label: 'Dépenses transport',   icon: 'local_shipping',          route: 'depenses-transport'    },
];

export const comptabiliteRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO,    useValue: { name: 'Comptabilité', icon: 'account_balance', color: '#1976d2' } },
    ],
    children: [
      { path: '',                      redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord',       component: DashboardComptaPageComponent,     title: 'Comptabilité — Tableau de bord'  },
      { path: 'operations-stations',   component: OperationsStationsPageComponent,  title: 'Opérations par Station'          },
      { path: 'versements-flux',       component: VersionementsFluxPageComponent,   title: 'Versements & Flux'               },
      { path: 'creances-recouvrement', component: CreancesRecouvrementPageComponent,title: 'Créances & Recouvrements'        },
      { path: 'rh-masse-salariale',    component: RhMasseSalarialePageComponent,    title: 'RH — Masse salariale'            },
      { path: 'depenses-transport',    component: DepensesTransportPageComponent,   title: 'Dépenses Transport'              },
      { path: 'analyse-stations',      component: AnalyseStationsPageComponent,     title: 'Analyse par Station'             },
      { path: 'rapport-financier',     component: RapportFinancierPageComponent,    title: 'Rapport Financier'               },
      { path: '**',                    redirectTo: 'tableau-de-bord'                                                         },
    ],
  },
];
