import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventService, EventResponse } from '../../../../services/event.service';

@Component({
  selector: 'app-event-detail',
  templateUrl: './event-detail.component.html',
  styleUrls: ['./event-detail.component.css']
})
export class EventDetailComponent implements OnInit {

  event: EventResponse | null = null;
  isLoading = true;
  errorMessage = '';
  assignedRoomsNames: string = '';
  shareLinks: any = null;
  showShareMenu = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.errorMessage = 'Invalid event ID.';
      this.isLoading = false;
      return;
    }
    this.eventService.getEventById(id).subscribe({
      next: (data) => {
        this.event = data;
        
        // If indoor, fetch assigned rooms
        if (this.event.eventEnvironment === 'INDOOR') {
          this.eventService.getAssignedRooms(id).subscribe({
            next: (roomData) => {
              if (roomData && roomData.assignedRooms) {
                this.assignedRoomsNames = roomData.assignedRooms.map(r => r.name).join(', ');
              }
              this.isLoading = false;
            },
            error: (err) => {
              console.error('Error fetching rooms:', err);
              this.isLoading = false;
            }
          });
        } else {
          this.isLoading = false;
        }
      },
      error: (err) => {
        this.errorMessage = 'Could not load event details. Please try again.';
        this.isLoading = false;
        console.error(err);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/events/list']);
  }

  goEdit(): void {
    if (this.event) {
      this.router.navigate(['/admin/events/edit', this.event.idEvent]);
    }
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PUBLISHED': return 'status-published';
      case 'DRAFT': return 'status-draft';
      case 'CANCELLED': return 'status-cancelled';
      default: return 'status-draft';
    }
  }

  isFutureEvent(): boolean {
    if (!this.event || !this.event.eventDate) return false;
    return new Date(this.event.eventDate) > new Date();
  }

  toggleShareMenu() {
    if (!this.event) return;
    this.showShareMenu = !this.showShareMenu;
    if (this.showShareMenu && !this.shareLinks) {
      this.eventService.getShareLinks(this.event.idEvent).subscribe((links: any) => {
        this.shareLinks = links;
      });
    }
  }

  share(platform: string) {
    if (platform === 'messenger' && navigator.share) {
      navigator.share({
        title: this.event?.title || 'Check out this event!',
        url: this.shareLinks?.['copy']
      }).then(() => {
        this.showShareMenu = false;
      }).catch(err => {
        this.openShareUrl(platform);
      });
    } else {
      this.openShareUrl(platform);
    }
  }

  private openShareUrl(platform: string) {
    if (this.shareLinks && this.shareLinks[platform]) {
      window.open(this.shareLinks[platform], '_blank');
      this.showShareMenu = false;
    }
  }

  copyLink() {
    if (this.shareLinks && this.shareLinks['copy']) {
      navigator.clipboard.writeText(this.shareLinks['copy']).then(() => {
        this.showShareMenu = false;
      });
    }
  }
}
