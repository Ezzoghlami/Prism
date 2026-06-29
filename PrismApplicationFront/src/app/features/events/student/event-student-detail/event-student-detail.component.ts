import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService, MyEventResponseDTO } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';

@Component({
  selector: 'app-event-student-detail',
  templateUrl: './event-student-detail.component.html',
  standalone: false,
  styles: [] // Using Tailwind for all styling
})
export class EventStudentDetailComponent implements OnInit {
  event: MyEventResponseDTO | null = null;
  isLoading = true;
  isRegistering = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  eventId: number | null = null;
  userId: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.eventId = Number(idParam);
      this.authService.currentUser$.subscribe((user: any) => {
        if (user && user.id) {
          this.userId = user.id;
          this.loadEventDetails();
        }
      });
    } else {
      this.errorMessage = 'Event reference missing.';
      this.isLoading = false;
    }
  }

  loadEventDetails(): void {
    this.isLoading = true;
    if (!this.eventId || !this.userId) return;

    this.eventService.getMyInvitations(this.userId).subscribe({
      next: (events) => {
        const found = events.find(e => e.eventId === this.eventId);
        if (found) {
          this.event = found;
        } else {
          this.errorMessage = 'Event not found or you do not have access to it.';
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading event details', err);
        this.errorMessage = 'Failed to load event details. Please try again.';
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

  formatDate(dateStr: string | null | undefined | any[]): string {
    if (!dateStr) return '';
    return this.parseDate(dateStr).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /** Returns true if the event date is in the future */
  isFutureEvent(): boolean {
    if (!this.event || !this.event.eventDate) return false;
    return this.parseDate(this.event.eventDate) > new Date();
  }

  /** Returns true if max participant capacity is reached */
  isCapacityFull(): boolean {
    if (!this.event) return false;
    return this.event.acceptedParticipants >= this.event.maxParticipants;
  }

  /** Returns true if the user is already registered (participant or accepted) */
  isAlreadyRegistered(): boolean {
    if (!this.event) return false;
    return this.event.participant || this.event.host || this.event.participationStatus === 'ACCEPTED';
  }

  /** Returns true if the "Request to Join" button should be shown */
  canShowJoinButton(): boolean {
    if (!this.event) return false;
    // Only for PUBLIC events where user is NOT already registered and NOT pending invite
    return this.event.visibility === 'PUBLIC'
      && this.event.status === 'PUBLISHED'
      && !this.isAlreadyRegistered()
      && !this.event.invitedAsHost
      && !this.event.invitedAsParticipant
      && this.event.participationStatus !== 'PENDING'
      && this.event.participationStatus !== 'REJECTED'
      && this.isFutureEvent()
      && !this.isCapacityFull();
  }

  get isAcceptDisabled(): boolean {
    if (!this.event) return false;
    if (this.event.roleInEvent === 'PARTICIPANT') {
      return this.event.acceptedParticipants >= this.event.maxParticipants;
    }
    if (this.event.roleInEvent === 'HOST') {
      // If maxHosts is null, it's unlimited. If it's 0 or positive, enforce limit.
      if (this.event.maxHosts === null) return false;
      return this.event.acceptedHosts >= this.event.maxHosts;
    }
    return false;
  }

  /** Following requirement: both Accept and Reject buttons turn disabled if capacity reached */
  get isRejectDisabled(): boolean {
    return this.isAcceptDisabled;
  }

  /** Self-register for this PUBLIC event */
  registerForEvent(): void {
    if (!this.event || !this.eventId || !this.userId) return;
    this.isRegistering = true;
    this.errorMessage = null;

    this.eventService.registerForEvent(this.eventId, this.userId).subscribe({
      next: (updated) => {
        this.event = updated;
        this.successMessage = 'You have been registered successfully!';
        this.isRegistering = false;
      },
      error: (err) => {
        console.error('Registration failed:', err);
        this.errorMessage = err?.error?.message || err?.error || 'Registration failed. Please try again.';
        this.isRegistering = false;
      }
    });
  }

  respondToInvite(status: 'ACCEPTED' | 'REJECTED'): void {
    if (!this.event || !this.event.invitationId || !this.userId) return;

    if (status === 'ACCEPTED' && this.isAcceptDisabled) {
      this.errorMessage = 'Maximum capacity reached for this role.';
      return;
    }

    this.isLoading = true;
    this.eventService.respondToInvitation(this.event.invitationId, this.userId, status).subscribe({
      next: () => {
        this.router.navigate(['../../list'], { relativeTo: this.route });
      },
      error: (err) => {
        console.error('Error responding to invite', err);
        this.errorMessage = err?.error?.message || 'Failed to update invitation status.';
        this.isLoading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['../../list'], { relativeTo: this.route });
  }
}
