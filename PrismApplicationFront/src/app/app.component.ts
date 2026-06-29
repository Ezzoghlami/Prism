import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { filter } from 'rxjs/operators';
import { interval, Subscription } from 'rxjs';
import { TranslationService } from './services/translation.service';
import { AuthService, UserSession } from './services/auth.service';
import { UserService } from './services/user.service';
import { PrismApiService, StoreNotificationResponse } from './services/prism-api.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})


export class AppComponent implements OnInit, OnDestroy {
  isSidebarCollapsed = false;
  isDarkMode = false;
  showLayout = false;
  currentUser: UserSession | null = null;
  currentLanguage = 'EN';
  isLangMenuOpen = false;
  @ViewChild('notifPanel') notifPanel!: ElementRef;
  pendingCount = 0;
  showNotifPanel = false;
  pendingUsers: any[] = [];
  pendingEntreprises: any[] = [];
  pendingEntreprisesCount = 0;
  storeNotifications: StoreNotificationResponse[] = [];
  storeUnreadCount = 0;

  private pollingSubscription: Subscription | null = null;

  constructor(
    public router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private translationService: TranslationService,
    private authService: AuthService,
    private userService: UserService,
    private prismApi: PrismApiService,
    private eRef: ElementRef
  ) { }

  ngOnInit(): void {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects;
      const excluded = ['/login', '/register', '/forgot-password',
        '/edit-password', '/verify-email', '/oauth-register',
        '/404', '/not-found'];
      this.showLayout = !excluded.some(r => url.includes(r));
      this.loadCurrentUser();
      if (this.showLayout) {
        this.startPolling();
      } else {
        this.stopPolling();
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      this.isDarkMode = localStorage.getItem('darkMode') === 'true';
      this.applyDarkMode();
      const savedLang = localStorage.getItem('lang') || 'EN';
      this.currentLanguage = savedLang;
      this.translationService.setLanguage(savedLang);
    }

    this.loadCurrentUser();
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  // ── Polling ───────────────────────────────────────────────────────────────

  private startPolling(): void {
    if (this.pollingSubscription) return;

    const session = this.authService.getUserSession();
    const role = (session as any)?.role;
    if (role !== 'ADMIN' && role !== 'ENSEIGNANT') return;

    if (role === 'ADMIN') {
      this.checkPendingUsers();
      this.loadStoreNotifications();
    } else {
      this.loadStoreNotifications();
    }
    this.pollingSubscription = interval(30000).subscribe(() => {
      if (role === 'ADMIN') {
        this.checkPendingUsers();
      }
      this.loadStoreNotifications();
    });
  }
  private stopPolling(): void {
    this.pollingSubscription?.unsubscribe();
    this.pollingSubscription = null;
  }

  @HostListener('document:click', ['$event'])
  clickOutside(event: Event) {
    const target = event.target as HTMLElement;

    const clickedInsidePanel =
      this.notifPanel && this.notifPanel.nativeElement.contains(target);

    const clickedButton = target.closest('#notifBtn');

    if (!clickedInsidePanel && !clickedButton) {
      this.showNotifPanel = false;
    }
  }
  private checkPendingUsers(): void {
    const session = this.authService.getUserSession();
    if ((session as any)?.role !== 'ADMIN') return;

    const adminId = (session as any)?.id;
    if (!adminId) return;

    // Pending users
    this.userService.getAll(0).subscribe({
      next: (data) => {
        const adminUser = data.find((u: any) => u.id === adminId);
        const estId = adminUser?.establishment?.id
          ?? (adminUser as any)?.department?.establishment?.id
          ?? null;
        
        if (estId) {
          this.userService.getPendingByEstablishment(estId).subscribe({
            next: (pending) => {
              this.pendingUsers = pending;
              this.updateTotalCount();
            },
            error: (err) => console.error('getPendingByEstablishment error:', err)
          });
        } else {
          this.userService.getPending().subscribe({
            next: (pending) => {
              this.pendingUsers = pending;
              this.updateTotalCount();
            },
            error: (err) => console.error('getPending error:', err)
          });
        }
      }
    });

    // Pending entreprises (nouveau)
    this.userService.getPendingEntreprises().subscribe({
      next: (data) => {
        this.pendingEntreprises = data;
        this.updateTotalCount();
      },
      error: (err) => console.error('getPendingEntreprises error:', err)
    });
  }

  private updateTotalCount(): void {
    this.pendingCount = this.pendingUsers.length + this.pendingEntreprises.length;
  }

  approveEntreprise(id: number): void {
    this.userService.approveEntreprise(id).subscribe(() => {
      this.pendingEntreprises = this.pendingEntreprises.filter(e => e.idEntreprise !== id);
      this.updateTotalCount();
    });
  }

  rejectEntreprise(id: number): void {
    this.userService.rejectEntreprise(id).subscribe(() => {
      this.pendingEntreprises = this.pendingEntreprises.filter(e => e.idEntreprise !== id);
      this.updateTotalCount();
    });
  }

  toggleNotifPanel(): void {
    this.showNotifPanel = !this.showNotifPanel;
    if (this.showNotifPanel) {
      this.loadStoreNotifications();
    }
  }

  markStoreNotifAsRead(item: StoreNotificationResponse): void {
    if (item.read) {
      return;
    }
    this.prismApi.markStoreNotificationRead(item.id).subscribe({
      next: () => this.loadStoreNotifications(),
    });
  }

  markAllStoreNotifAsRead(): void {
    this.prismApi.markAllStoreNotificationsRead().subscribe({
      next: () => this.loadStoreNotifications(),
    });
  }

  get totalHeaderNotificationsCount(): number {
    return this.isAdminRole ? this.pendingCount + this.storeUnreadCount : this.storeUnreadCount;
  }

  get storePendingNotificationsCount(): number {
    return (this.storeNotifications ?? []).filter((n) => !n.read).length;
  }

  get isStoreRole(): boolean {
    const role = (this.currentUser as any)?.role;
    return role === 'ADMIN' || role === 'ENSEIGNANT';
  }

  get isAdminRole(): boolean {
    return (this.currentUser as any)?.role === 'ADMIN';
  }

  get visiblePendingUsers(): any[] {
    return this.isAdminRole ? this.pendingUsers : [];
  }

  get visiblePendingEntreprises(): any[] {
    return this.isAdminRole ? this.pendingEntreprises : [];
  }

  get hasAnyVisibleNotification(): boolean {
    return this.storeNotifications.length > 0
      || this.visiblePendingUsers.length > 0
      || this.visiblePendingEntreprises.length > 0;
  }

  private loadStoreNotifications(): void {
    const session = this.authService.getUserSession();
    const role = (session as any)?.role;
    if (role !== 'ADMIN' && role !== 'ENSEIGNANT') {
      this.storeNotifications = [];
      this.storeUnreadCount = 0;
      return;
    }
    this.prismApi.getMyStoreUnreadCount().subscribe({
      next: (res) => {
        this.storeUnreadCount = res?.unread ?? 0;
      },
      error: () => {
        this.storeUnreadCount = 0;
      },
    });
    this.prismApi.getMyStoreNotifications().subscribe({
      next: (rows) => {
        this.storeNotifications = rows ?? [];
      },
      error: () => {
        this.storeNotifications = [];
      },
    });
  }

  goToUser(userId: number): void {
    this.showNotifPanel = false;
    this.router.navigate(['/admin/users', userId, 'view']);
  }

  goToAllIndividuals(): void {
    this.showNotifPanel = false;
    this.router.navigate(['/admin/users']);
  }

  goToAllCompanies(): void {
    this.showNotifPanel = false;
    this.router.navigate(['/admin/entreprises']);
  }

  // ── User helpers ──────────────────────────────────────────────────────────

  private loadCurrentUser(): void {
    this.currentUser = this.authService.getUserSession();
  }

  get userPhoto(): string | null {
    return this.authService.getProfilePhotoUrl();
  }

  getInitials(): string {
    const p = (this.currentUser?.prenom || '')[0] || '';
    const n = (this.currentUser?.nom || '')[0] || '';
    return (p + n).toUpperCase() || 'U';
  }

  goToProfile(): void {
    this.router.navigate(['/profile']);
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  toggleDarkMode(): void {
    this.isDarkMode = !this.isDarkMode;
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('darkMode', this.isDarkMode.toString());
      this.applyDarkMode();
    }
  }

  private applyDarkMode(): void {
    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.classList.toggle('dark', this.isDarkMode);
      document.body.classList.toggle('dark', this.isDarkMode);
    }
  }

  toggleLangMenu(): void {
    this.isLangMenuOpen = !this.isLangMenuOpen;
  }

  setLanguage(lang: string): void {
    this.currentLanguage = lang;
    this.isLangMenuOpen = false;
    this.translationService.setLanguage(lang);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('lang', lang);
    }
  }
}