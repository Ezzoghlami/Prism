import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import {
  TimetableService,
  TimetableSlot,
  AttendanceStatus,
  AttendanceEntryDto,
  AttendanceSubmitRequest,
  AttendanceRecordDto,
  Course
} from '../../../../../services/timetable.service';
import { CalendarEventsService } from '../../../../../services/calendar-events.service';
import { MockStudentService, MockStudent } from '../../../../../services/mock-student.service';
import { AttendanceService } from '../../../../../services/attendance.service';
import { AuthService } from '../../../../../services/auth.service';
import { UserService, User } from '../../../../../services/user.service';

interface SelectedSession {
  slotId: number;
  classId: number;
  className: string;
  attendanceDate: string;
  courseId: number;
  sessionType?: string;
  room?: string;
  teacherName?: string;
}

@Component({
  selector: 'app-teacher-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, FullCalendarModule],
  template: `
    <div class="profile-page min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70"></div>
      <div class="relative z-10 max-w-7xl mx-auto">
    <!-- Header Section -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
      <div>
        <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Teacher Profile
          <span *ngIf="teacherProfile" class="text-indigo-600 dark:text-indigo-400 font-medium text-xl ml-2">- {{ teacherProfile.prenom }} {{ teacherProfile.nom }}</span>
        </h2>
      </div>
      <div class="flex flex-wrap gap-3">
        <a [routerLink]="chatAiLink" [queryParams]="{ teacherId: teacherId }" class="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg shadow-sm hover:bg-indigo-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
          <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          Chat with AI
        </a>
      </div>
    </div>

    <!-- Loading State -->
    <div *ngIf="loading" class="flex flex-col items-center justify-center py-12">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mb-4"></div>
      <p class="text-slate-500 dark:text-slate-400 text-sm">Loading teacher data...</p>
    </div>

    <div *ngIf="!loading" class="space-y-6">
      
      <!-- Weekly Schedule -->
      <div class="premium-card">
        <div class="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 class="text-base font-semibold text-slate-900 dark:text-white">Weekly schedule</h3>
          <p class="text-xs text-slate-500 mt-1">Click a session to take attendance for that class and date.</p>
        </div>
        <div class="p-4">
          <full-calendar [options]="calendarOptions"></full-calendar>
        </div>
      </div>

      <!-- No Selection Prompt -->
      <div *ngIf="!selectedSession" class="px-6 py-8 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 text-center flex flex-col items-center justify-center">
        <div class="w-12 h-12 bg-white dark:bg-slate-700 rounded-full shadow-sm flex items-center justify-center mb-3">
          <svg class="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"></path></svg>
        </div>
        <p class="text-slate-500 dark:text-slate-400 font-medium">Select a class session in the calendar above.</p>
        <p class="text-xs text-slate-400 dark:text-slate-500 mt-1">The student list will appear here for attendance tracking.</p>
      </div>

      <!-- Attendance Panel -->
      <div *ngIf="selectedSession" class="premium-card overflow-hidden">
        <div class="px-6 py-5 bg-indigo-50/50 dark:bg-indigo-900/20 border-b border-indigo-100 dark:border-indigo-800/50 flex flex-wrap justify-between items-start gap-4">
          <div>
            <h3 class="text-lg font-bold text-indigo-900 dark:text-indigo-100 flex items-center gap-2">
              <svg class="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              Attendance &mdash; {{ selectedSession.className }}
            </h3>
            <div class="mt-2 flex flex-wrap items-center gap-2 text-sm text-indigo-700 dark:text-indigo-300">
              <span class="inline-flex items-center px-2 py-0.5 rounded bg-white/60 dark:bg-black/20 font-medium">{{ selectedSession.attendanceDate }}</span>
              <span>&bull;</span>
              <span class="font-medium">{{ selectedSession.courseLabel || 'Course #' + selectedSession.courseId }}</span>
              <ng-container *ngIf="selectedSession.sessionType">
                <span>&bull;</span>
                <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200">{{ selectedSession.sessionType }}</span>
              </ng-container>
              <ng-container *ngIf="selectedSession.room">
                <span>&bull;</span>
                <span>Room: {{ selectedSession.room }}</span>
              </ng-container>
            </div>
          </div>
          <button type="button" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50 shadow-sm transition-colors" (click)="clearSession()">
            Clear selection
          </button>
        </div>
        
        <div class="p-6">
          <div *ngIf="sessionLoading" class="flex items-center justify-center py-8 text-indigo-600">
            <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mr-3"></div>
            <span class="text-sm font-medium">Loading students...</span>
          </div>

          <div *ngIf="!sessionLoading && sessionError" class="p-4 mb-4 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
            {{ sessionError }}
          </div>

          <div *ngIf="!sessionLoading && !sessionError" class="overflow-x-auto">
            <table class="w-full text-left text-sm whitespace-nowrap">
               <thead class="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                <tr>
                  <th class="px-4 py-3 font-medium uppercase tracking-wider text-xs w-12 text-center">#</th>
                  <th class="px-4 py-3 font-medium uppercase tracking-wider text-xs">Student Name</th>
                  <th class="px-4 py-3 font-medium uppercase tracking-wider text-xs">Email</th>
                  <th class="px-4 py-3 font-medium uppercase tracking-wider text-xs text-center w-48">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                <tr *ngFor="let s of sessionStudents; let i = index" class="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                  <td class="px-4 py-3 text-center text-slate-400 font-medium">{{ i + 1 }}</td>
                  <td class="px-4 py-3 font-medium text-slate-900 dark:text-white">{{ s.prenom }} {{ s.nom }}</td>
                  <td class="px-4 py-3 text-slate-500 dark:text-slate-400">{{ s.email }}</td>
                  <td class="px-4 py-3 text-center">
                    <div class="inline-flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                      <button type="button" 
                              class="px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200"
                              [ngClass]="sessionAttendance[s.id!] === AttendanceStatus.PRESENT ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'"
                              (click)="setSessionAttendance(s.id!, AttendanceStatus.PRESENT)">
                        Present
                      </button>
                      <button type="button" 
                              class="px-3 py-1 rounded-md text-xs font-semibold transition-all duration-200"
                              [ngClass]="sessionAttendance[s.id!] === AttendanceStatus.ABSENT ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'"
                              (click)="setSessionAttendance(s.id!, AttendanceStatus.ABSENT)">
                        Absent
                      </button>
                    </div>
                  </td>
                </tr>
                <tr *ngIf="sessionStudents.length === 0">
                  <td colspan="4" class="px-6 py-12 text-center text-slate-500">
                    <svg class="w-10 h-10 mx-auto text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                    No students currently assigned to this class.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div class="flex justify-end mt-6 pt-4 border-t border-slate-100 dark:border-slate-800" *ngIf="!sessionLoading && !sessionError && sessionStudents.length > 0">
            <button class="inline-flex items-center justify-center px-5 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg shadow-sm hover:bg-indigo-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-75 disabled:cursor-not-allowed"
                    [disabled]="savingSession"
                    (click)="saveSessionAttendance()">
              <svg *ngIf="savingSession" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              {{ savingSession ? 'Saving...' : 'Submit Attendance' }}
            </button>
          </div>
        </div>
      </div>
      
      <!-- Notifications -->
      <div *ngIf="successMsg" class="p-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-between shadow-sm">
        <div class="flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
          <span class="font-medium">{{ successMsg }}</span>
        </div>
        <button (click)="successMsg=''" class="text-emerald-500 hover:text-emerald-800"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
      </div>
      <div *ngIf="errorMsg" class="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-between shadow-sm">
         <div class="flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <span class="font-medium">{{ errorMsg }}</span>
        </div>
        <button (click)="errorMsg=''" class="text-rose-500 hover:text-rose-800"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
      </div>

      <div class="mt-8 mb-4 flex items-center justify-between">
        <h3 class="text-lg font-bold text-slate-900 dark:text-white">My Classes & Courses</h3>
      </div>
      
      <div *ngIf="classes.length === 0" class="p-6 text-center premium-card">
        <svg class="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
        <p class="text-slate-500 font-medium">No classes scheduled yet.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let detail of classDetails" class="premium-card relative group hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden p-5 flex flex-col h-full" (click)="toggleClass(detail)">
          <!-- Top Accent Line -->
          <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
          
          <div class="flex justify-between items-start mb-3">
            <h4 class="text-[15px] font-bold text-slate-900 dark:text-white">{{ detail.class.className }}</h4>
            <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
              {{ detail.class.level }}
            </span>
          </div>
          
          <div class="text-sm text-slate-500 mb-4 flex items-center gap-1">
             <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
             {{ detail.class.currentStudents }} students
          </div>

          <!-- Courses area -->
          <div class="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
             <div *ngIf="detail.loadingCourses" class="flex items-center gap-2 text-xs text-indigo-500 font-medium">
                <span class="animate-spin h-3 w-3 border-2 border-indigo-500 border-t-transparent rounded-full"></span>
                Loading courses...
             </div>
             <div *ngIf="detail.coursesLoaded" class="flex flex-wrap gap-1.5 h-16">
                <!-- If expanded, show all. If collapsed, show max 3 -->
               <span *ngFor="let c of (detail.expanded ? detail.courses : detail.courses.slice(0, 3))" 
                     class="inline-flex px-2 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md text-[11px] font-semibold whitespace-nowrap">
                 {{ c.name || 'Course ' + c.id }}
               </span>
               <span *ngIf="!detail.expanded && detail.courses.length > 3" class="inline-flex px-2 py-1 bg-slate-50 text-slate-500 border border-slate-100 rounded-md text-[11px] font-semibold">
                 +{{ detail.courses.length - 3 }} more
               </span>
               <span *ngIf="detail.courses.length === 0" class="text-xs text-slate-400 italic">No courses assigned to you here.</span>
             </div>
          </div>
        </div>
      </div>
    </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .profile-page {
      border: 1px solid rgba(226, 232, 240, 0.7);
    }

    .premium-card {
      background: rgba(255, 255, 255, 0.72);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.6);
      border-radius: 1rem;
      box-shadow: 0 8px 30px rgba(15, 23, 42, 0.08);
    }
  `]
})
export class TeacherProfileComponent implements OnInit {
  readonly AttendanceStatus = AttendanceStatus;

