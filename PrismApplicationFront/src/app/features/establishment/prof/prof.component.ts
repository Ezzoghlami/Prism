import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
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
} from '../../../services/timetable.service';
import { CalendarEventsService } from '../../../services/calendar-events.service';
import { MockStudentService, MockStudent } from '../../../services/mock-student.service';
import { AttendanceService } from '../../../services/attendance.service';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';

interface SelectedSession {
  slotId: number;
  classId: number;
  className: string;
  attendanceDate: string;
  courseId: number;
  sessionType?: string;
  room?: string;
  teacherName?: string;
  courseLabel?: string;
}

@Component({
  selector: 'app-establishment-prof',
  standalone: true,
  imports: [CommonModule, RouterLink, FullCalendarModule],
  templateUrl: './prof.component.html',
  styleUrl: './prof.component.css'
})
export class EstablishmentProfComponent implements OnInit {
  readonly AttendanceStatus = AttendanceStatus;

  teacherId?: number;
  teacherName: string = '';
  teacherFirstName: string = '';
  courses: Course[] = [];
  slots: TimetableSlot[] = [];
  classes: any[] = [];
  classDetails: any[] = [];
  loading = true;
  successMsg = '';
  errorMsg = '';
  calendarReady = false;

  selectedSession: SelectedSession | null = null;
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

  constructor(
    @Inject(PLATFORM_ID) private platformId: object,
    private timetableService: TimetableService,
    private eventsService: CalendarEventsService,
    private studentService: MockStudentService,
    private attendanceService: AttendanceService,
    private authService: AuthService,
    private userService: UserService
  ) {}

  ngOnInit() {
    const id = this.authService.getCurrentUserNumericId();
    console.log('🚀 Prof ngOnInit: Current user ID =', id);
    if (id == null) {
      this.loading = false;
      this.errorMsg = 'Could not resolve your user id from the session.';
      console.error('❌ No user ID found');
      return;
    }
    this.teacherId = id;
    this.errorMsg = '';
    this.calendarReady = isPlatformBrowser(this.platformId);
    
    const session = this.authService.getUserSession();
    console.log('📦 Auth session:', session);
    console.log('   - nom:', session?.nom);
    console.log('   - prenom:', session?.prenom);
    if (session) {
      this.teacherName = session.nom || '';
      this.teacherFirstName = session.prenom || '';
      console.log('✅ Teacher name set to:', this.teacherFirstName, this.teacherName);
    } else {
      console.warn('⚠️  Session is empty/null');
    }
    
    // Fallback: if session doesn't have the name, fetch from API
    if (!this.teacherName && !this.teacherFirstName) {
      console.log('🔄 Fetching teacher details from API...');
      this.userService.getById(id).subscribe({
        next: (user: any) => {
          console.log('✅ API returned user:', user);
          this.teacherName = user.nom || '';
          this.teacherFirstName = user.prenom || '';
          console.log('✅ Updated from API:', this.teacherFirstName, this.teacherName);
        },
        error: (err) => console.error('❌ API error:', err)
      });
    }
    
    this.load();
  }

  load() {
    const teacherId = this.teacherId;
    if (teacherId == null) {
      return;
    }
    this.timetableService.getCourses().subscribe({
      next: allCourses => {
        this.courses = allCourses || [];
        this.timetableService.getByTeacher(teacherId).subscribe({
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

        this.timetableService.getTeacherClasses(teacherId).subscribe({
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
              this.timetableService.getTeacherCoursesForClass(teacherId, detail.class.classId).subscribe({
                next: courseIds => {
                  detail.courses = (courseIds || []).map((cid: number) => {
                    const found = this.courses.find(C => C.id === cid);
                    return { id: cid, name: found ? found.name : 'Course ' + cid };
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

    this.attendanceService.submitAttendance(this.teacherId!, request).subscribe({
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

  getPresentLabelClass(studentId: number): string {
    const isPresent = this.sessionAttendance[studentId] === AttendanceStatus.PRESENT;
    return this.getLabelBaseClass() + (isPresent ? ' bg-emerald-500 text-white' : ' bg-slate-100 text-emerald-600 dark:bg-slate-800 dark:text-emerald-400');
  }

  getAbsentLabelClass(studentId: number): string {
    const isAbsent = this.sessionAttendance[studentId] === AttendanceStatus.ABSENT;
    return this.getLabelBaseClass() + (isAbsent ? ' bg-rose-500 text-white' : ' bg-slate-100 text-rose-600 dark:bg-slate-800 dark:text-rose-400');
  }

  private getLabelBaseClass(): string {
    return 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all';
  }
}
