import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { EventService, MyEventResponseDTO } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';

@Component({
  selector: 'app-event-student-list',
  templateUrl: './event-student-list.component.html',
  styleUrl: './event-student-list.component.css',
  standalone: false
})
export class EventStudentListComponent implements OnInit {
  events: MyEventResponseDTO[] = [];
  isLoading = false;
  userId: number | null = null;

  constructor(
    private eventService: EventService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user: any) => {
      console.log('Current User in EventStudentListComponent:', user);
      if (user && user.id) {
        this.userId = user.id;
        this.loadEvents();
      } else {
        console.warn('No user found in EventStudentListComponent');
        this.isLoading = false;
      }
    });
  }

  loadEvents(): void {
    if (!this.userId) return;
    this.isLoading = true;
    console.log('Loading events for student userId:', this.userId);
    this.eventService.getMyEvents(this.userId).subscribe({
      next: (data) => {
        console.log('Received student events data:', data);
        this.events = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading events:', err);
        this.isLoading = false;
      }
    });
  }

  private parseDate(dateInput: any): Date {
    if (!dateInput) return new Date();
    if (Array.isArray(dateInput)) {
      const y = dateInput[0];
      const m = (dateInput[1] || 1) - 1;
      const d = dateInput[2] || 1;
      const h = dateInput[3] || 0;
      const min = dateInput[4] || 0;
      return new Date(y, m, d, h, min);
    }
    return new Date(dateInput);
  }

  /** Returns true if the event date is in the future */
  isFutureEvent(event: MyEventResponseDTO): boolean {
    if (!event.eventDate) return false;
    return this.parseDate(event.eventDate) > new Date();
  }

  /** Returns true if maximum participants capacity is reached */
  isCapacityFull(event: MyEventResponseDTO): boolean {
    return event.acceptedParticipants >= event.maxParticipants;
  }

  /** Self-register for a PUBLIC event */
  registerNow(event: MyEventResponseDTO, $event: Event): void {
    $event.stopPropagation();
    if (!this.userId || !this.isFutureEvent(event) || this.isCapacityFull(event)) return;

    this.eventService.registerForEvent(event.eventId, this.userId).subscribe({
      next: (updated) => {
        // Replace the event in the local list so UI updates immediately
        const idx = this.events.findIndex(e => e.eventId === event.eventId);
        if (idx !== -1) {
          this.events[idx] = updated;
        }
      },
      error: (err) => {
        console.error('Registration failed:', err);
        alert(err?.error?.message || err?.error || 'Registration failed. Please try again.');
      }
    });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const d = this.parseDate(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }

  getMonth(dateStr: string): string {
    if (!dateStr) return '';
    return this.parseDate(dateStr).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
  }

  getDay(dateStr: string): string {
    if (!dateStr) return '';
    return this.parseDate(dateStr).toLocaleDateString('en-GB', { day: '2-digit' });
  }

  onView(eventId: number): void {
    if (eventId) {
      this.router.navigate(['../view', eventId], { relativeTo: this.route });
    }
  }
}
