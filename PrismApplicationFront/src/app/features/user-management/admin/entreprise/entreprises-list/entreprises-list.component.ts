import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Entreprise, EntrepriseService } from '../../../../../services/Entreprise.service';
import { PrismExportService } from '../../../../../services/prism-export.service';

@Component({
  selector: 'app-entreprises-list',
  templateUrl: './entreprises-list.component.html',
})
export class EntreprisesListComponent implements OnInit {

  // ================= STATE =================
  allEntreprises:      Entreprise[] = [];
  filteredEntreprises: Entreprise[] = [];
  loading      = false;
  errorMsg     = '';
  showExportMenu = false;

  // ================= FILTERS =================
  // search properties are now handled by activeFilter


  // ================= PAGINATION =================
  currentPage = 0;
  pageSize    = 10;

  @ViewChild('exportDropdown') exportDropdown!: ElementRef;

  constructor(
    private entrepriseService: EntrepriseService,
    private router: Router,
    private exportService: PrismExportService
  ) {}

  ngOnInit(): void {
    this.loadEntreprises();
  }

  // ================= LOAD =================
  loadEntreprises(): void {
    this.loading = true;
    this.errorMsg = '';

    this.entrepriseService.getAll().subscribe({
      next: (data: Entreprise[]) => {
        this.allEntreprises      = data;
        this.filteredEntreprises = data;
        this.loading = false;
      },
      error: () => {
        this.errorMsg = 'Failed to load companies.';
        this.loading  = false;
      }
    });
  }

  activeFilter: { term?: string; filter?: string } = {};

  // ================= SEARCH / FILTER =================
  onSearch(data: any): void {
    this.activeFilter = data ?? {};
    const value  = (data?.term   || '').toLowerCase().trim();
    const filter = data?.filter || 'name';

    if (!value) {
      this.filteredEntreprises = [...this.allEntreprises];
      this.currentPage = 0;
      return;
    }

    this.filteredEntreprises = this.allEntreprises.filter(e => {
      switch (filter) {
        case 'name':
          return (e.nomE || '').toLowerCase().includes(value);
        case 'email':
          return (e.emailE || '').toLowerCase().includes(value);
        case 'status':
          return (e.statut || '').toLowerCase().startsWith(value);
        default:
          return true;
      }
    });

    this.currentPage = 0;
  }

  // ================= PAGINATION =================
  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredEntreprises.length / this.pageSize));
  }

  get paginatedEntreprises(): Entreprise[] {
    const start = this.currentPage * this.pageSize;
    return this.filteredEntreprises.slice(start, start + this.pageSize);
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) this.currentPage++;
  }

  prevPage(): void {
    if (this.currentPage > 0) this.currentPage--;
  }

  min(a: number, b: number): number {
    return Math.min(a, b);
  }

  // ================= NAVIGATION =================
  onAdd(): void {
    this.router.navigate(['/admin/entreprises/add']);
  }

  onView(e: Entreprise): void {
    this.router.navigate(['/admin/entreprises', e.idEntreprise, 'view']);
  }

  onEdit(e: Entreprise): void {
    this.router.navigate(['/admin/entreprises', e.idEntreprise, 'edit']);
  }

  // ================= ACTIONS =================
  onApprove(e: Entreprise): void {
    if (!e.idEntreprise) return;
    this.entrepriseService.approve(e.idEntreprise).subscribe({
      next: () => this.loadEntreprises(),
      error: () => { this.errorMsg = 'Failed to approve company.'; }
    });
  }

  onReject(e: Entreprise): void {
    if (!e.idEntreprise) return;
    this.entrepriseService.reject(e.idEntreprise).subscribe({
      next: () => this.loadEntreprises(),
      error: () => { this.errorMsg = 'Failed to reject company.'; }
    });
  }

  onDelete(e: Entreprise): void {
    if (!e.idEntreprise) return;
    if (!confirm(`Delete ${e.nomE}? This action cannot be undone.`)) return;
    this.entrepriseService.delete(e.idEntreprise).subscribe({
      next: () => this.loadEntreprises(),
      error: () => { this.errorMsg = 'Failed to delete company.'; }
    });
  }

  // ================= EXPORT =================
  onToggleClick(event: Event): void {
    event.stopPropagation();
    this.showExportMenu = !this.showExportMenu;
  }

  exportAs(format: 'csv' | 'pdf' | 'json'): void {
    this.showExportMenu = false;
    const data = this.filteredEntreprises;

    if (format === 'csv') {
      this.exportService.exportEntreprisesCSV(data, this.activeFilter);
    }

    if (format === 'json') {
      this.exportService.exportEntreprisesJSON(data, this.activeFilter);
    }

    if (format === 'pdf') {
      this.exportService.exportEntreprisesPDF(data, this.activeFilter);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.exportDropdown?.nativeElement.contains(event.target)) return;
    this.showExportMenu = false;
  }
}