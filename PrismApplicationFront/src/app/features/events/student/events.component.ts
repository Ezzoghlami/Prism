import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { EventService } from '../../../services/event.service';

@Component({
  selector: 'app-events-student',
  templateUrl: './events.component.html',
  styleUrls: ['./events.component.css'],
  standalone: false
})
export class EventsStudentComponent implements OnInit {
  pageTitle = 'Events';
  showSuggestButton = true;
  showShareButton = false;
  currentEventId: number | null = null;
  shareLinks: any = null;
  showShareMenu = false;

  constructor(private router: Router, private eventService: EventService) {}

  ngOnInit() {
    this.updateHeaderContext();
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.updateHeaderContext();
    });
  }

  private updateHeaderContext() {
    const url = this.router.url;
    this.showShareButton = false; // Reset by default
    if (url.includes('/list')) {
      this.pageTitle = 'Events';
      this.showSuggestButton = true;
    } else if (url.includes('/invitations')) {
      this.pageTitle = 'My Invitations';
      this.showSuggestButton = false;
    } else if (url.includes('/suggestions/my')) {
      this.pageTitle = 'My Event Suggestions';
      this.showSuggestButton = true;
    } else if (url.includes('/calendar')) {
      this.pageTitle = 'Event Calendar';
      this.showSuggestButton = false;
    } else if (url.includes('/suggestions/new')) {
       this.pageTitle = 'Suggest Event';
       this.showSuggestButton = false;
    } else if (url.includes('/suggestions/view')) {
      this.pageTitle = 'Suggestion Details';
      this.showSuggestButton = false;
    } else if (url.includes('/suggestions/edit')) {
      this.pageTitle = 'Edit Suggestion';
      this.showSuggestButton = false;
    } else if (url.includes('/view/')) {
      this.pageTitle = 'Event Details';
      this.showSuggestButton = false;
      this.showShareButton = true;
      const parts = url.split('/');
      this.currentEventId = Number(parts[parts.length - 1]);
      this.shareLinks = null; // reset links for new event
    }
  }

  toggleShareMenu() {
    if (!this.currentEventId) return;
    this.showShareMenu = !this.showShareMenu;
    if (this.showShareMenu && !this.shareLinks) {
      this.eventService.getShareLinks(this.currentEventId).subscribe((links: any) => {
        this.shareLinks = links;
      });
    }
  }

  share(platform: string) {
    if (platform === 'messenger' && navigator.share) {
      navigator.share({
        title: 'Check out this event!',
        url: this.shareLinks?.['copy']
      }).then(() => {
        this.showShareMenu = false;
      }).catch(err => {
        // If native share fails or is cancelled, fallback to URL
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
        // Success feedback could be a toast, but for now just close
        this.showShareMenu = false;
      });
    }
  }
}
