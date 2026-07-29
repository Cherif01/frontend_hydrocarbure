import { Routes } from '@angular/router';
import { authGuard } from './_shared/guards/auth.guard';
import { adminGuard } from './_shared/guards/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./_shared/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'apps',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./_shared/pages/apps-dashboard/apps-dashboard.component').then(
        (m) => m.AppsDashboardComponent,
      ),
  },
  {
    path: 'administration',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./_components/tenant/_applications/_administration/administration.routes').then(
        (m) => m.administrationRoutes,
      ),
  },
  {
    path: 'comptabilite',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./_components/tenant/_applications/_comptabilite/comptabilite.routes').then(
        (m) => m.comptabiliteRoutes,
      ),
  },
  {
    path: 'station',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./_components/tenant/_applications/_gerant_station/station.routes').then(
        (m) => m.stationRoutes,
      ),
  },
  {
    path: 'distribution',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./_components/tenant/_applications/_distribution/distribution.routes').then(
        (m) => m.distributionRoutes,
      ),
  },
  {
    path: 'rh',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./_components/tenant/_applications/_rh/rh.routes').then(
        (m) => m.rhRoutes,
      ),
  },
  {
    path: 'pilotage',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./_components/tenant/_applications/_pilotage/pilotage.routes').then(
        (m) => m.pilotageRoutes,
      ),
  },
  {
    path: '**',
    loadComponent: () =>
      import('./_shared/pages/notfound-public/notfound-public.component').then(
        (m) => m.NotfoundPublicComponent,
      ),
  },
];
