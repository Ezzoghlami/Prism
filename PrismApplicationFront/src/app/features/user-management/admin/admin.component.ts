import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HostListener } from '@angular/core';
import { UserService, User } from '../../../services/user.service';
import { PrismExportService } from '../../../services/prism-export.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-user-management-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})

export class UserManagementAdminComponent implements OnInit {

  users: User[]         = [];
  filteredUsers: User[] = [];
  allUsers: User[]      = [];
  loading               = false;
  errorMsg              = '';
  showExportMenu        = false;
  showTrash             = false;
  activeFilter: { term?: string; filter?: string } = {};
  
  adminEstablishment: any = null;
  public adminEstablishmentId: number | null = null; 

  @ViewChild('exportDropdown') exportDropdown!: ElementRef;

  constructor(
    private userService:   UserService,
    private router:        Router,
    private exportService: PrismExportService,
    private authService:   AuthService        // ✅ injecte
  ) {}

  ngOnInit(): void { this.loadAdminThenUsers(); }
loadAdminThenUsers(): void {
  this.loading = true;

  this.userService.getAll(0).subscribe({
    next: (data) => {
      const session = this.authService.getUserSession();
      const adminId = session?.id;

      const adminUser = data.find((u: any) => u.id === adminId);
      this.adminEstablishment = adminUser?.establishment
                             ?? adminUser?.department?.establishment
                             ?? null;
      const estId = this.adminEstablishment?.id ?? null;
      this.adminEstablishmentId = estId;
      
      console.log('Establishment ID résolu:', estId);

      const filtered = estId
        ? data.filter((u: any) => {
            const match = u.establishment?.id === estId ||
                          u.department?.establishment?.id === estId;
            const isPendingNoEst = u.statut === 'PENDING' && !u.establishment;
            return match || isPendingNoEst;
          })
        : data;

      this.allUsers      = filtered;
      this.filteredUsers = filtered;
      this.loading       = false;
    },
    error: () => {
      this.errorMsg = 'Failed to load users.';
      this.loading  = false;
    }
  });
}

refreshUsers(): void {
  this.loadAdminThenUsers();
}

  // ── Search ────────────────────────────────────────────────────────────────

  onSearch(data: any): void {
    this.activeFilter = data ?? {};                     

    const value  = (data?.term || '').toLowerCase().trim();
    const filter = data?.filter || 'name';

    if (!value) { this.filteredUsers = [...this.allUsers]; return; }

    this.filteredUsers = this.allUsers.filter(u => {
      switch (filter) {
        case 'name':
          return (u.nom   || '').toLowerCase().includes(value)
              || (u.prenom || '').toLowerCase().includes(value);
        case 'email':
          return (u.email || '').toLowerCase().includes(value);
        case 'role': {
          const map: any = { student: 'ETUDIANT', teacher: 'ENSEIGNANT', admin: 'ADMIN' };
          const matched  = Object.entries(map)
            .filter(([k]) => k.includes(value))
            .map(([, v]) => v);
          return matched.includes((u.role || '').toUpperCase());
        }
        case 'status':
          return (u.statut || '').toLowerCase().startsWith(value);
        default:
          return true;
      }
    });
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  onView(user: any)   { this.router.navigate(['/admin/users', user.id, 'view']); }
  onEdit(user: any)   { this.router.navigate(['/admin/users', user.id, 'edit']); }
  onAdd()             { this.router.navigate(['/admin/users/add']); }

  onDelete(user: any): void {
    if (confirm(`Delete ${user.prenom} ${user.nom}?`)) {
      this.userService.delete(user.id).subscribe(() => this.refreshUsers());
    }
  }

  onApprove(user: any): void {
    this.userService.approve(user.id).subscribe(() => this.refreshUsers());
  }

  onReject(user: any): void {
    this.userService.reject(user.id).subscribe(() => this.refreshUsers());
  }

  isPending(user: any): boolean { return user.statut === 'PENDING'; }

  // ── Export dropdown ───────────────────────────────────────────────────────

  onToggleClick(event: Event): void {
    event.stopPropagation();
    this.showExportMenu = !this.showExportMenu;
  }

  exportAs(format: 'csv' | 'json' | 'pdf'): void {
    this.showExportMenu = false;

    switch (format) {
      case 'pdf':
        const session = this.authService.getUserSession();
        const adminName = session ? `${session.prenom || ''} ${session.nom || ''}`.trim() : 'Administrator';
        const estName = this.adminEstablishment?.name || this.adminEstablishment?.nom || 'Global Platform';
        
        // Pass names to service for the new localized and modern report
        this.exportService.exportPDF(this.filteredUsers, this.activeFilter, estName, adminName);
        break;
      case 'csv':
        // ✅ Branded CSV with Prism header block + stats
        this.exportService.exportCSV(this.filteredUsers, this.activeFilter);
        break;
      case 'json':
        // ✅ JSON with meta wrapper
        this.exportService.exportJSON(this.filteredUsers, this.activeFilter);
        break;
    }
  }

  onOpenTrash(): void {
    this.showTrash = true;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.exportDropdown?.nativeElement.contains(event.target)) return;
    this.showExportMenu = false;
  }
}