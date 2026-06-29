import { Component, OnInit } from '@angular/core';
import { EventService, MyEventResponseDTO } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-student-invitation-list',
  templateUrl: './student-invitation-list.component.html',
  styleUrl: './student-invitation-list.component.css',
  standalone: false
})
export class StudentInvitationListComponent implements OnInit {
  invitations: MyEventResponseDTO[] = [];
  isLoading = false;
  userId: number | null = null;

  constructor(
    private eventService: EventService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user: any) => {
      console.log('User in StudentInvitationListComponent:', user);
      if (user && user.id) {
        this.userId = user.id;
        this.loadInvitations();
      } else {
        console.warn('No user for StudentInvitationListComponent');
      }
    });
  }

  loadInvitations(): void {
    if (!this.userId) return;
    this.isLoading = true;
    console.log('Loading invitations for student userId:', this.userId);
    this.eventService.getMyEvents(this.userId).subscribe({
      next: (data) => {
        console.log('Received events for student inbox:', data);
        // Show pending and accepted invitations
        this.invitations = data.filter(inv => inv.participationStatus === 'PENDING' || inv.participationStatus === 'ACCEPTED');
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading invitations:', err);
        this.isLoading = false;
      }
    });
  }

  respond(invitationId: number | undefined, status: 'ACCEPTED' | 'REJECTED'): void {
    if (!invitationId || !this.userId) return;
    this.eventService.respondToInvitation(invitationId, this.userId, status).subscribe({
      next: () => {
        this.loadInvitations();
      },
      error: (err) => console.error('Error responding:', err)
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

  isFutureEvent(dateStr: string | any[]): boolean {
    if (!dateStr) return false;
    return this.parseDate(dateStr) > new Date();
  }

  isCapacityFull(invite: MyEventResponseDTO): boolean {
    if (invite.roleInEvent === 'PARTICIPANT') {
      return invite.acceptedParticipants >= invite.maxParticipants;
    }
    if (invite.roleInEvent === 'HOST') {
      if (invite.maxHosts === null) return false;
      return invite.acceptedHosts >= invite.maxHosts;
    }
    return false;
  }

  onView(eventId: number | undefined): void {
    if (eventId) {
      this.router.navigate(['../view', eventId], { relativeTo: this.route });
    }
  }

  formatDate(dateStr: string | any[]): string {
    return this.parseDate(dateStr).toLocaleDateString();
  }
}
