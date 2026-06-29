import { Injectable } from '@angular/core';
import {
  CanActivate,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
} from '@angular/router';
import { AuthService, AppRole } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {

    // 1. Non connecté → login
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return false;
    }

    // ✅ getNormalizedRole() retourne déjà 'ADMIN' | 'TEACHER' | 'STUDENT'
    const userRole = this.authService.getNormalizedRole();

    // 2. Token présent mais rôle illisible → logout
    if (!userRole) {
      this.authService.logout();
      this.router.navigate(['/login']);
      return false;
    }

    const expectedRole = route.data['role'] as AppRole;

    // 3. Pas de rôle requis sur la route → connecté suffit
    if (!expectedRole) return true;

    // 4. Mauvais rôle → rediriger vers SON propre dashboard
    if (userRole !== expectedRole) {
      this.redirectToDashboard(userRole);
      return false;
    }

    return true;
  }

  private redirectToDashboard(role: AppRole): void {
    switch (role) {
      case 'ADMIN':   this.router.navigate(['/admin/home']);   break;
      case 'TEACHER': this.router.navigate(['/prof/home']);    break;
      case 'STUDENT': this.router.navigate(['/student/home']); break;
      default:        this.router.navigate(['/login']);
    }
  }
}