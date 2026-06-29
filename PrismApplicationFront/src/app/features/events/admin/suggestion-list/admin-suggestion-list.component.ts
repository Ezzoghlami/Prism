import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { EventService } from '../../../../services/event.service';

@Component({
  selector: 'app-admin-suggestion-list',
  templateUrl: './admin-suggestion-list.component.html',
  standalone: false
})
export class AdminSuggestionListComponent implements OnInit {
  suggestions: any[] = [];
  mappedData: any[] = [];
  filteredData: any[] = [];
  searchTerm: string = '';
  selectedStatus: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' = 'ALL';
  isLoading = true;
  errorMessage: string | null = null;

  constructor(
    private eventService: EventService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSuggestions();
  }

  loadSuggestions(): void {
    this.isLoading = true;
    this.eventService.getAllSuggestions().subscribe({
      next: (data) => {
        this.suggestions = data;
        this.mappedData = data.map(s => ({
          ...s,
          id: s.idEventSuggestion,
          name: s.title,
          email: s.emailProposer,
          role: s.proposedByName, // We reuse the 'role' column for proposer name
          status: s.status,
          initial: s.title.charAt(0).toUpperCase()
        }));
        this.applyFilters();
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load suggestions.';
        this.isLoading = false;
        console.error(err);
      }
    });
  }

  onSearch(term: string): void {
    this.searchTerm = term;
    this.applyFilters();
  }

  onStatusFilterChange(status: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'): void {
    this.selectedStatus = status;
    this.applyFilters();
  }

  private applyFilters(): void {
    const q = this.searchTerm.trim().toLowerCase();
    this.filteredData = this.mappedData.filter(s => {
      const statusValue = String(s.status || '').toUpperCase();
      const statusMatch = this.selectedStatus === 'ALL' || statusValue === this.selectedStatus;
      if (!statusMatch) {
        return false;
      }
      if (!q) {
        return true;
      }
      return s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        statusValue.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q);
    });
  }

  onView(row: any): void {
    this.router.navigate(['/admin/events/suggestions/view', row.id]);
  }
}
