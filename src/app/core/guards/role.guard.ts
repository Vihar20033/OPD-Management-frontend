import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';
import { UserRole } from '../models/user.model';

/**
 * Role home routes — where each role lands if they try to access a forbidden route.
 */
const ROLE_HOME_MAP: Record<UserRole, string> = {
  [UserRole.ADMIN]: '/admin/dashboard',
  [UserRole.DOCTOR]: '/doctor/queue',
  [UserRole.RECEPTIONIST]: '/receptionist/dashboard',
  [UserRole.PATIENT]: '/patient-portal',
};

/**
 * Functional Role Guard — restricts access based on user roles.
 * On failure, silently redirects the user to their own home route
 * instead of showing an unauthorized page.
 */
export const roleGuard: CanActivateFn = (route, _state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const allowedRoles = route.data['roles'] as UserRole[];

  if (authService.isAuthenticated && authService.hasRole(allowedRoles)) {
    return true;
  }

  // Redirect to the user's own role-specific home (no unauthorized page)
  const userRole = authService.userRole;
  const homeRoute = userRole && ROLE_HOME_MAP[userRole] ? ROLE_HOME_MAP[userRole] : '/dashboard';
  router.navigate([homeRoute]);
  return false;
};
