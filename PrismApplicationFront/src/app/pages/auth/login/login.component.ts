import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import {
  AuthService,
  dashboardPathForRole,
  normalizeRole,
  LoginResponse
} from '../../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})

export class LoginComponent implements OnInit {
  credentials = { email: '', password: '' };
  companyCredentials = { email: '', password: '' };
  errorMsg = '';
  infoMsg = '';
  loading = false;
  rememberMe = false;
  showPassword = false;
  showCompanyPassword = false;
  activeTab: 'classic' | 'company' | 'face' = 'classic';

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit() {
    const registered = this.route.snapshot.queryParamMap.get('registered');
    if (registered === 'pending') {
      this.infoMsg = 'Registration received. Your account is pending admin approval.';
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { registered: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    }

    const error = this.route.snapshot.queryParamMap.get('error');
    const requiredProvider = this.route.snapshot.queryParamMap.get('required');

    if (error) {
      if (error === 'wrong_provider') {
        const providerName = requiredProvider
          ? (requiredProvider.charAt(0).toUpperCase() + requiredProvider.slice(1))
          : 'the original provider';
        this.errorMsg = `This account is linked to ${providerName}. Please login with the correct provider.`;
      } else if (error === 'email_pending') {
        this.errorMsg = 'This email is already registered and is currently pending admin approval.';
      } else if (error === 'account_disabled') {
        this.errorMsg = 'Your account is disabled. Please contact support.';
      } else if (error === 'email_not_provided') {
        this.errorMsg = 'Email not provided by the social provider. Please try again or use another method.';
      } else if (error === 'oauth_failed') {
        this.errorMsg = 'Authentication with the social provider failed.';
      } else if (error === 'server_error') {
        this.errorMsg = 'A server error occurred during authentication. Please try again later.';
      } else {
        this.errorMsg = 'An unexpected authentication error occurred.';
      }

      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { error: null, required: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    }
  }

  login() {
    this.errorMsg = '';
    this.loading = true;

    this.credentials.email = this.credentials.email.trim();
    this.authService.login(this.credentials).subscribe({
      next: (res: LoginResponse) => {
        const token = res?.token || '';
        if (!token) {
          this.errorMsg = 'Login succeeded but token is missing in response.';
          this.loading = false;
          return;
        }
        this.authService.saveSessionFromLogin(res);

        const rawStatus = (
          res.statut || res.status ||
          this.authService.getAccountStatus() || ''
        ).toUpperCase();

        if (rawStatus === 'PENDING') {
          this.authService.logout();
          this.errorMsg = 'Your account is pending approval by an administrator.';
          this.loading = false;
          return;
        }
        if (rawStatus === 'BLOCKED') {
          this.authService.logout();
          this.errorMsg = 'Your account has been blocked. Contact support.';
          this.loading = false;
          return;
        }
        if (rawStatus === 'SUSPENDED') {
          this.authService.logout();
          this.errorMsg = 'Your account is temporarily suspended. Contact support.';
          this.loading = false;
          return;
        }

        const role =
          this.authService.getNormalizedRole() ??
          normalizeRole(String(res.role || ''));

        if (!role) {
          this.errorMsg = 'Your account role is not recognized. Contact support.';
          this.authService.logout();
          this.loading = false;
          return;
        }

        this.router.navigate([dashboardPathForRole(role)]);
        this.loading = false;
      },
      error: (err) => {
        const data = err?.error;
        if (err?.status === 429) {
          const seconds = data?.retryAfterSeconds || 0;
          const minutes = Math.ceil(seconds / 60);
          this.errorMsg = `Too many failed attempts. Try again in ${minutes} minute(s).`;
          this.loading = false;
          return;
        }
        if (data?.remainingAttempts !== undefined && data.remainingAttempts > 0) {
          this.errorMsg = `${data?.error || 'Invalid credentials'} — ${data.remainingAttempts} attempt(s) remaining.`;
          this.loading = false;
          return;
        }
        this.errorMsg =
          data?.error || data?.message || err?.message || 'Invalid credentials';
        this.loading = false;
      },
    });
  }

  loginEntreprise() {
    this.errorMsg = '';
    this.loading = true;
    this.companyCredentials.email = this.companyCredentials.email.trim();

    this.authService.loginEntreprise(this.companyCredentials).subscribe({
      next: (res: any) => {
        const token = res?.token || '';
        if (!token) {
          this.errorMsg = 'Login succeeded but token is missing.';
          this.loading = false;
          return;
        }
        const rawStatus = (res.statut || '').toUpperCase();
        if (rawStatus === 'PENDING') {
          this.errorMsg = 'Your company account is pending approval by an administrator.';
          this.loading = false;
          return;
        }
        if (rawStatus === 'BLOCKED') {
          this.errorMsg = 'Your company account is blocked. Contact support.';
          this.loading = false;
          return;
        }
        this.authService.saveSessionFromLogin(res);
this.router.navigate(['/company/home']);
        this.loading = false;
      },
      error: (err) => {
        const data = err?.error;
        if (err?.status === 429) {
          const seconds = data?.retryAfterSeconds || 0;
          const minutes = Math.ceil(seconds / 60);
          this.errorMsg = `Too many failed attempts. Try again in ${minutes} minute(s).`;
          this.loading = false;
          return;
        }
        this.errorMsg = data?.error || data?.message || err?.message || 'Invalid credentials';
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.activeTab = 'classic';
  }

  onFaceLoginSuccess(userData: any): void {
    const rawStatus = (userData.statut || userData.status || '').toUpperCase();

    if (rawStatus === 'PENDING') {
      this.errorMsg = 'Your account is pending approval by an administrator.';
      return;
    }
    if (rawStatus === 'BLOCKED') {
      this.errorMsg = 'Your account has been blocked. Contact support.';
      return;
    }
    if (rawStatus === 'SUSPENDED') {
      this.errorMsg = 'Your account is temporarily suspended. Contact support.';
      return;
    }

    this.authService.saveSessionFromLogin(userData);
    const role =
      this.authService.getNormalizedRole() ??
      normalizeRole(String(userData.role || ''));

    if (!role) {
      this.errorMsg = 'Your account role is not recognized. Contact support.';
      this.authService.logout();
      return;
    }
    this.router.navigate([dashboardPathForRole(role)]);
  }

  loginWithGoogle(): void {
    window.location.href = 'https://tableful-musky-severity.ngrok-free.dev/oauth2/authorization/google?prompt=select_account';
  }

  loginWithGithub(): void {
    window.location.href = 'https://tableful-musky-severity.ngrok-free.dev/oauth2/authorization/github?prompt=select_account';
  }
}