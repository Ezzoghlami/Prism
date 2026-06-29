
import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { AuthService, AppRole, dashboardPathForRole } from '../../services/auth.service';
import { filter } from 'rxjs';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
  currentRole: any;
  filteredMenuItems: any[] = [];
  userLabel = 'Connected User';
  isUsersMenuOpen = false;
  role: AppRole | null = null;
  profilePhoto: string | null = null;
  adminEstablishmentId: number | null = null;


  @Input() isCollapsed = false;
  @Input() isDarkMode = false;
  @Output() toggle = new EventEmitter<void>();

  constructor(private router: Router, private authService: AuthService) { }

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.refreshUser();
      this.initMenus();
      this.expandMenusFromUrl();
    });

    this.refreshUser();
    this.initMenus();
    this.expandMenusFromUrl();
  }
  onToggle() {
    this.toggle.emit();
  }

  get userPhoto(): string | null {
    return this.authService.getProfilePhotoUrl();
  }

  get userMatricule(): string {
    const session = this.authService.getUserSession();
    const s = session as any;
    return s?.matricule || '';
  }

  get displaySubtitle(): string {
    if (this.currentRole === 'COMPANY') {
      return 'Company';
    }
    return this.userMatricule || this.currentRole || '';
  }

  get initials(): string {
    const session = this.authService.getUserSession();
    const s = session as any;
    // Pour les entreprises : initiales depuis le nom de l'entreprise
    if (s?.company?.name) {
      const words = s.company.name.split(' ').filter(Boolean);
      return (words[0]?.[0] || '') + (words[1]?.[0] || words[0]?.[1] || '');
    }
    const prenom = session?.prenom?.[0];
    const nom = session?.nom?.[0];
    if (prenom || nom) return `${prenom || ''}${nom || ''}`.toUpperCase();
    const words = this.userLabel.split(/[.@_\-\s]+/).filter(Boolean);
    return `${words[0]?.[0] || 'U'}${words[1]?.[0] || ''}`.toUpperCase();
  }

  get userName(): string {
    const session = this.authService.getUserSession();
    const s = session as any;
    // Pour les entreprises : afficher le nom de l'entreprise
    if (s?.company?.name) return s.company.name;
    if (s?.nom && s?.prenom) return `${s.prenom} ${s.nom}`;
    if (s?.nom) return s.nom;
    return 'Utilisateur';
  }

  get dashboardLink(): string {
    return this.role ? dashboardPathForRole(this.role) : '/home';
  }

  get isAdmin(): boolean { return this.role === 'ADMIN'; }
  get isTeacher(): boolean { return this.role === 'TEACHER'; }
  get isStudent(): boolean { return this.role === 'STUDENT'; }

  toggleSubMenu(item: any) {
    if (item.children) item.isOpen = !item.isOpen;
  }

  /** Open parent items (e.g. Academic Store) when the current URL matches a child route — same UX as gestion-store. */
  private expandMenusFromUrl(): void {
    const url = this.router.url.split('?')[0];
    for (const item of this.filteredMenuItems) {
      if (!item?.children?.length) {
        continue;
      }
      const paths = (item.children as Array<{ route: string }>)
        .map((c) => this.getRoleRoute(c.route))
        .sort((a, b) => b.length - a.length);
      item.isOpen = paths.some((p) => url === p || url.startsWith(p + '/'));
    }
  }
  refreshUser() {
    const session = this.authService.getUserSession();
    const token = this.authService.getToken();
    let email = session?.email;
    if (!email && token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1] || ''));
        email = payload?.sub || payload?.email;
      } catch { /* ignore */ }
    }
    this.userLabel = email || 'Connected User';
    this.profilePhoto = this.authService.getProfilePhotoUrl();
    this.role = this.authService.getNormalizedRole();

    const url = this.router.url;
    // Force COMPANY role if on top-level /company route (demo/isolation)
    // but keep ADMIN role if on /admin/company route
    if (url.includes('/company') && !url.includes('/admin/')) {
      this.role = 'COMPANY';
    }

    this.currentRole = this.role;
    this.adminEstablishmentId = this.authService.getCurrentUserEstablishmentId();
  }

  private initMenus() {
    const allMenus: any = {
      ADMIN: [
        { label: 'Home', route: 'home', icon: 'home' },
        {
          label: 'User Management', icon: 'users', children: [
            { label: 'All Users', route: 'users', icon: 'grid' },
            { label: 'Dashboard', route: 'user-management', icon: 'layers' },
          ]
        },
        {
          label: 'Courses', icon: 'book', children: [
            { label: 'All Courses', route: 'courses', icon: 'book' },
            { label: 'Categories', route: 'courses/categories', icon: 'layers' },
          ]
        },
                { label: 'Exams', route: 'exams', icon: 'award' },


        {
          label: 'Academic Store',
          icon: 'layers',
          children: [
            { label: 'Dashboard', route: 'store/dashboard', icon: 'layers' },
            { label: 'Category', route: 'store/categories', icon: 'layers' },
            { label: 'Product', route: 'store/products', icon: 'layers' },
            { label: 'Order', route: 'store/orders-admin', icon: 'layers' },
            { label: 'Invoice PDF Settings', route: 'store/invoice-settings', icon: 'layers' },
            {
              label: 'External Products Import & Moderation',
              route: 'store/external-products',
              icon: 'layers',
            },
            {
              label: 'Course Approval Management',
              route: 'store/training-approvals',
              icon: 'layers',
            },
          ],
        },

        {
          label: 'Internships', icon: 'briefcase', children: [
            { label: 'All internships', route: 'company/liste-stages', icon: 'grid' },
            { label: 'All companies', route: 'entreprises', icon: 'file' },          ]
        },
        {
          label: 'Events', icon: 'events', children: [
            { label: 'View Events', route: 'events/list', icon: 'grid' },
            { label: 'Event Suggestions', route: 'events/suggestions', icon: 'layers' }
          ]
        },
        { label: 'Establishment', route: 'establishment', icon: 'office' }
      ],
      TEACHER: [
        { label: 'Home', route: 'home', icon: 'home' },
        {
          label: 'Courses', icon: 'book', children: [
            { label: 'All Courses', route: 'courses', icon: 'book' },
            { label: 'Categories', route: 'courses/categories', icon: 'layers' },

          ]
        },


        {
          label: 'Exams', icon: 'award', children: [
            { label: 'Exams', route: 'exams', icon: 'award' },
            { label: 'Grades', route: 'exams', queryParams: { tab: 'grades' }, icon: 'grid' },
            { label: 'Reclamations', route: 'exams', queryParams: { tab: 'reclamations' }, icon: 'grid' },
          ]
        },
        {
          label: 'Events', icon: 'events', children: [
            { label: 'View Events', route: 'events/list', icon: 'grid' },
            { label: 'My Invitations', route: 'events/invitations', icon: 'layers' },
            { label: 'My Suggestions', route: 'events/suggestions/my', icon: 'file' }
          ]
        },
        {
          label: 'Academic Store',
          icon: 'layers',
          children: [
            { label: 'Marketplace', route: 'store', icon: 'layers' },
            { label: 'My Purchases', route: 'store/orders', icon: 'layers' },
            { label: 'My Trainings', route: 'store/trainings', icon: 'layers' },
            { label: 'Training Dashboard', route: 'store/training-dashboard', icon: 'layers' },
          ],
        },
        {
          label: 'Internships', icon: 'briefcase', children: [
            { label: 'Supervision Requests', route: 'internship/demandes', icon: 'grid' },
            { label: 'Overview', route: 'internship/dashboard', icon: 'grid' }
          ]
        },
        { label: 'Establishment', route: 'establishment', icon: 'office' }

      ],


      STUDENT: [
        { label: 'Home', route: 'home', icon: 'home' },
        {
          label: 'Courses', icon: 'book', children: [
            { label: 'All Courses', route: 'courses', icon: 'book' },
            { label: 'Categories', route: 'courses/categories', icon: 'layers' },
          ]
        },

        {
          label: 'Exams', icon: 'award', children: [
            { label: 'Exams', route: 'exams', icon: 'award' },
            { label: 'Grades', route: 'exams', queryParams: { tab: 'grades' }, icon: 'grid' },
            { label: 'Reclamations', route: 'exams', queryParams: { tab: 'reclamations' }, icon: 'grid' },
          ]
        },


        {
          label: 'Academic Store',
          icon: 'layers',
          children: [
            { label: 'Marketplace', route: 'store', icon: 'layers' },
            { label: 'My Purchases', route: 'store/orders', icon: 'layers' },
          ],
        },
        {
          label: 'Internships', icon: 'briefcase', children: [
            { label: 'Internship Listings', route: 'internship/cards', icon: 'grid' },
            { label: 'My Applications', route: 'internship/table', icon: 'grid' },
            { label: 'Analytics', route: 'internship/analytics', icon: 'grid' },
            { label: 'CV Analyzer', route: 'internship/examiner-cv', icon: 'grid' },
            { label: 'AI Advisor', route: 'internship/ai-recommendation', icon: 'grid' }
          ]
        },
        {
          label: 'Events', icon: 'events', children: [
            { label: 'View Events', route: 'events/list', icon: 'grid' },
            { label: 'My Invitations', route: 'events/invitations', icon: 'layers' },
            { label: 'My Suggestions', route: 'events/suggestions/my', icon: 'file' }
          ]
        },
        { label: 'Establishment', route: 'establishment', icon: 'office' }



      ],

      COMPANY: [
        { label: 'Home', route: 'home', icon: 'home' },
        { label: 'Post Listing', route: 'internship/lancer', icon: 'grid' },
        { label: 'Applications', route: 'internship/gestion', icon: 'grid' },
        { label: 'My Listings', route: 'internship/liste', icon: 'grid' },
        { label: 'Company Analytics', route: 'internship/dashboard', icon: 'grid' }
      ],

      DEFAULT: [
        { label: 'Home', route: 'login', icon: 'home' },
        { label: 'Support', route: 'support', icon: 'help' }
      ]
    };

    const roleKey = (this.role || 'DEFAULT') as string;
    this.filteredMenuItems = allMenus[roleKey] || allMenus['DEFAULT'];
  }

  getRoleRoute(route: string): string {
    if (route.startsWith('/')) return route;
    const prefix = this.role === 'ADMIN' ? '/admin' :
      this.role === 'TEACHER' ? '/prof' :
        this.role === 'COMPANY' ? '/company' : '/student';
    return `${prefix}/${route}`;
  }
  /** Imperatively navigate to the establishment — uses the fetched ID so it's always current. */
  navigateToEstablishment() {
    if (this.role === 'ADMIN') {
      if (this.adminEstablishmentId != null) {
        this.router.navigate(['/admin', 'establishments', this.adminEstablishmentId, 'dashboard']);
      } else {
        this.router.navigate(['/admin', 'establishments']);
      }
    } else {
      const prefix = this.role === 'TEACHER' ? 'prof' : 'student';
      this.router.navigate([`/${prefix}/establishment`]);
    }
  }


  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}