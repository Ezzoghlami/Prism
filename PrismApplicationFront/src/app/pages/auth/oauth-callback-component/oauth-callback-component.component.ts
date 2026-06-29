import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, dashboardPathForRole, normalizeRole, UserSession } from '../../../services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  template: `
    <div style="display:flex;justify-content:center;align-items:center;height:100vh;
                font-family:sans-serif;flex-direction:column;gap:16px;">
      <div style="width:40px;height:40px;border:4px solid #e2e8f0;
                  border-top-color:#4f46e5;border-radius:50%;animation:spin 0.8s linear infinite;"></div>
      <p style="color:#64748b;">Connexion en cours...</p>
    </div>
    <style>
      @keyframes spin { to { transform: rotate(360deg); } }
    </style>
  `
})
export class OAuthCallbackComponent implements OnInit {

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}
ngOnInit(): void {
  console.log('=== OAuthCallback chargé ===');

  const token = this.route.snapshot.queryParamMap.get('token');

  if (!token) {
    this.router.navigate(['/login'], { queryParams: { error: 'no_token' } });
    return;
  }

  // ✅ 1. Sauvegarder le token
  this.authService.saveTokenFromOAuth(token);

  // ✅ 2. Lire les infos directement depuis le JWT (pas d'appel backend)
  const session = this.authService.getUserSession();
  console.log('SESSION:', session);

  if (!session || !session.role) {
    this.router.navigate(['/login'], { queryParams: { error: 'invalid_token' } });
    return;
  }

  // ✅ 3. Rediriger vers le bon dashboard
  const role = normalizeRole(session.role);
  const path = dashboardPathForRole(role);
  console.log('Redirect to:', path);

  this.router.navigate([path], { replaceUrl: true });
}

}