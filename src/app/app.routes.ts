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
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard)
  },
  { path: '**', redirectTo: '' }
];
