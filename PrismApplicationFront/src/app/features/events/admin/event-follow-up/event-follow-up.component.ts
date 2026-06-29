import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { EventService, EventResponse } from '../../../../services/event.service';
import { isPlatformBrowser } from '@angular/common';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-event-follow-up',
  templateUrl: './event-follow-up.component.html',
})
export class EventFollowUpComponent implements OnInit, OnDestroy {
  events: EventResponse[] = [];
  isLoading: boolean = true;
  errorMessage: string = '';
  searchTerm: string = '';
  selectedDateFrom: string = '';
  selectedDateTo: string = '';
  
  private timer: any;
  private searchSubject = new Subject<string>();

  constructor(
    private eventService: EventService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: any
  ) {}

  ngOnInit(): void {
    this.loadEvents();
    
    // Timer for live updates
    if (isPlatformBrowser(this.platformId)) {
      this.timer = setInterval(() => {
        this.events = [...this.events];
      }, 60000);
    }

    // Debounce search
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(term => {
      this.loadEvents({ 
        title: term,
        dateFrom: this.selectedDateFrom ? `${this.selectedDateFrom}T00:00:00` : undefined,
        dateTo: this.selectedDateTo ? `${this.selectedDateTo}T23:59:59` : undefined
      }, false);
    });
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  loadEvents(filter: any = {}, showGlobalLoader: boolean = true): void {
    if (showGlobalLoader) {
      this.isLoading = true;
    }
    this.eventService.filterEvents(filter).subscribe({
      next: (data) => {
        this.events = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load follow-up dashboard.';
        this.isLoading = false;
      }
    });
  }

  onSearch(term: string): void {
    this.searchTerm = term;
    this.searchSubject.next(term);
  }

  onDateChange(): void {
    this.loadEvents({ 
      title: this.searchTerm,
      dateFrom: this.selectedDateFrom ? `${this.selectedDateFrom}T00:00:00` : undefined,
      dateTo: this.selectedDateTo ? `${this.selectedDateTo}T23:59:59` : undefined
    }, false);
  }

  private parseEventDate(dateInput: unknown): Date | null {
    if (!dateInput) {
      return null;
    }
    // Backend sometimes returns LocalDateTime as array [yyyy,MM,dd,HH,mm,ss...]
    if (Array.isArray(dateInput)) {
      const y = Number(dateInput[0]);
      const m = Number(dateInput[1] ?? 1) - 1;
      const d = Number(dateInput[2] ?? 1);
      const h = Number(dateInput[3] ?? 0);
      const min = Number(dateInput[4] ?? 0);
      const s = Number(dateInput[5] ?? 0);
      const ms = Number(dateInput[6] ?? 0) / 1_000_000;
      const parsed = new Date(y, m, d, h, min, s, ms);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    if (typeof dateInput === 'string') {
      const raw = dateInput.trim();
      if (!raw) {
        return null;
      }
      // LocalDateTime string without timezone: enforce local interpretation.
      const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
      const parsed = new Date(normalized);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    if (dateInput instanceof Date) {
      return Number.isNaN(dateInput.getTime()) ? null : dateInput;
    }
    return null;
  }

  getCountdown(dateStr: string): string {
    const parsed = this.parseEventDate(dateStr as unknown);
    if (!parsed) {
      return 'Date unavailable';
    }
    const eventDate = parsed.getTime();
    const now = new Date().getTime();
    const diff = eventDate - now;

    // If event is in the future
    if (diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        return `${days}d ${hours}h left`;
      } else if (hours > 0) {
        return `${hours}h ${minutes}m left`;
      } else {
        return `${minutes}m left`;
      }
    }

    // If event is currently happening (within 4 hours of start)
    const fourHoursInMs = 4 * 60 * 60 * 1000;
    if (Math.abs(diff) < fourHoursInMs) {
      return 'Happening Now';
    }

    // If event is in the past
    return 'Past Event';
  }

  isEventPast(dateStr: string): boolean {
    const parsed = this.parseEventDate(dateStr as unknown);
    if (!parsed) {
      return false;
    }
    const eventDate = parsed.getTime();
    const now = new Date().getTime();
    const diff = eventDate - now;
    const fourHoursInMs = 4 * 60 * 60 * 1000;
    return diff < 0 && Math.abs(diff) >= fourHoursInMs;
  }

  getCapacityPercentage(event: EventResponse): number {
    if (!event.maxParticipants || event.maxParticipants === 0) return 0;
    const pct = (event.acceptedParticipants / event.maxParticipants) * 100;
    return Math.min(Math.round(pct), 100);
  }

  getHostCapacityPercentage(event: EventResponse): number {
    if (!event.maxHosts || event.maxHosts === 0) return 0;
    const pct = (event.acceptedHosts / event.maxHosts) * 100;
    return Math.min(Math.round(pct), 100);
  }

  onEdit(event: EventResponse): void {
    this.router.navigate(['/admin/events/edit', event.idEvent]);
  }

  onDelete(event: EventResponse): void {
    if (confirm(`Are you sure you want to delete "${event.title}"?`)) {
      this.eventService.deleteEvent(event.idEvent).subscribe({
        next: () => this.loadEvents(),
        error: () => alert('Failed to delete event.')
      });
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PUBLISHED': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'DRAFT': return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'CANCELLED': return 'bg-rose-50 text-rose-600 border-rose-100';
      default: return 'bg-slate-50 text-slate-500';
    }
  }
  
  formatDate(dateStr: string): string {
    const parsed = this.parseEventDate(dateStr as unknown);
    if (!parsed) {
      return 'Date unavailable';
    }
    return parsed.toLocaleString([], { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
}
