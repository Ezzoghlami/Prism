import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';

@Component({
  selector: 'app-prof-suggestion-detail',
  templateUrl: './prof-suggestion-detail.component.html',
  standalone: false,
  styles: []
})
export class ProfSuggestionDetailComponent implements OnInit {
  suggestion: any = null;
  isLoading = false;
  errorMessage: string | null = null;
  userId: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.authService.currentUser$.subscribe((user: any) => {
        if (user && user.id) {
          this.userId = user.id;
          this.loadSuggestion(Number(id));
        }
      });
    }
  }

  loadSuggestion(id: number): void {
    if (!this.userId) return;
    this.isLoading = true;
    this.eventService.getSuggestionById(id, this.userId).subscribe({
      next: (data) => {
        this.suggestion = data;
        this.isLoading = false;
      },
      error: (err) => {
        if (err.status === 403) {
          this.errorMessage = 'You do not have permission to view this suggestion.';
        } else {
          this.errorMessage = 'Failed to load details. Please try again.';
        }
        this.isLoading = false;
        console.error(err);
      }
    });
  }

  getStatusClass(status: string): string {
    switch(status) {
      case 'APPROVED': return 'bg-emerald-100 text-emerald-700';
      case 'REJECTED': return 'bg-rose-100 text-rose-700';
      default: return 'bg-amber-100 text-amber-700';
    }
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString();
  }

  goBack(): void {
    this.router.navigate(['../../my'], { relativeTo: this.route });
  }
}
