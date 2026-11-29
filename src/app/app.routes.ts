import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

// Lazy loading : chaque page est chargée seulement quand on y navigue.
// Le bundle initial est plus léger (Chart.js n'est chargé qu'avec le dashboard).
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./login/login').then((m) => m.Login)
  },
  { path: '', pathMatch: 'full', redirectTo: 'devices' },
  {
    path: 'devices',
    canActivate: [authGuard],
    loadComponent: () => import('./device-list/device-list').then((m) => m.DeviceList)
  },
  {
    // Placée avant 'devices/:id' pour que "new" ne soit pas pris pour un id
    path: 'devices/new',
    canActivate: [authGuard],
    loadComponent: () => import('./device-form/device-form').then((m) => m.DeviceForm)
  },
  {
    path: 'devices/:id/edit',
    canActivate: [authGuard],
    loadComponent: () => import('./device-form/device-form').then((m) => m.DeviceForm)
  },
  {
    path: 'devices/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard)
  },
  {
    path: 'interventions',
    canActivate: [authGuard],
    loadComponent: () => import('./interventions/interventions').then((m) => m.Interventions)
  },
  { path: '**', redirectTo: 'devices' }
];
