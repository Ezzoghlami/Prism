import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  TimetableService,
  TimetableSlot,
  Course,
  AttendanceRecordDto
} from '../../../services/timetable.service';
import { CalendarEventsService } from '../../../services/calendar-events.service';
import { SchoolClassService, SchoolClass } from '../../../services/school-class.service';
import { AttendanceService } from '../../../services/attendance.service';
import { UserService, User } from '../../../services/user.service';
import { AuthService } from '../../../services/auth.service';

export interface CourseTeacherRow {
  courseId: number;
  courseLabel: string;
  teachers: string[];
}

@Component({
  selector: 'app-establishment-student',
  templateUrl: './establishment.component.html',
  styleUrl: './establishment.component.css'
})
export class EstablishmentStudentComponent implements OnInit {
  studentId!: number;
  user: User | null = null;
  classInfo: SchoolClass | null = null;
  courses: Course[] = [];
  slots: TimetableSlot[] = [];
  courseRows: CourseTeacherRow[] = [];
  absences: AttendanceRecordDto[] = [];
  loading = true;
  loadError = '';
  selectedEvent: any = null;
  calendarReady = false;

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
    height: 520,
    events: [],
    eventClick: () => {}
  };

  constructor(
    @Inject(PLATFORM_ID) private platformId: object,
    private userService: UserService,
    private classService: SchoolClassService,
    private timetableService: TimetableService,
    private eventsService: CalendarEventsService,
    private attendanceService: AttendanceService,
    private authService: AuthService
  ) {}

  get aiChatQueryParams(): Record<string, string | number> {
    const q: Record<string, string | number> = {};
    if (this.studentId != null) {
      q['studentId'] = this.studentId;
    }
    if (this.classInfo?.name) {
      q['className'] = this.classInfo.name;
    }
    return q;
  }

  ngOnInit() {
    const fromAuth = this.authService.getCurrentUserNumericId();
    if (fromAuth == null) {
      this.loadError = 'Could not resolve your user id from the session.';
      this.loading = false;
      return;
    }
    this.studentId = fromAuth;
    this.calendarReady = isPlatformBrowser(this.platformId);
    this.calendarOptions = {
      ...this.calendarOptions,
      eventClick: this.onEventClick.bind(this)
    };
    this.loadProfile();
  }

  private loadProfile() {
    this.userService.getById(this.studentId).subscribe({
      next: u => {
        this.user = u;
        this.resolveStudentClass(u).subscribe({
          next: resolvedClass => {
            this.classInfo = resolvedClass;
            if (!resolvedClass?.id) {
              this.loading = false;
              return;
            }
            this.timetableService.getCourses().subscribe(fetchedCourses => {
              this.courses = fetchedCourses || [];
              this.timetableService.getByClass(resolvedClass.id!).subscribe({
                next: data => {
                  this.slots = data || [];
                  this.courseRows = this.buildCourseRows(this.slots, this.courses);
                  const events = this.eventsService.slotsToEvents(this.slots, this.courses);
                  this.calendarOptions = {
                    ...this.calendarOptions,
                    events,
                    initialDate:
                      events.length > 0 ? events[0].start.split('T')[0] : new Date().toISOString().split('T')[0]
                  };
                  this.loading = false;
                },
                error: () => {
                  this.loadError = 'Could not load timetable.';
                  this.loading = false;
                }
              });
            });
          },
          error: () => {
            this.loading = false;
          }
        });
        this.attendanceService.getStudentAbsences(this.studentId).subscribe({
          next: rows => (this.absences = rows || []),
          error: () => {}
        });
      },
      error: () => {
        this.loadError = 'Student not found.';
        this.loading = false;
      }
    });
  }

  private resolveUserClassId(user: User | null | undefined): number | null {
    const candidates: unknown[] = [
      user?.classId,
      user?.class_id,
      user?.schoolClassId,
      user?.classroomId,
      typeof user?.class === 'object' ? user?.class?.id : user?.class,
      typeof user?.schoolClass === 'object' ? user?.schoolClass?.id : user?.schoolClass
    ];

    for (const candidate of candidates) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return null;
  }

  private resolveUserEstablishmentId(user: User | null | undefined): number | null {
    const candidates: unknown[] = [
      user?.establishmentId,
      user?.establishment_id,
      user?.establishment?.id,
      user?.department?.establishment?.id
    ];

    for (const candidate of candidates) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return null;
  }

  private resolveStudentClass(user: User | null | undefined) {
    const classId = this.resolveUserClassId(user);
    const establishmentId = this.resolveUserEstablishmentId(user);
    const level = (user?.level || '').trim();

    if (classId) {
      return this.classService.getById(classId).pipe(
        catchError(() => this.findClassByLevel(establishmentId, level))
      );
    }

    return this.findClassByLevel(establishmentId, level);
  }

  private findClassByLevel(establishmentId: number | null, level: string) {
    if (!establishmentId || !level) {
      return of(null);
    }

    const wanted = this.normalizeClassLabel(level);
    return this.classService.getActiveByEstablishment(establishmentId).pipe(
      map((classes: SchoolClass[]) => {
        const list = classes || [];
        return (
          list.find(c => this.normalizeClassLabel(c.name) === wanted) ||
          list.find(c => this.normalizeClassLabel(c.level) === wanted) ||
          null
        );
      }),
      catchError(() => of(null))
    );
  }

  private normalizeClassLabel(value: string | null | undefined): string {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  private buildCourseRows(slots: TimetableSlot[], allCourses: Course[]): CourseTeacherRow[] {
    const map = new Map<number, Set<string>>();
    for (const s of slots) {
      const cid = s.courseId;
      if (!map.has(cid)) map.set(cid, new Set());
      const t = s.teacher
        ? `${s.teacher.prenom} ${s.teacher.nom}`
        : s.teacherId
          ? `Teacher #${s.teacherId}`
          : '—';
      map.get(cid)!.add(t);
    }
    return Array.from(map.entries())
      .map(([courseId, teachers]) => {
        const found = allCourses.find(c => c.id === courseId);
        return {
          courseId,
          courseLabel: found ? found.name : 'Course ' + courseId,
          teachers: Array.from(teachers).sort()
        };
      })
      .sort((a, b) => a.courseId - b.courseId);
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
