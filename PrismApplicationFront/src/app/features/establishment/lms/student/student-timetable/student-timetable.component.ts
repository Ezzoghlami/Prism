import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { TimetableService } from '../../../../../services/timetable.service';
import { CalendarEventsService } from '../../../../../services/calendar-events.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';

@Component({
  selector: 'app-student-timetable',
  standalone: true,
  imports: [CommonModule, FormsModule, FullCalendarModule , RouterLink],
  template: `
    <div class="rounded-3xl p-6 mb-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      
      <div class="relative z-10 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <a routerLink="/student/establishment" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all">
            <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Back
          </a>
          <div>
            <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-900 to-purple-900 dark:from-indigo-100 dark:to-purple-200">My Timetable</h2>
            <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">Your class schedule for this semester</p>
          </div>
        </div>
      </div>
    </div>

    <div *ngIf="errorMsg" class="alert alert-danger">{{ errorMsg }}</div>

    <div *ngIf="loading" class="text-center py-5">
      <div class="spinner-border text-primary mb-3"></div>
      <p class="text-muted">Loading your timetable...</p>
    </div>

    <!-- Class info card -->
    <div class="card shadow-sm mb-3" *ngIf="classInfo">
      <div class="card-body py-2">
        <div class="d-flex align-items-center gap-3">
          <div>
            <span class="badge bg-primary me-2">{{ classInfo.level }}</span>
            <span class="fw-medium">{{ classInfo.name }}</span>
          </div>
          <div class="text-muted ms-auto" style="font-size:13px;">
            {{ classInfo.academicYear }} ·
            {{ slots.length }} session{{ slots.length !== 1 ? 's' : '' }}
          </div>
        </div>
      </div>
    </div>

    <!-- Legend -->
    <div class="d-flex gap-2 mb-3 flex-wrap">
      <span class="badge" style="background:#dbeafe;color:#1e40af;font-size:12px;padding:6px 10px;">LECTURE</span>
      <span class="badge" style="background:#dcfce7;color:#166534;font-size:12px;padding:6px 10px;">TD</span>
      <span class="badge" style="background:#fef9c3;color:#854d0e;font-size:12px;padding:6px 10px;">TP</span>
      <span class="badge" style="background:#fee2e2;color:#991b1b;font-size:12px;padding:6px 10px;">EXAM</span>
    </div>

    <div class="card shadow-sm" *ngIf="!loading">
      <div class="card-body p-2">
        <full-calendar [options]="calendarOptions"></full-calendar>
      </div>
    </div>

    <!-- Event modal -->
    <div *ngIf="selectedEvent"
         class="modal d-block" style="background:rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header border-0"
               [style.background]="selectedEvent.backgroundColor"
               [style.color]="selectedEvent.textColor">
            <h6 class="modal-title">{{ selectedEvent.title }}</h6>
            <button class="btn-close" (click)="selectedEvent=null"></button>
          </div>
          <div class="modal-body" style="font-size:13px;">
            <div class="row g-2">
              <div class="col-6">
                <span class="text-muted">Date</span><br/>
                <strong>{{ selectedEvent.start | date:'fullDate' }}</strong>
              </div>
              <div class="col-6">
                <span class="text-muted">Time</span><br/>
                <strong>
                  {{ selectedEvent.start | date:'HH:mm' }} —
                  {{ selectedEvent.end | date:'HH:mm' }}
                </strong>
              </div>
              <div class="col-6">
                <span class="text-muted">Room</span><br/>
                <strong>{{ selectedEvent.extendedProps?.room }}</strong>
              </div>
              <div class="col-6">
                <span class="text-muted">Type</span><br/>
                <strong>{{ selectedEvent.extendedProps?.sessionType }}</strong>
              </div>
            </div>
          </div>
          <div class="modal-footer border-0">
            <button class="btn btn-outline-secondary btn-sm"
                    (click)="selectedEvent=null">Close</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class StudentTimetableComponent implements OnInit {
  classId!: number;
  slots: any[] = [];
  classInfo: SchoolClass | null = null;
  loading = true;
  errorMsg = '';
  selectedEvent: any = null;

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'timeGridWeek',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'timeGridWeek,timeGridDay,dayGridMonth'
    },
    slotMinTime: '07:00:00',
    slotMaxTime: '20:00:00',
    allDaySlot: false,
    weekends: false,
    height: 600,
    events: [],
    eventClick: this.onEventClick.bind(this)
  };

  constructor(
    private timetableService: TimetableService,
    private classService: SchoolClassService,
    private eventsService: CalendarEventsService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.classId = this.route.snapshot.params['classId'];
    this.classService.getById(this.classId).subscribe({
      next: c => this.classInfo = c
    });
    this.timetableService.getByClass(this.classId).subscribe({
      next: data => {
        this.slots = data;
        const events = this.eventsService.slotsToEvents(data);
        this.calendarOptions = {
          ...this.calendarOptions,
          events,
          initialDate: events.length > 0
            ? events[0].start.split('T')[0]
            : new Date().toISOString().split('T')[0]
        };
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMsg = 'Failed to load timetable.';
      }
    });
  }

  onEventClick(info: EventClickArg) {
    this.selectedEvent = {
      title: info.event.title,
      start: info.event.start,
      end: info.event.end,
      backgroundColor: info.event.backgroundColor,
      textColor: info.event.textColor,
      extendedProps: info.event.extendedProps
    };
  }
}