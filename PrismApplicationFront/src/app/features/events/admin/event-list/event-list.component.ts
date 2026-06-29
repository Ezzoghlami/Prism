import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { EventService, EventResponse, Establishment } from '../../../../services/event.service';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-event-list',
  templateUrl: './event-list.component.html',
  styleUrls: ['./event-list.component.css']
})
export class EventListComponent implements OnInit {

  events: EventResponse[] = [];
  filteredEvents: EventResponse[] = [];
  pagedEvents: EventResponse[] = []; // Data for current page

  isLoading = true;
  errorMessage = '';
  searchTerm = '';
  selectedDateFrom = '';
  selectedDateTo = '';
  selectedEstablishmentId: number | null = null;
  establishments: Establishment[] = [];

  // Pagination
  pageSize = 5;
  currentPage = 1;
  totalItems = 0;

  // Host Invitation Modal
  showHostInviteModal = false;
  selectedEventForInvite: any = null;

  private searchSubject = new Subject<string>();

  constructor(
    private eventService: EventService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadEvents();
    this.loadEstablishments();

    // Debounce search to prevent flickering and focus loss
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

  loadEvents(filter: any = {}, showGlobalLoader: boolean = true): void {
    if (showGlobalLoader) {
      this.isLoading = true;
    }
    this.errorMessage = '';

    if (this.selectedEstablishmentId) {
      this.eventService.getEventsByEstablishment(this.selectedEstablishmentId).subscribe({
        next: (data) => {
          this.events = data;
          this.applyLocalFilters();
          this.isLoading = false;
        },
        error: (err) => {
          this.errorMessage = 'Failed to load events for this establishment.';
          this.isLoading = false;
        }
      });
    } else {
      this.eventService.filterEvents(filter).subscribe({
        next: (data) => {
          this.events = data;
          this.filteredEvents = [...this.events];
          this.applyPaging();
          this.isLoading = false;
        },
        error: (err) => {
          this.errorMessage = 'Failed to load events. Please check that the backend server is running.';
          this.isLoading = false;
          console.error(err);
        }
      });
    }
  }

  applyLocalFilters(): void {
    this.filteredEvents = this.events.filter(e => {
      const matchTitle = !this.searchTerm || e.title.toLowerCase().includes(this.searchTerm.toLowerCase());
      const eDate = this.parseToDate(e.eventDate);
      
      if (!eDate) return matchTitle; // If date is invalid but title matches, keep it (or filter out if strict)

      const matchFrom = !this.selectedDateFrom || eDate >= new Date(this.selectedDateFrom);
      const matchTo = !this.selectedDateTo || eDate <= new Date(this.selectedDateTo + 'T23:59:59');
      return matchTitle && matchFrom && matchTo;
    });
    this.applyPaging();
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadEvents({
      title: this.searchTerm,
      dateFrom: this.selectedDateFrom ? `${this.selectedDateFrom}T00:00:00` : undefined,
      dateTo: this.selectedDateTo ? `${this.selectedDateTo}T23:59:59` : undefined
    }, false);
  }

  loadEstablishments(): void {
    this.eventService.getAllEstablishments().subscribe(data => this.establishments = data);
  }

  onSearch(term: string): void {
    this.searchTerm = term;
    this.currentPage = 1;
    this.searchSubject.next(term);
  }

  onDateChange(): void {
    this.currentPage = 1;
    this.loadEvents({
      title: this.searchTerm,
      dateFrom: this.selectedDateFrom ? `${this.selectedDateFrom}T00:00:00` : undefined,
      dateTo: this.selectedDateTo ? `${this.selectedDateTo}T23:59:59` : undefined
    }, false);
  }

  applyPaging(): void {
    this.totalItems = this.filteredEvents.length;
    const startIndex = (this.currentPage - 1) * this.pageSize;
    this.pagedEvents = this.filteredEvents.slice(startIndex, startIndex + this.pageSize);
  }

  onPageChange(page: number): void {
    const maxPage = Math.ceil(this.totalItems / this.pageSize);
    if (page < 1 || page > maxPage) return;
    this.currentPage = page;
    this.applyPaging();
  }

  onPageSizeChange(event: any): void {
    this.pageSize = Number(event.target.value);
    this.currentPage = 1; // Reset to first page
    this.applyPaging();
  }

  get totalPages(): number {
    return Math.ceil(this.totalItems / this.pageSize) || 1;
  }

  get startIndex(): number {
    return this.totalItems === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get endIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalItems);
  }

  onNewEvent(): void {
    this.router.navigate(['/admin/events/new']);
  }

  onEdit(event: EventResponse): void {
    this.router.navigate(['/admin/events/edit', event.idEvent]);
  }

  onView(event: EventResponse): void {
    this.router.navigate(['/admin/events/view', event.idEvent]);
  }

  onDelete(event: EventResponse): void {
    if (event.status !== 'DRAFT') return;
    const confirmed = window.confirm(`Are you sure you want to delete "${event.title}"? This action cannot be undone.`);
    if (confirmed) {
      this.eventService.deleteEvent(event.idEvent).subscribe({
        next: () => {
          this.events = this.events.filter(e => e.idEvent !== event.idEvent);
          this.filteredEvents = this.filteredEvents.filter(e => e.idEvent !== event.idEvent);
          this.applyPaging();
        },
        error: (err) => {
          alert('Failed to delete the event. Please try again.');
          console.error(err);
        }
      });
    }
  }

  onTarget(event: EventResponse): void {
    if (event.visibility === 'PUBLIC') return;
    this.router.navigate(['/admin/events/edit', event.idEvent, 'target']);
  }

  onInviteHosts(event: EventResponse): void {
    this.selectedEventForInvite = event;
    this.showHostInviteModal = true;
  }

  onCloseHostInviteModal(): void {
    this.showHostInviteModal = false;
    this.selectedEventForInvite = null;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'PUBLISHED': return 'status-published';
      case 'DRAFT': return 'status-draft';
      case 'CANCELLED': return 'status-cancelled';
      default: return 'status-draft';
    }
  }

  getTypeClass(type: string): string {
    return type === 'ONLINE' ? 'type-online' : 'type-onsite';
  }

  getEnvClass(env: string): string {
    return env === 'INDOOR' ? 'env-indoor' : 'env-outdoor';
  }

  formatDate(dateInput: any): string {
    const date = this.parseToDate(dateInput);
    if (!date) return '—';
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  isFutureEvent(dateInput: any): boolean {
    const date = this.parseToDate(dateInput);
    if (!date) return false;
    return date > new Date();
  }

  /**
   * Robustly parses a date input which could be:
   * 1. A standard ISO string (e.g., "2024-05-20T14:30:00")
   * 2. A Jackson-serialized array (e.g., [2024, 5, 20, 14, 30])
   */
  private parseToDate(dateInput: any): Date | null {
    if (!dateInput) return null;

    // Handle Jackson Array format: [year, month, day, hour, minute, second, nano]
    if (Array.isArray(dateInput)) {
      const [year, month, day, hour = 0, minute = 0, second = 0] = dateInput;
      // Note: JavaScript Date months are 0-indexed (0=Jan, 1=Feb...)
      return new Date(year, month - 1, day, hour, minute, second);
    }

    // Handle String format
    const date = new Date(dateInput);
    return isNaN(date.getTime()) ? null : date;
  }
}
