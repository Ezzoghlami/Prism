import { Component, OnInit } from '@angular/core';
import { EventService } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-student-suggestion-list',
  templateUrl: './student-suggestion-list.component.html',
  styleUrl: './student-suggestion-list.component.css',
  standalone: false
})
export class StudentSuggestionListComponent implements OnInit {
  suggestions: any[] = [];
  isLoading = false;
  userId: number | null = null;

  constructor(
    private eventService: EventService,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user: any) => {
      if (user && user.id) {
        this.userId = user.id;
        this.loadSuggestions();
      } else {
        this.userId = null;
        this.suggestions = [];
      }
    });
  }

  loadSuggestions(): void {
    if (!this.userId) return;
    this.isLoading = true;
    this.eventService.getMySuggestions(this.userId as number).subscribe({
      next: (data) => {
        this.suggestions = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading suggestions:', err);
        this.isLoading = false;
      }
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'APPROVED': return 'bg-emerald-100 text-emerald-700';
      case 'REJECTED': return 'bg-rose-100 text-rose-700';
      default: return 'bg-amber-100 text-amber-700';
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString();
  }

  onView(sug: any): void {
    const id = sug.idEventSuggestion || sug.idInvitation || sug.idSuggestion || sug.id;
    if (!id) {
      console.error('Perspective ID missing from suggestion object:', sug);
      return;
    }
    const role = this.router.url.split('/')[1];
    this.router.navigate([`/${role}/events/suggestions/view`, id]);
  }

  onNewSuggestion(): void {
    const role = this.router.url.split('/')[1];
    this.router.navigate([`/${role}/events/suggestions/new`]);
  }

  onEdit(sug: any): void {
    if (sug.status !== 'PENDING') return;
    const id = sug.idEventSuggestion || sug.idInvitation || sug.idSuggestion || sug.id;
    if (!id) {
      console.error('Perspective ID missing from suggestion object:', sug);
      return;
    }
    const role = this.router.url.split('/')[1];
    this.router.navigate([`/${role}/events/suggestions/edit`, id]);
  }

  onDelete(sug: any): void {
    if (!confirm('Are you sure you want to delete this suggestion?')) return;

    const id = sug.idEventSuggestion || sug.idInvitation || sug.idSuggestion || sug.id;
    this.eventService.deleteSuggestion(id, this.userId as number).subscribe({
      next: () => {
        this.suggestions = this.suggestions.filter(s => (s.idEventSuggestion || s.idInvitation || s.idSuggestion || s.id) !== id);
      },
      error: (err) => {
        console.error('Delete failed', err);
        alert('Failed to delete suggestion. It might have been already processed or you do not have permission.');
      }
    });
  }
}
