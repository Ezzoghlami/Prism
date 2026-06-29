import { Component, OnInit } from '@angular/core';
import { EventService, EventResponse } from '../../../../services/event.service';
import { AuthService } from '../../../../services/auth.service';

@Component({
  selector: 'app-event-calendar-view',
  templateUrl: './event-calendar-view.component.html',
  styleUrl: './event-calendar-view.component.css',
  standalone: false
})
export class EventCalendarViewComponent implements OnInit {
  currentDate: Date = new Date();
  calendarDays: (number | null)[] = [];
  events: EventResponse[] = [];
  isLoading = false;
  userId: number | null = null;

  constructor(
    private eventService: EventService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user: any) => {
      if (user?.id) this.userId = user.id;
      this.loadEvents();
    });
  }

  loadEvents(): void {
    if (!this.userId) return;
    this.isLoading = true;
    this.eventService.getVisibleEvents(this.userId).subscribe({
      next: (data) => {
        this.events = data;
        this.generateCalendar();
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
      }
    });
  }

  generateCalendar(): void {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    
    this.calendarDays = days;
  }

  hasEvent(day: number | null): boolean {
    if (!day) return false;
    const dateStr = `${this.currentDate.getFullYear()}-${String(this.currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return this.events.some(e => e.eventDate.startsWith(dateStr));
  }

  getEventsForDay(day: number | null): EventResponse[] {
    if (!day) return [];
    const dateStr = `${this.currentDate.getFullYear()}-${String(this.currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return this.events.filter(e => e.eventDate.startsWith(dateStr));
  }

  nextMonth(): void {
    this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() + 1, 1);
    this.generateCalendar();
  }

  prevMonth(): void {
    this.currentDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth() - 1, 1);
    this.generateCalendar();
  }

  getMonthName(): string {
    return this.currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  }
}