  teacherId!: number;
  teacherProfile?: User;
  courses: Course[] = [];
  slots: TimetableSlot[] = [];
  classes: any[] = [];
  classDetails: any[] = [];
  loading = true;
  successMsg = '';
  errorMsg = '';

  selectedSession: (SelectedSession & { courseLabel?: string }) | null = null;
  sessionStudents: MockStudent[] = [];
  sessionAttendance: { [studentId: number]: AttendanceStatus } = {};
  sessionLoading = false;
  sessionError = '';
  savingSession = false;

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'timeGridWeek',
    headerToolbar: { left: 'prev,next today', center: 'title', right: 'timeGridWeek,timeGridDay' },
    slotMinTime: '07:00:00',
    slotMaxTime: '20:00:00',
    allDaySlot: false,
    weekends: false,
    height: 420,
    events: []
  };

  /** AI route matches current shell (`/admin` or `/prof`). */
  get chatAiLink(): string[] {
    return this.router.url.split('?')[0].startsWith('/prof') ? ['/prof', 'ai'] : ['/admin', 'ai'];
  }

  constructor(
    private timetableService: TimetableService,
    private eventsService: CalendarEventsService,
    private studentService: MockStudentService,
    private attendanceService: AttendanceService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private userService: UserService
  ) {
    const paramId = this.route.snapshot.params['teacherId'];
    if (paramId) {
      this.teacherId = Number(paramId);
    } else {
      this.teacherId = this.authService.getCurrentUserNumericId() || 0;
    }
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.userService.getById(this.teacherId).subscribe({
      next: user => this.teacherProfile = user,
      error: err => console.error('Could not load teacher profile', err)
    });

    this.timetableService.getCourses().subscribe({
      next: allCourses => {
        this.courses = allCourses || [];
        this.timetableService.getByTeacher(this.teacherId).subscribe({
          next: slots => {
            this.slots = slots || [];
            const events = this.eventsService.slotsToEvents(this.slots, this.courses);
            this.calendarOptions = {
              ...this.calendarOptions,
              events,
              eventClick: (info: EventClickArg) => this.onEventClick(info)
            };
          }
        });

        this.timetableService.getTeacherClasses(this.teacherId).subscribe({
          next: classes => {
            this.classes = classes;
            this.classDetails = classes.map((c: any) => ({
              class: c,
              courses: [] as any[],
              coursesLoaded: false,
              loadingCourses: true,
              expanded: false
            }));

            this.classDetails.forEach(detail => {
              this.timetableService.getTeacherCoursesForClass(this.teacherId, detail.class.classId).subscribe({
                next: courseIds => {
                  detail.courses = (courseIds || []).map((id: number) => {
                    const found = this.courses.find(C => C.id === id);
                    return { id, name: found ? found.name : 'Course ' + id };
                  });
                  detail.coursesLoaded = true;
                  detail.loadingCourses = false;
                },
                error: () => {
                  detail.loadingCourses = false;
                  detail.coursesLoaded = true;
                }
              });
            });

            this.loading = false;
          },
          error: () => (this.loading = false)
        });
      },
      error: () => (this.loading = false)
    });
  }

  onEventClick(info: EventClickArg) {
    const p: any = info.event.extendedProps || {};
    const slotId = Number(info.event.id);
    const classId = p.classId != null ? Number(p.classId) : NaN;
    const rawDate = p.slotDate || (info.event.startStr ? info.event.startStr.split('T')[0] : '');
    if (!slotId || !classId || !rawDate) {
      this.errorMsg = 'This event is missing class or date information; cannot take attendance.';
      setTimeout(() => (this.errorMsg = ''), 4000);
      return;
    }
    this.errorMsg = '';
    this.successMsg = '';
    this.selectedSession = {
      slotId,
      classId,
      className: p.className || 'Class',
      attendanceDate: rawDate,
      courseId: Number(p.courseId),
      courseLabel: p.courseName || (p.courseId != null ? 'Course ' + p.courseId : undefined),
      sessionType: p.sessionType,
      room: p.room,
      teacherName: p.teacherName
    };
    this.loadSessionStudents();
  }

  clearSession() {
    this.selectedSession = null;
    this.sessionStudents = [];
    this.sessionAttendance = {};
    this.sessionError = '';
  }

  loadSessionStudents() {
    if (!this.selectedSession) return;
    this.sessionLoading = true;
    this.sessionError = '';
    this.sessionStudents = [];
    this.sessionAttendance = {};

    const { classId, slotId, attendanceDate } = this.selectedSession;

    this.studentService.getByClass(classId).subscribe({
      next: students => {
        this.sessionStudents = students || [];
        this.attendanceService.getAttendanceBySlot(slotId, attendanceDate).subscribe({
          next: records => {
            const map: { [id: number]: AttendanceStatus } = {};
            this.sessionStudents.forEach(s => {
              const row = records.find((r: AttendanceRecordDto) => r.studentId === s.id);
              map[s.id!] = row ? (row.status as AttendanceStatus) : AttendanceStatus.PRESENT;
            });
            this.sessionAttendance = map;
            this.sessionLoading = false;
          },
          error: () => {
            const map: { [id: number]: AttendanceStatus } = {};
            this.sessionStudents.forEach(s => {
              map[s.id!] = AttendanceStatus.PRESENT;
            });
            this.sessionAttendance = map;
            this.sessionLoading = false;
          }
        });
      },
      error: () => {
        this.sessionError = 'Could not load students for this class.';
        this.sessionLoading = false;
      }
    });
  }

  setSessionAttendance(studentId: number, status: AttendanceStatus) {
    this.sessionAttendance = { ...this.sessionAttendance, [studentId]: status };
  }

  saveSessionAttendance() {
    if (!this.selectedSession) return;
    const { slotId, classId, className, attendanceDate } = this.selectedSession;
    const entries: AttendanceEntryDto[] = this.sessionStudents.map(s => ({
      studentId: s.id!,
      studentName: `${s.prenom} ${s.nom}`,
      status: this.sessionAttendance[s.id!] || AttendanceStatus.PRESENT
    }));

    const request: AttendanceSubmitRequest = {
      slotId,
      classId,
      className,
      attendanceDate,
      entries
    };

    this.savingSession = true;
    this.successMsg = '';
    this.errorMsg = '';

    this.attendanceService.submitAttendance(this.teacherId, request).subscribe({
      next: () => {
        this.savingSession = false;
        this.successMsg = 'Attendance saved successfully.';
        setTimeout(() => (this.successMsg = ''), 3500);
      },
      error: err => {
        this.savingSession = false;
        this.errorMsg = err.error?.message || err.message || 'Failed to save attendance.';
      }
    });
  }

  toggleClass(detail: any) {
    detail.expanded = !detail.expanded;
  }
}
