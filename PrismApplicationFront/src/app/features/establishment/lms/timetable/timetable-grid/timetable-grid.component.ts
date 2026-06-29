import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TimetableService, TimetableSlot } from '../../../../../services/timetable.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { RoomService, Room } from '../../../../../services/room.service';
import { TimeSlotService, TimeSlot } from '../../../../../services/time-slot.service';
import { CalendarService } from '../../../../../services/calendar.service';
@Component({
  selector: 'app-timetable-grid',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-4">
      <div class="d-flex align-items-center gap-2">
        <a [routerLink]="['/admin', 'establishments', establishmentId, 'dashboard']"
           class="btn btn-outline-secondary btn-sm">← Back</a>
        <div>
          <h4 class="mb-0">Timetable</h4>
          <p class="text-muted mb-0" style="font-size:13px;">
            View and edit weekly schedules
          </p>
        </div>
      </div>
      <a [routerLink]="['/admin', 'establishments', establishmentId, 'timetable', 'generate']"
         class="btn btn-primary">Generate timetable</a>
    </div>

    <div *ngIf="successMsg" class="alert alert-success alert-dismissible fade show">
      {{ successMsg }}
      <button type="button" class="btn-close" (click)="successMsg=''"></button>
    </div>

    <div *ngIf="errorMsg" class="alert alert-danger alert-dismissible fade show">
      {{ errorMsg }}
      <button type="button" class="btn-close" (click)="errorMsg=''"></button>
    </div>

    <!-- Filter bar -->
    <div class="card shadow-sm mb-4">
      <div class="card-body">
        <div class="row g-3 align-items-end">
          <div class="col-md-5">
            <label class="form-label fw-medium">View by class</label>
            <select class="form-select" [(ngModel)]="selectedClassId"
                    (change)="loadByClass()">
              <option [ngValue]="null">-- Select a class --</option>
              <option *ngFor="let c of classes" [ngValue]="c.id">
                {{ c.name }} — {{ c.level }} ({{ c.academicYear }})
              </option>
            </select>
          </div>
          <div class="col-auto d-flex align-items-end pb-1">
            <span class="text-muted">or</span>
          </div>
          <div class="col-md-4">
            <label class="form-label fw-medium">View by teacher ID</label>
            <div class="input-group">
              <input class="form-control" type="number"
                     [(ngModel)]="teacherIdInput"
                     placeholder="Enter teacher ID"
                     (keyup.enter)="loadByTeacher()"/>
              <button class="btn btn-outline-primary"
                      (click)="loadByTeacher()">View</button>
            </div>
          </div>
          <div class="col-md-2" *ngIf="slots.length > 0">
            <button class="btn btn-outline-secondary w-100"
                    (click)="clearView()">Clear</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div *ngIf="loading" class="text-center py-5">
      <div class="spinner-border text-primary mb-3"></div>
      <p class="text-muted">Loading timetable...</p>
    </div>

    <!-- Empty state -->
    <div *ngIf="!loading && !hasSearched" class="text-center py-5">
      <div style="font-size:48px;" class="mb-3">📅</div>
      <h5>Select a class or teacher</h5>
      <p class="text-muted">Choose a class from the dropdown or enter a teacher ID.</p>
    </div>

    <div *ngIf="!loading && hasSearched && slots.length === 0"
         class="alert alert-warning d-flex align-items-center gap-2">
      <span>No timetable found for this selection.</span>
      <a [routerLink]="['/admin', 'establishments', establishmentId, 'timetable', 'generate']"
         class="btn btn-sm btn-warning ms-auto">Generate timetable →</a>
    </div>

    <!-- Timetable grid -->
    <div *ngIf="!loading && slots.length > 0">
      <div class="d-flex gap-2 mb-3 flex-wrap align-items-center">
        <span class="badge" style="background:#dbeafe;color:#1e40af;font-size:12px;padding:6px 10px;">LECTURE</span>
        <span class="badge" style="background:#dcfce7;color:#166534;font-size:12px;padding:6px 10px;">TD</span>
        <span class="badge" style="background:#fef9c3;color:#854d0e;font-size:12px;padding:6px 10px;">TP</span>
        <span class="badge" style="background:#fee2e2;color:#991b1b;font-size:12px;padding:6px 10px;">EXAM</span>
        <span class="ms-auto text-muted" style="font-size:13px;">
          {{ slots.length }} slot{{ slots.length > 1 ? 's' : '' }} total
        </span>
      </div>
<div *ngIf="slots.length > 0" class="d-flex align-items-center gap-2 mb-3">
  <button class="btn btn-outline-success btn-sm"
          (click)="exportToCalendar()"
          [disabled]="exportingCalendar">
    <span *ngIf="exportingCalendar"
          class="spinner-border spinner-border-sm me-2"></span>
    {{ exportingCalendar ? 'Exporting...' : 'Export to Google Calendar' }}
  </button>
  <span *ngIf="calendarMsg" class="text-success" style="font-size:13px;">
    ✓ {{ calendarMsg }}
  </span>
  <span *ngIf="calendarError" class="text-danger" style="font-size:13px;">
    ✗ {{ calendarError }}
  </span>
</div>
      <div class="table-responsive">
        <table class="table table-bordered bg-white shadow-sm mb-0"
               style="min-width:750px;">
          <thead>
            <tr>
              <th class="table-secondary text-center"
                  style="width:90px;vertical-align:middle;">Time</th>
              <th *ngFor="let day of days"
                  class="table-primary text-center"
                  style="vertical-align:middle;">
                {{ dayLabel(day) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let time of times">
              <td class="table-secondary text-center align-middle"
                  style="font-size:12px;font-weight:500;">
                {{ time.label }}<br/>
                <span class="text-muted" style="font-size:11px;">
                  {{ time.start.slice(0,5) }}–{{ time.end.slice(0,5) }}
                </span>
              </td>
              <td *ngFor="let day of days"
                  class="p-1 align-top" style="min-width:140px;">
                <ng-container *ngFor="let slot of getSlot(day, time.start)">
                  <div class="rounded p-2 mb-1 border"
                       [style.background]="slotBg(slot.sessionType)"
                       [style.border-color]="slotBorder(slot.sessionType) + ' !important'">
                    <div class="fw-medium mb-1" style="font-size:12px;"
                         [style.color]="slotText(slot.sessionType)">
                      Course {{ slot.courseId }}
                    </div>
                    <div class="text-muted" style="font-size:11px;">
                      Teacher {{ slot.teacherId }}
                    </div>
                    <div class="text-muted" style="font-size:11px;">
                      {{ slot.room?.name || '—' }}
                    </div>
                    <div class="mt-1">
                      <span class="badge" style="font-size:10px;"
                        [style.background]="slotBorder(slot.sessionType)"
                        style="color:white;">
                        {{ slot.sessionType }}
                      </span>
                    </div>
                    <div class="text-muted mt-1" style="font-size:10px;"
                         *ngIf="slot.timetable?.schoolClass?.name">
                      {{ slot.timetable.schoolClass.name }}
                    </div>
                    <!-- Action buttons -->
                    <div class="d-flex gap-1 mt-2">
                      <button class="btn btn-outline-primary"
                              style="font-size:10px;padding:2px 6px;"
                              (click)="openEdit(slot)">Edit</button>
                      <button class="btn btn-outline-danger"
                              style="font-size:10px;padding:2px 6px;"
                              (click)="deleteSlot(slot)">Delete</button>
                    </div>
                  </div>
                </ng-container>
                <div *ngIf="getSlot(day, time.start).length === 0"
                     class="text-center text-muted py-2"
                     style="font-size:11px;">—</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Delete confirmation modal -->
    <div *ngIf="confirmDeleteSlot"
         class="modal d-block" style="background:rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header border-0">
            <h5 class="modal-title text-danger">Delete slot</h5>
          </div>
          <div class="modal-body">
            Are you sure you want to delete the slot for
            <strong>Course {{ confirmDeleteSlot.courseId }}</strong>
            on <strong>{{ confirmDeleteSlot.dayOfWeek }}</strong>
            at <strong>{{ confirmDeleteSlot.startTime.slice(0,5) }}</strong>?
          </div>
          <div class="modal-footer border-0">
            <button class="btn btn-outline-secondary"
                    (click)="confirmDeleteSlot=null">Cancel</button>
            <button class="btn btn-danger"
                    (click)="confirmDeleteAction()">Yes, delete</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Edit slot modal -->
    <div *ngIf="editingSlot"
         class="modal d-block" style="background:rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header border-0">
            <h5 class="modal-title">Edit slot — Course {{ editingSlot.courseId }}</h5>
            <button type="button" class="btn-close"
                    (click)="editingSlot=null"></button>
          </div>
          <div class="modal-body">

            <div *ngIf="editError" class="alert alert-danger">{{ editError }}</div>

            <div class="mb-3">
              <label class="form-label">Day</label>
              <select class="form-select" [(ngModel)]="editForm.dayOfWeek">
                <option *ngFor="let d of days" [value]="d">{{ dayLabel(d) }}</option>
              </select>
            </div>

            <div class="row">
              <div class="col mb-3">
                <label class="form-label">Start time</label>
                <input class="form-control" type="time"
                       [(ngModel)]="editForm.startTime"/>
              </div>
              <div class="col mb-3">
                <label class="form-label">End time</label>
                <input class="form-control" type="time"
                       [(ngModel)]="editForm.endTime"/>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label">Session type</label>
              <select class="form-select" [(ngModel)]="editForm.sessionType">
                <option value="LECTURE">Lecture</option>
                <option value="TD">TD</option>
                <option value="TP">TP</option>
                <option value="EXAM">Exam</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label">Teacher ID</label>
              <input class="form-control" type="number"
                     [(ngModel)]="editForm.teacherId"/>
            </div>

            <div class="mb-3">
              <label class="form-label">Room</label>
              <select class="form-select" [(ngModel)]="editForm.roomId">
                <option *ngFor="let r of rooms" [ngValue]="r.id">
                  {{ r.name }} ({{ r.type }} · {{ r.capacity }} seats)
                </option>
              </select>
            </div>

          </div>
          <div class="modal-footer border-0">
            <button class="btn btn-outline-secondary"
                    (click)="editingSlot=null">Cancel</button>
            <button class="btn btn-primary"
                    (click)="saveEdit()" [disabled]="editSaving">
              <span *ngIf="editSaving"
                    class="spinner-border spinner-border-sm me-2"></span>
              {{ editSaving ? 'Saving...' : 'Save changes' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class TimetableGridComponent implements OnInit {
  establishmentId!: number;
  classes: SchoolClass[] = [];
  slots: TimetableSlot[] = [];
  rooms: Room[] = [];
  selectedClassId: number | null = null;
  teacherIdInput: number | null = null;
  loading = false;
  hasSearched = false;
  successMsg = '';
  errorMsg = '';

  confirmDeleteSlot: TimetableSlot | null = null;
  editingSlot: TimetableSlot | null = null;
  editError = '';
  editSaving = false;
  editForm: any = {};
  exportingCalendar = false;
calendarMsg = '';
calendarError = '';

  days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
 times: { label: string; start: string; end: string }[] = [];

  constructor(
    private timetableService: TimetableService,
    private classService: SchoolClassService,
    private roomService: RoomService,
      private timeSlotService: TimeSlotService,
private calendarService: CalendarService,
    private route: ActivatedRoute
  ) {}

ngOnInit() {
  this.establishmentId = this.route.snapshot.params['id'];

  this.classService.getActiveByEstablishment(this.establishmentId).subscribe({
    next: data => this.classes = data,
    error: () => this.errorMsg = 'Failed to load classes.'
  });

  this.roomService.getByEstablishment(this.establishmentId).subscribe({
    next: data => this.rooms = data
  });

  this.timeSlotService.getByEstablishment(this.establishmentId).subscribe({
    next: data => {
      if (data && data.length > 0) {
        this.times = data.map(s => ({
          label: s.label || 'Slot',
          start: s.startTime.length === 5 ? s.startTime + ':00' : s.startTime,
          end: s.endTime.length === 5 ? s.endTime + ':00' : s.endTime
        }));
      } else {
        // fallback to defaults if no custom slots configured
        this.times = [
          { label: 'Morning 1', start: '08:00:00', end: '10:00:00' },
          { label: 'Morning 2', start: '10:00:00', end: '12:00:00' },
          { label: 'Afternoon 1', start: '13:00:00', end: '15:00:00' },
          { label: 'Afternoon 2', start: '15:00:00', end: '17:00:00' },
        ];
      }
    },
    error: () => {
      this.times = [
        { label: 'Morning 1', start: '08:00:00', end: '10:00:00' },
        { label: 'Morning 2', start: '10:00:00', end: '12:00:00' },
        { label: 'Afternoon 1', start: '13:00:00', end: '15:00:00' },
        { label: 'Afternoon 2', start: '15:00:00', end: '17:00:00' },
      ];
    }
  });
}
exportToCalendar() {
  if (!this.selectedClassId) {
    this.calendarError = 'Please select a class first.';
    return;
  }
  this.exportingCalendar = true;
  this.calendarMsg = '';
  this.calendarError = '';

  this.calendarService.exportClassToCalendar(this.selectedClassId).subscribe({
    next: res => {
      this.exportingCalendar = false;
      if (res.success) {
        this.calendarMsg = res.message;
      } else {
        this.calendarError = res.message;
      }
    },
    error: err => {
      this.exportingCalendar = false;
      this.calendarError = 'Export failed. Make sure you are authenticated.';
    }
  });
}
  loadByClass() {
    if (!this.selectedClassId) return;
    this.teacherIdInput = null;
    this.loading = true;
    this.hasSearched = true;
    this.timetableService.getByClass(this.selectedClassId).subscribe({
      next: data => { this.slots = data; this.loading = false; },
      error: () => { this.loading = false; this.errorMsg = 'Failed to load timetable.'; }
    });
  }

  loadByTeacher() {
    if (!this.teacherIdInput) return;
    this.selectedClassId = null;
    this.loading = true;
    this.hasSearched = true;
    this.timetableService.getByTeacher(this.teacherIdInput).subscribe({
      next: data => { this.slots = data; this.loading = false; },
      error: () => { this.loading = false; this.errorMsg = 'Failed to load teacher timetable.'; }
    });
  }

  clearView() {
    this.slots = [];
    this.selectedClassId = null;
    this.teacherIdInput = null;
    this.hasSearched = false;
  }

  getSlot(day: string, startTime: string): TimetableSlot[] {
    return this.slots.filter(
      s => s.dayOfWeek === day && s.startTime === startTime
    );
  }

  deleteSlot(slot: TimetableSlot) {
    this.confirmDeleteSlot = slot;
  }

  confirmDeleteAction() {
    if (!this.confirmDeleteSlot) return;
    this.timetableService.deleteSlot(this.confirmDeleteSlot.id!).subscribe({
      next: () => {
        this.successMsg = 'Slot deleted successfully.';
        this.confirmDeleteSlot = null;
        this.reload();
      },
      error: () => {
        this.errorMsg = 'Failed to delete slot.';
        this.confirmDeleteSlot = null;
      }
    });
  }

  openEdit(slot: TimetableSlot) {
    this.editingSlot = slot;
    this.editError = '';
    this.editForm = {
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime?.slice(0, 5),
      endTime: slot.endTime?.slice(0, 5),
      sessionType: slot.sessionType,
      teacherId: slot.teacherId,
      roomId: slot.room?.id
    };
  }

saveEdit() {
  if (!this.editingSlot) return;
  this.editSaving = true;
  this.editError = '';

  const payload = {
    dayOfWeek: this.editForm.dayOfWeek,
    startTime: this.editForm.startTime + ':00',
    endTime: this.editForm.endTime + ':00',
    sessionType: this.editForm.sessionType,
    teacherId: this.editForm.teacherId,
    room: { id: this.editForm.roomId }
  };

  this.timetableService.updateSlot(this.editingSlot.id!, payload).subscribe({
    next: () => {
      this.editSaving = false;
      this.editingSlot = null;
      this.successMsg = 'Slot updated successfully.';
      this.reload();
    },
    error: err => {
      this.editSaving = false;
      const msg = err.error?.message || '';
      if (msg.includes('ROOM_CONFLICT')) {
        this.editError = msg.split('ROOM_CONFLICT|')[1] ||
          'This room is already booked at the selected time.';
      } else if (msg.includes('TEACHER_CONFLICT')) {
        this.editError = msg.split('TEACHER_CONFLICT|')[1] ||
          'This teacher is already booked at the selected time.';
      } else if (msg.includes('Room not found')) {
        this.editError = 'Selected room not found. Please select a valid room.';
      } else if (msg.includes('Slot not found')) {
        this.editError = 'This slot no longer exists. Refresh the page.';
      } else {
        this.editError = 'Failed to update slot. Please check your input.';
      }
    }
  });
}

  reload() {
    if (this.selectedClassId) this.loadByClass();
    else if (this.teacherIdInput) this.loadByTeacher();
  }

  dayLabel(day: string): string {
    const labels: any = {
      MONDAY: 'Monday', TUESDAY: 'Tuesday', WEDNESDAY: 'Wednesday',
      THURSDAY: 'Thursday', FRIDAY: 'Friday'
    };
    return labels[day] || day;
  }

  slotBg(type: string): string {
    const map: any = {
      LECTURE: '#dbeafe', TD: '#dcfce7',
      TP: '#fef9c3', EXAM: '#fee2e2', OTHER: '#f3f4f6'
    };
    return map[type] || '#f3f4f6';
  }

  slotBorder(type: string): string {
    const map: any = {
      LECTURE: '#3b82f6', TD: '#22c55e',
      TP: '#eab308', EXAM: '#ef4444', OTHER: '#9ca3af'
    };
    return map[type] || '#9ca3af';
  }

  slotText(type: string): string {
    const map: any = {
      LECTURE: '#1e40af', TD: '#166534',
      TP: '#854d0e', EXAM: '#991b1b', OTHER: '#374151'
    };
    return map[type] || '#374151';
  }
}