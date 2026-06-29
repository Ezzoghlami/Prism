import { Component, OnInit, EventEmitter, Output, Input } from '@angular/core';
import { UserService, User } from '../../../../services/user.service';

@Component({
  selector: 'app-user-trash',
  templateUrl: './trash.component.html',
  styleUrls: ['./trash.component.css']
})
export class UserTrashComponent implements OnInit {
  @Input() establishmentId: number | null = null;
  
  private _show = false;
  @Input() 
  set show(value: boolean) {
    this._show = value;
    if (value) {
      console.log('Opening Trash for Establishment ID:', this.establishmentId);
      this.loadTrash();
    }
  }
  get show(): boolean { return this._show; }

  @Output() close = new EventEmitter<void>();
  @Output() refresh = new EventEmitter<void>();

  deletedUsers: User[] = [];
  loading = false;

  constructor(private userService: UserService) {}

  ngOnInit(): void {}

  loadTrash(): void {
    this.loading = true;
    this.userService.getTrash().subscribe({
      next: (users) => {
        console.log('Loaded deleted users:', users.length);

        if (this.establishmentId) {
          const id = Number(this.establishmentId);
          this.deletedUsers = users.filter(u => {
            const directEstId =
              u.establishment?.id ??
              u.establishmentId ??
              u.establishment_id;

            const deptEstId = u.department?.establishment?.id;
            const userEstId = directEstId ?? deptEstId;

            // If establishment is not present in payload, keep the user visible in trash
            // instead of hiding it accidentally.
            if (userEstId == null) {
              return true;
            }

            return Number(userEstId) === id;
          });
          console.log('Filtered users for establishment:', this.deletedUsers.length);
        } else {
          this.deletedUsers = users;
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load trash users:', err);
        this.loading = false;
      }
    });
  }

  onRestore(user: User): void {
    if (confirm(`Restore ${user.prenom} ${user.nom}?`)) {
      this.userService.restore(user.id!).subscribe({
        next: () => {
          this.loadTrash();
          this.refresh.emit(); // tell parent to refresh its list too
        }
      });
    }
  }

  onDeletePermanent(user: User): void {
    if (confirm(`Are you sure you want to PERMANENTLY delete ${user.prenom} ${user.nom}? This cannot be undone.`)) {
      this.userService.deletePermanently(user.id!).subscribe({
        next: () => {
          this.loadTrash();
        }
      });
    }
  }

  onEmptyTrash(): void {
    if (confirm('Are you sure you want to empty the trash? ALL deleted users will be permanently removed.')) {
      this.userService.emptyTrash().subscribe({
        next: () => {
          this.loadTrash();
        }
      });
    }
  }

  onClose(): void {
    this.show = false;
    this.close.emit();
  }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }
  
}
