import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { EventService } from '../../../../services/event.service';

@Component({
  selector: 'app-host-invite-modal',
  templateUrl: './host-invite-modal.component.html',
  styleUrls: ['./host-invite-modal.component.css']
})
export class HostInviteModalComponent implements OnInit {
  @Input() eventId!: number;
  @Input() eventTitle: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() invited = new EventEmitter<void>();

  users: any[] = [];
  filteredUsers: any[] = [];
  selectedUserIds: Set<number> = new Set();
  
  searchTerm: string = '';
  
  // Draft Invitations
  draftInvitations: { userId: number; userName: string; description: string }[] = [];
  
  isLoading = true;
  isSending = false;

  constructor(private eventService: EventService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.eventService.getAllUsers().subscribe({
      next: (data) => {
        this.users = data;
        this.filteredUsers = [...this.users];
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load users', err);
        this.isLoading = false;
      }
    });
  }

  onSearch(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredUsers = this.users.filter(u => 
      u.prenom.toLowerCase().includes(term) || 
      u.nom.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term)
    );
  }

  toggleUser(user: any): void {
    if (this.selectedUserIds.has(user.id)) {
      this.selectedUserIds.delete(user.id);
      this.draftInvitations = this.draftInvitations.filter(d => d.userId !== user.id);
    } else {
      this.selectedUserIds.add(user.id);
      this.draftInvitations.push({
        userId: user.id,
        userName: `${user.prenom} ${user.nom}`,
        description: `Bonjour ${user.prenom}, vous êtes invité en tant qu'hôte pour l'événement "${this.eventTitle}". Nous serions honorés de vous compter parmi nous.`
      });
    }
  }

  updateDraftDescription(userId: number, newDesc: string): void {
    const draft = this.draftInvitations.find(d => d.userId === userId);
    if (draft) draft.description = newDesc;
  }

  removeDraft(userId: number): void {
    this.selectedUserIds.delete(userId);
    this.draftInvitations = this.draftInvitations.filter(d => d.userId !== userId);
  }

  sendInvitations(): void {
    if (this.draftInvitations.length === 0) return;
    
    this.isSending = true;
    const invitations = this.draftInvitations.map(d => ({
      userId: d.userId,
      description: d.description
    }));
    
    this.eventService.bulkInviteHosts(this.eventId, invitations).subscribe({
      next: () => {
        this.isSending = false;
        this.invited.emit();
        this.onClose();
      },
      error: (err) => {
        console.error('Failed to send host invitations', err);
        this.isSending = false;
        alert('Failed to send invitations. Please try again.');
      }
    });
  }

  onClose(): void {
    this.close.emit();
  }
}
