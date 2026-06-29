import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventTargetService } from '../../../../services/event-target.service';
import { EventService } from '../../../../services/event.service';

@Component({
  selector: 'app-event-invitation',
  templateUrl: './event-invitation.component.html',
})
export class EventInvitationComponent implements OnInit {
  eventId!: number;
  
  studentsList: any[] = [];
  teachersList: any[] = [];
  eventTitle: string = '';
  searchQuery: string = '';
  isSaving: boolean = false;
  successMessage: string = '';
  errorMessage: string = '';
  
  activeTab: 'STUDENTS' | 'TEACHERS' = 'STUDENTS';
  maxParticipants: number = 0;
  maxHosts: number = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventTargetService: EventTargetService,
    private eventService: EventService
  ) {}

  ngOnInit(): void {
    this.eventId = Number(this.route.snapshot.paramMap.get('id'));
    if (!this.eventId) {
      this.router.navigate(['/admin/events']);
      return;
    }
    this.loadEventMetadata();
    this.loadInvitations();
  }

  private loadEventMetadata(): void {
    this.eventTargetService.getTargetByEvent(this.eventId).subscribe({
      next: (target: any) => {
         // Target loaded successfully
      },
      error: (err: any) => {
        // Suppress 500/404 errors if no target is found
        console.warn('Backend: No targeting details yet for event ' + this.eventId);
      }
    });
  }

  private loadInvitations(): void {
    // 0. Load Event Metadata for capacity and title
    this.eventService.getEventById(this.eventId).subscribe((ev: any) => {
      this.eventTitle = ev.title || 'the event';
      this.maxParticipants = ev.maxParticipants || 0;
      this.maxHosts = ev.maxHosts || 0;
    });

    // 1. Check if we already have confirmed invitations
    this.eventTargetService.getInvitationsByEvent(this.eventId).subscribe({
      next: (invitations: any[]) => {
        if (invitations && invitations.length > 0) {
          // Map backend InvitationResponseDTO to local format
          this.studentsList = invitations.filter((i: any) => i.roleInEvent === 'PARTICIPANT').map((i: any) => ({
            ...i, 
            userType: 'STUDENT',
            included: true,
            description: i.description || ''
          }));
          this.teachersList = invitations.filter((i: any) => i.roleInEvent === 'HOST').map((i: any) => ({
            ...i, 
            userType: 'TEACHER',
            included: true,
            description: i.description || ''
          }));
        } else {
          // 2. If no confirmed invitations, load the targeting criteria to generate a preview
          this.loadPreviewFromTarget();
        }
      },
      error: (err: any) => {
        // Fallback to loading rules if invitation check fails
        this.loadPreviewFromTarget();
      }
    });
  }

  private loadPreviewFromTarget(): void {
    this.eventTargetService.getTargetByEvent(this.eventId).subscribe({
      next: (target: any) => {
        if (target) {
          const payload = {
            eventId: this.eventId,
            departmentId: target.departmentId || undefined,
            levels: target.levels || undefined,
            courseIds: target.courseIds || undefined,
            roleInEvent: 'PARTICIPANT'
          };
          this.eventTargetService.previewTargets(payload).subscribe({
            next: (res: any) => {
               const users = Array.isArray(res) ? res : (res.users || []);
               this.studentsList = users.filter((u: any) => u.userType === 'STUDENT').map((u: any) => ({ 
                 ...u, 
                 included: true, 
                 roleInEvent: 'PARTICIPANT',
                 description: u.description || `Hi ${u.userFullName}, you are invited to join our event "${this.eventTitle}"! We look forward to seeing you there.`
               }));
               this.teachersList = users.filter((u: any) => u.userType === 'TEACHER' || u.userType === 'PROFESSOR').map((u: any) => ({ 
                 ...u, 
                 included: true, 
                 roleInEvent: 'HOST',
                 description: u.description || `Hi ${u.userFullName}, we would be honored to have you as a host for "${this.eventTitle}". We look forward to your expertise.`
               }));
            },
            error: (previewErr: any) => {
              this.errorMessage = 'Could not generate preview list.';
            }
          });
        }
      },
      error: (targetErr: any) => {
        // If the backend returns 500/404, we assume no rules are set yet.
        this.errorMessage = 'No targeting rules have been set for this event yet.';
      }
    });
  }

  get filteredStudents() {
    return this.studentsList.filter(s => 
      (s.userFullName && s.userFullName.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
      (s.userEmail && s.userEmail.toLowerCase().includes(this.searchQuery.toLowerCase()))
    );
  }

  get filteredTeachers() {
    return this.teachersList.filter(t => 
      (t.userFullName && t.userFullName.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
      (t.userEmail && t.userEmail.toLowerCase().includes(this.searchQuery.toLowerCase()))
    );
  }

  saveInvitations(): void {
    this.isSaving = true;
    const selectedStudents = this.studentsList.filter(s => s.included);
    const selectedTeachers = this.teachersList.filter(t => t.included);
    
    const invitations = [...selectedStudents, ...selectedTeachers].map((item: any) => ({
      userId: item.userId,
      roleInEvent: item.roleInEvent || (item.userType === 'STUDENT' ? 'PARTICIPANT' : 'HOST'),
      description: item.description || ''
    }));

    const payload = { eventId: this.eventId, invitations };
    this.eventTargetService.sendInvitations(payload).subscribe({
      next: () => {
        this.successMessage = 'Invitations locked and saved successfully!';
        this.isSaving = false;
        setTimeout(() => {
          this.successMessage = '';
          this.router.navigate(['/admin/events/edit', this.eventId]);
        }, 1500);
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = 'Failed to save invitations.';
      }
    });
  }

  get totalSelected(): number {
    return this.totalParticipantsSelected + this.totalHostsSelected;
  }

  get totalParticipantsSelected(): number {
    return this.studentsList.filter(s => s.included).length;
  }

  get totalHostsSelected(): number {
    return this.teachersList.filter(t => t.included).length;
  }

  get hasCapacityWarning(): boolean {
    const participantsOver = this.maxParticipants > 0 && this.totalParticipantsSelected > this.maxParticipants;
    const hostsOver = this.maxHosts > 0 && this.totalHostsSelected > this.maxHosts;
    return participantsOver || hostsOver;
  }

  toggleAll(included: boolean): void {
    const list = this.activeTab === 'STUDENTS' ? this.studentsList : this.teachersList;
    list.forEach(p => p.included = included);
  }

  resetDescriptions(): void {
    const list = this.activeTab === 'STUDENTS' ? this.studentsList : this.teachersList;
    list.forEach(p => p.description = '');
  }

  onIndividualDescriptionChange(person: any): void {
    // Analytics or validation if needed
  }

  goBack(): void {
     this.router.navigate(['/admin/events/edit', this.eventId, 'target']);
  }
}
