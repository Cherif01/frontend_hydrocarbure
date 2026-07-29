import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const requiredRoles: string[] = route.data['roles'] ?? [];
  if (auth.canAccessApp(requiredRoles)) return true;
  if (!auth.isLoggedIn()) {
    router.navigate(['/login']);
  } else {
    router.navigate(['/apps']);
  }
  return false;
};
