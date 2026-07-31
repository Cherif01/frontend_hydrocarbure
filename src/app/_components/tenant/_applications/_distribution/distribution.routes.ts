import { Routes } from '@angular/router';
import { TenantShellComponent } from '../../../../_shared/layouts/tenant-shell/tenant-shell.component';
import { TENANT_MENU, APP_INFO, MenuItem } from '../../../../_shared/layouts/tenant-shell/tenant-menu.token';
import { DashboardDistributionPageComponent } from './pages/dashboard-distribution-page.component';
import { MissionsFournisseurPageComponent }    from './pages/missions-fournisseur-page.component';
import { ReceptionsPageComponent }             from './pages/receptions-page.component';
import { ClientsDistributionPageComponent }    from './pages/clients-distribution-page.component';
import { BonsClientsPageComponent }            from './pages/bons-clients-page.component';
import { NouveauBonPageComponent }             from './pages/nouveau-bon-page.component';

const MENU: MenuItem[] = [
  { section: 'Général', label: 'Tableau de bord',      icon: 'dashboard',      route: 'tableau-de-bord' },
  { section: 'Achats',  label: 'Missions & Commandes', icon: 'local_shipping', route: 'missions'        },
  {                      label: 'Réceptions carburant', icon: 'inventory',      route: 'receptions'      },
  { section: 'Ventes',  label: 'Clients pro',          icon: 'domain',         route: 'clients-pro'     },
  {                      label: 'Bons & Créances',      icon: 'receipt_long',   route: 'bons-clients'    },
  {                      label: 'Nouveau bon',          icon: 'edit_document',  route: 'nouveau-bon'     },
];

export const distributionRoutes: Routes = [
  {
    path: '',
    component: TenantShellComponent,
    providers: [
      { provide: TENANT_MENU, useValue: MENU },
      { provide: APP_INFO, useValue: { name: 'Distribution', icon: 'local_shipping', color: '#f57c00' } },
    ],
    children: [
      { path: '',               redirectTo: 'tableau-de-bord', pathMatch: 'full' },
      { path: 'tableau-de-bord', component: DashboardDistributionPageComponent, title: 'Distribution — Tableau de bord' },
      { path: 'missions',        component: MissionsFournisseurPageComponent,    title: 'Missions & Commandes'           },
      { path: 'receptions',      component: ReceptionsPageComponent,             title: 'Réceptions carburant'           },
      { path: 'clients-pro',     component: ClientsDistributionPageComponent,    title: 'Clients pro — Distribution'    },
      { path: 'bons-clients',    component: BonsClientsPageComponent,            title: 'Bons & Créances clients'        },
      { path: 'nouveau-bon',     component: NouveauBonPageComponent,             title: 'Nouveau bon de commande'         },
      { path: '**',              redirectTo: 'tableau-de-bord'                                                          },
    ],
  },
];
