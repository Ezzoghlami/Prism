import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';

@Component({
  selector: 'app-admin-suggestion-detail',
  templateUrl: './admin-suggestion-detail.component.html',
  standalone: false
})
export class AdminSuggestionDetailComponent implements OnInit {
  suggestion: any = null;
  isLoading = true;
  errorMessage: string | null = null;
  adminId: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadSuggestion(Number(id));
    }

    this.authService.currentUser$.subscribe((user: any) => {
      if (user) this.adminId = user.id ?? null;
    });
  }

  loadSuggestion(id: number): void {
    this.isLoading = true;
    this.eventService.getSuggestionById(id).subscribe({
      next: (data) => {
        this.suggestion = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load suggestion details.';
        this.isLoading = false;
      }
    });
  }

  onAccept(): void {
    if (!this.suggestion || !this.adminId) return;
    
    this.isLoading = true;
    this.eventService.approveSuggestion(this.suggestion.idEventSuggestion, this.adminId).subscribe({
      next: () => {
        // Navigate to the create event page to manually create the event
        this.router.navigate(['/admin/events/new'], {
          queryParams: { fromSuggestion: this.suggestion.idEventSuggestion }
        });
      },
      error: (err) => {
        this.errorMessage = 'Failed to approve suggestion. Please check backend logs.';
        this.isLoading = false;
        console.error(err);
      }
    });
  }

  onReject(): void {
    if (!this.suggestion) return;
    const comment = prompt('Please enter a reason for rejection:');
    if (comment === null) return; // Cancelled

    this.isLoading = true;
    this.eventService.rejectSuggestion(this.suggestion.idEventSuggestion, comment || 'No reason provided').subscribe({
      next: () => {
        this.router.navigate(['/admin/events/suggestions']);
      },
      error: (err) => {
        this.errorMessage = 'Failed to reject suggestion.';
        this.isLoading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/events/suggestions']);
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return 'Not set';
    return new Date(dateStr).toLocaleString();
  }
}
