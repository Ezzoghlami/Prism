import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { TimetableService, TimetableSlot } from '../../../../../services/timetable.service';
import { CalendarEventsService } from '../../../../../services/calendar-events.service';
import { TeacherAttendanceComponent } from '../../attendance/teacher-attendance/teacher-attendance.component';

@Component({
  selector: 'app-teacher-timetable',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FullCalendarModule, TeacherAttendanceComponent],
  template: `
    <div class="d-flex align-items-center gap-2 mb-4">
      <div>
        <h4 class="mb-0">Teacher Schedule</h4>
        <p class="text-muted mb-0" style="font-size:13px;">
          All your classes across the week
        </p>
      </div>
    </div>

    <div *ngIf="errorMsg" class="alert alert-danger">{{ errorMsg }}</div>

    <div *ngIf="loading" class="text-center py-5">
      <div class="spinner-border text-primary mb-3"></div>
      <p class="text-muted">Loading your schedule...</p>
    </div>

    <!-- Stats bar -->
    <div class="row g-3 mb-3" *ngIf="!loading && slots.length > 0">
      <div class="col-md-3">
        <div class="card border-0 shadow-sm text-center"
             style="border-left:4px solid #0d6efd !important;">
          <div class="card-body py-2">
            <h4 class="text-primary mb-0">{{ slots.length }}</h4>
            <p class="text-muted mb-0" style="font-size:12px;">Total sessions</p>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card border-0 shadow-sm text-center"
             style="border-left:4px solid #22c55e !important;">
          <div class="card-body py-2">
            <h4 class="text-success mb-0">{{ uniqueClasses }}</h4>
            <p class="text-muted mb-0" style="font-size:12px;">Classes taught</p>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card border-0 shadow-sm text-center"
             style="border-left:4px solid #eab308 !important;">
          <div class="card-body py-2">
            <h4 class="text-warning mb-0">{{ uniqueCourses }}</h4>
            <p class="text-muted mb-0" style="font-size:12px;">Courses assigned</p>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card border-0 shadow-sm text-center"
             style="border-left:4px solid #6f42c1 !important;">
          <div class="card-body py-2">
            <h4 style="color:#6f42c1;" class="mb-0">{{ uniqueRooms }}</h4>
            <p class="text-muted mb-0" style="font-size:12px;">Rooms used</p>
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
                <span class="text-muted">Class</span><br/>
                <strong>{{ selectedEvent.extendedProps?.className || '—' }}</strong>
              </div>
              <div class="col-6">
                <span class="text-muted">Course</span><br/>
                <strong>Course {{ selectedEvent.extendedProps?.courseId }}</strong>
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
            <button class="btn btn-primary btn-sm"
                    (click)="openAttendance()">
              📝 Prendre présence
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Attendance Modal -->
    <app-teacher-attendance 
      *ngIf="showAttendance" 
      [slot]="selectedSlot" 
      [teacherId]="teacherId"
      (close)="showAttendance = false">
    </app-teacher-attendance>
  `
})
export class TeacherTimetableComponent implements OnInit {
  teacherId!: number;
  slots: any[] = [];
  loading = true;
  errorMsg = '';
  selectedEvent: any = null;
  selectedSlot: TimetableSlot | null = null;
  showAttendance = false;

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
    initialDate: new Date().toISOString().split('T')[0],
    eventClick: this.onEventClick.bind(this)
  };

  constructor(
    private timetableService: TimetableService,
    private eventsService: CalendarEventsService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    const teacherIdParam = this.route.snapshot.params['teacherId'];
    console.log('Teacher ID param:', teacherIdParam);
    this.teacherId = Number(teacherIdParam);
    if (!this.teacherId || isNaN(this.teacherId)) {
      this.errorMsg = 'Teacher ID not found.';
      this.loading = false;
      return;
    }
    console.log('Loading timetable for teacher:', this.teacherId);
    this.timetableService.getByTeacher(this.teacherId).subscribe({
      next: data => {
        this.slots = data || [];
        const events = this.eventsService.slotsToEvents(this.slots);
        if (events.length > 0 && events[0]?.start) {
          this.calendarOptions = {
            ...this.calendarOptions,
            events,
            initialDate: events[0].start.split('T')[0]
          };
        } else {
          this.calendarOptions = {
            ...this.calendarOptions,
            events,
            initialDate: new Date().toISOString().split('T')[0]
          };
        }
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMsg = 'Failed to load teacher schedule.';
      }
    });
  }

  get uniqueClasses(): number {
    return new Set(this.slots.map(s => s.timetable?.schoolClass?.id)).size;
  }

  get uniqueCourses(): number {
    return new Set(this.slots.map(s => s.courseId)).size;
  }

  get uniqueRooms(): number {
    return new Set(this.slots.map(s => s.room?.id)).size;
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
    const slotId = Number(info.event.id);
    this.selectedSlot = this.slots.find(s => s.id === slotId) || null;
  }

  openAttendance() {
    if (this.selectedSlot) {
      this.showAttendance = true;
    }
  }
}