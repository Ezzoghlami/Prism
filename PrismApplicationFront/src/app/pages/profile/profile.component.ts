import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { AuthService, normalizeRole, UserSession } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';

export interface LangOption {
  code:   string;
  label:  string;
  native: string;
  flag:   string;
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit, OnDestroy {

  // ── Session / UI ─────────────────────────────────────────────────────────
  user:     UserSession | null = null;
  photoUrl: string | null      = null;
  isDark                       = false;

  // ── Language dropdown ─────────────────────────────────────────────────────
  showLangDropdown = false;
  currentLangCode  = 'EN';
  currentLang      = 'English (EN)';
  langDropdownTop  = 0;
  langDropdownLeft = 0;

  languages: LangOption[] = [
    { code: 'EN', label: 'English', native: 'English',  flag: '🇬🇧' },
    { code: 'FR', label: 'French',  native: 'Français', flag: '🇫🇷' },
    { code: 'AR', label: 'Arabic',  native: 'العربية',  flag: '🇸🇦' },
  ];

  // ── Photo modal ───────────────────────────────────────────────────────────
  showPhotoModal      = false;
  pendingPhotoPreview = '';
  pendingPhotoFile:   File | null = null;
  isUploadingPhoto    = false;
  uploadProgress      = 0;
  photoError          = '';

  // ── Password modal ────────────────────────────────────────────────────────
  showPasswordModal  = false;
  oldPassword        = '';
  newPassword        = '';
  confirmPassword    = '';
  passwordError      = '';
  passwordSuccess    = false;
  isChangingPassword = false;
  showOldPwd         = false;
  showNewPwd         = false;
  showConfirmPwd     = false;

  constructor(
    private router:             Router,
    private authService:        AuthService,
    private translationService: TranslationService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    this.user     = this.authService.getUserSession();
    this.photoUrl = this.authService.getProfilePhotoUrl();

    if (isPlatformBrowser(this.platformId)) {
      this.isDark = localStorage.getItem('darkMode') === 'true';
      const saved = localStorage.getItem('lang') || 'EN';
      this.setLangDisplay(saved);
    }
  }

  ngOnDestroy(): void {}

  // ── Close dropdown when clicking outside ─────────────────────────────────
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('[data-lang-dropdown]')) {
      this.showLangDropdown = false;
    }
  }

  // ── Navigation ────────────────────────────────────────────────────────────
  goBack(): void {
    const role = normalizeRole(this.user?.role);
    const paths: Record<string, string> = {
      ADMIN:   '/admin/home',
      TEACHER: '/prof/home',
      STUDENT: '/student/home',
    };
    this.router.navigate([paths[role ?? ''] || '/']);
  }

  // ── Role / Status helpers ─────────────────────────────────────────────────
  get isStudent(): boolean {
    const r = (this.user?.role || '').toUpperCase();
    return r === 'STUDENT' || r === 'ETUDIANT';
  }

  get isAdmin(): boolean {
    return (this.user?.role || '').toUpperCase() === 'ADMIN';
  }

  get isTeacher(): boolean {
    const r = (this.user?.role || '').toUpperCase();
    return r === 'TEACHER' || r === 'ENSEIGNANT';
  }

  get formattedStartDate(): string {
    if (!this.user?.startDate) return '—';
    return new Date(this.user.startDate).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  }

  // ── Display helpers ───────────────────────────────────────────────────────
  getInitials(): string {
    const p = (this.user?.prenom || '')[0] || '';
    const n = (this.user?.nom    || '')[0] || '';
    return (p + n).toUpperCase() || 'U';
  }

  roleLabel(): string {
    const map: Record<string, string> = {
      ADMIN:      'Administrator',
      TEACHER:    'Teacher',
      ENSEIGNANT: 'Teacher',
      STUDENT:    'Student',
      ETUDIANT:   'Student',
    };
    return map[(this.user?.role || '').toUpperCase()] || this.user?.role || '—';
  }

  statusColor(): string {
    const s = (this.user?.statut || this.user?.status || '').toUpperCase();
    const map: Record<string, string> = {
      ACTIVE:   'bg-green-100 text-green-700',
      PENDING:  'bg-amber-100 text-amber-700',
      BLOCKED:  'bg-red-100 text-red-600',
      INACTIVE: 'bg-slate-100 text-slate-500',
    };
    return map[s] || 'bg-slate-100 text-slate-500';
  }

  statusLabel(): string {
    const s = (this.user?.statut || this.user?.status || '').toUpperCase();
    const map: Record<string, string> = {
      ACTIVE:   'Active',
      PENDING:  'Pending',
      BLOCKED:  'Blocked',
      INACTIVE: 'Inactive',
    };
    return map[s] || s;
  }

  roleColorClass(): string {
    const r = (this.user?.role || '').toUpperCase();
    if (r === 'ADMIN')                         return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    if (r === 'TEACHER' || r === 'ENSEIGNANT') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300';
    if (r === 'STUDENT' || r === 'ETUDIANT')   return 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300';
    return 'bg-slate-100 text-slate-600';
  }

  // ── Dark mode ─────────────────────────────────────────────────────────────
  toggleDark(): void {
    this.isDark = !this.isDark;
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('darkMode', String(this.isDark));
      document.documentElement.classList.toggle('dark', this.isDark);
    }
  }

  // ── Language selector ─────────────────────────────────────────────────────
  toggleLangDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.showLangDropdown = !this.showLangDropdown;

    if (this.showLangDropdown) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      this.langDropdownTop  = rect.bottom + 8;
      this.langDropdownLeft = rect.left;
    }
  }

  selectLanguage(lang: LangOption, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.showLangDropdown = false;
    this.currentLangCode  = lang.code;
    this.currentLang      = `${lang.label} (${lang.code})`;

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('lang', lang.code);
      document.documentElement.setAttribute('dir',  lang.code === 'AR' ? 'rtl' : 'ltr');
      document.documentElement.setAttribute('lang', lang.code.toLowerCase());
    }

    this.translationService.setLanguage(lang.code);
  }

  private setLangDisplay(code: string): void {
    const found = this.languages.find(l => l.code === code);
    if (found) {
      this.currentLangCode = found.code;
      this.currentLang     = `${found.label} (${found.code})`;
    }
  }

  // ── Photo upload ──────────────────────────────────────────────────────────
  onPhotoSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file  = input.files?.[0];
    if (!file) return;

    this.pendingPhotoFile = file;
    this.photoError       = '';

    const reader = new FileReader();
    reader.onload = (e) => {
      this.pendingPhotoPreview = e.target?.result as string;
      this.showPhotoModal      = true;
    };
    reader.readAsDataURL(file);

    input.value = '';
  }

  cancelPhotoChange(): void {
    if (this.isUploadingPhoto) return;
    this.showPhotoModal      = false;
    this.pendingPhotoPreview = '';
    this.pendingPhotoFile    = null;
    this.photoError          = '';
  }

  confirmPhotoChange(): void {
    if (!this.pendingPhotoFile || this.isUploadingPhoto) return;

    this.isUploadingPhoto = true;
    this.uploadProgress   = 0;
    this.photoError       = '';

    const token = this.authService.getToken();
    if (!token) {
      this.photoError       = 'Session expired. Please log in again.';
      this.isUploadingPhoto = false;
      return;
    }

    const formData = new FormData();
    formData.append('photo', this.pendingPhotoFile);

    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        this.uploadProgress = Math.round((e.loaded / e.total) * 100);
      }
    };

    xhr.onload = () => {
      this.isUploadingPhoto = false;
      if (xhr.status >= 200 && xhr.status < 300) {
        let newUrl: string;
        try {
          const data = JSON.parse(xhr.responseText);
          newUrl = data?.photoUrl || this.pendingPhotoPreview;
        } catch {
          newUrl = this.pendingPhotoPreview;
        }

        this.photoUrl = newUrl;

        const session = this.authService.getUserSession();
        if (session) {
          session.photo = newUrl;
          this.authService.saveUserSession(session);
        }

        if (isPlatformBrowser(this.platformId)) {
          window.dispatchEvent(new CustomEvent('profile-photo-updated', {
            detail: { photoUrl: newUrl }
          }));
        }

        this.showPhotoModal      = false;
        this.pendingPhotoPreview = '';
        this.pendingPhotoFile    = null;

      } else {
        this.photoError = xhr.status === 401
          ? 'Session expired. Please log in again.'
          : `Upload failed (${xhr.status}). Photo saved locally only.`;

        this.photoUrl = this.pendingPhotoPreview;
        const session = this.authService.getUserSession();
        if (session) {
          session.photo = this.pendingPhotoPreview;
          this.authService.saveUserSession(session);
        }
        if (isPlatformBrowser(this.platformId)) {
          window.dispatchEvent(new CustomEvent('profile-photo-updated', {
            detail: { photoUrl: this.pendingPhotoPreview }
          }));
        }
        setTimeout(() => {
          this.showPhotoModal      = false;
          this.pendingPhotoPreview = '';
          this.pendingPhotoFile    = null;
          this.photoError          = '';
        }, 2000);
      }
    };

    xhr.onerror = () => {
      this.isUploadingPhoto = false;
      this.photoUrl = this.pendingPhotoPreview;
      const session = this.authService.getUserSession();
      if (session) {
        session.photo = this.pendingPhotoPreview;
        this.authService.saveUserSession(session);
      }
      if (isPlatformBrowser(this.platformId)) {
        window.dispatchEvent(new CustomEvent('profile-photo-updated', {
          detail: { photoUrl: this.pendingPhotoPreview }
        }));
      }
      this.showPhotoModal      = false;
      this.pendingPhotoPreview = '';
      this.pendingPhotoFile    = null;
    };

    xhr.open('POST', 'https://tableful-musky-severity.ngrok-free.dev/api/users/upload-photo');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.send(formData);
  }

  // ── Password modal ────────────────────────────────────────────────────────
  openChangePassword(): void {
    this.resetPasswordForm();
    this.showPasswordModal = true;
  }

  closePasswordModal(): void {
    this.showPasswordModal = false;
    this.resetPasswordForm();
  }

  clearPasswordError(): void {
    this.passwordError   = '';
    this.passwordSuccess = false;
  }

  get passwordStrength(): number {
    const p = this.newPassword;
    if (!p) return 0;
    let score = 0;
    if (p.length >= 8)           score++;
    if (/[A-Z]/.test(p))        score++;
    if (/[0-9]/.test(p))        score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return score;
  }

  get passwordStrengthLabel(): string {
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    return labels[this.passwordStrength] || '';
  }

  submitChangePassword(): void {
    this.passwordError   = '';
    this.passwordSuccess = false;

    if (!this.oldPassword) {
      this.passwordError = 'Please enter your current password.';
      return;
    }
    if (!this.newPassword) {
      this.passwordError = 'Please enter a new password.';
      return;
    }
    if (this.newPassword.length < 8) {
      this.passwordError = 'New password must be at least 8 characters.';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.passwordError = 'New passwords do not match.';
      return;
    }
    const pwdPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
    if (!pwdPattern.test(this.newPassword)) {
      this.passwordError = 'New password must include uppercase, lowercase, and a number.';
      return;
    }
    if (this.oldPassword === this.newPassword) {
      this.passwordError = 'New password must be different from your current password.';
      return;
    }

    this.isChangingPassword = true;

    this.authService.changePassword(this.oldPassword, this.newPassword).subscribe({
      next: () => {
        this.isChangingPassword = false;
        this.passwordSuccess    = true;
        setTimeout(() => this.closePasswordModal(), 1800);
      },
      error: (err) => {
        this.isChangingPassword = false;
        if (err.status === 401) {
          this.passwordError = 'Current password is incorrect. Please try again.';
        } else if (err.status === 400) {
          this.passwordError = err.error?.error || 'Invalid request.';
        } else {
          this.passwordError = 'An error occurred. Please try again.';
        }
      },
    });
  }

  private resetPasswordForm(): void {
    this.oldPassword        = '';
    this.newPassword        = '';
    this.confirmPassword    = '';
    this.passwordError      = '';
    this.passwordSuccess    = false;
    this.isChangingPassword = false;
    this.showOldPwd         = false;
    this.showNewPwd         = false;
    this.showConfirmPwd     = false;
  }

  // ── Logout ────────────────────────────────────────────────────────────────
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}