import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TimetableSlot {
  id?: number;
  courseId: number;
  teacherId: number;
  teacher?: { id: number; prenom: string; nom: string };
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  slotDate?: string;
  sessionType: string;
  sessionCategory?: string;
  room?: any;
  timetable?: any;
}

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT'
}

export interface AttendanceEntryDto {
  studentId: number;
  studentName: string;
  status: AttendanceStatus;
}

export interface AttendanceSubmitRequest {
  slotId: number;
  classId: number;
  className: string;
  attendanceDate: string;
  entries: AttendanceEntryDto[];
}

export interface AttendanceRecordDto {
  id?: number;
  studentId: number;
  studentName: string;
  status: AttendanceStatus;
  slotId: number;
  classId: number;
  className?: string;
  courseId: number;
  courseLabel?: string;
  attendanceDate: string;
  startTime?: string;
  endTime?: string;
  sessionType?: string;
  teacherName?: string;
}

export interface TeacherAttendanceSubmission {
  id: number;
  teacherId: number;
  teacherName: string;
  slotId: number;
  classId: number;
  className: string;
  submissionDate: string;
  submittedAt: string;
  studentCount: number;
  presentCount: number;
  absentCount: number;
}

export interface Course {
  id: number;
  courseId?: string;
  name: string;
  description?: string;
}

export interface TeacherCourse {
  id?: number;
  teacherId?: number;
  courseId?: number;
  teacher?: { id: number; prenom: string; nom: string; email: string };
  course?: { id: number; name: string; courseId?: string };
}

export interface UnscheduledCourse {
  courseId: number | null;
  reason: string;
  detail: string;
  suggestions?: string[];
}

export interface ScheduledSlot {
  courseId: number;
  teacherId: number;
  roomName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  className: string;
}

export interface GenerationResult {
  scheduledCourses: number;
  classesProcessed: number;
  scheduledSlots: ScheduledSlot[];
  unscheduledCourses: UnscheduledCourse[];
  skippedHolidays: string[];
  weekDates: string[];
}

export type OptimizationMode = 'CLASS' | 'LEVEL' | 'ESTABLISHMENT';
export type SemesterType = 'SEMESTER_1' | 'SEMESTER_2';

export interface OptimizationRequest {
  establishmentId: number;
  academicYear: string;
  semester?: SemesterType;
  weekStart: string;
  level?: string;
  className?: string;
  mode: OptimizationMode;
  gapWeight?: number;
  teacherLoadWeight?: number;
  levelGroupingWeight?: number;
  maxIterations?: number;
  strictConstraints?: boolean;
  slotIds?: number[];
  timetableId?: number;
}

export interface SwapInfo {
  slotAId: number;
  slotBId: number;
  classA: string;
  classB: string;
  fromDay: string;
  toDay: string;
  reason: string;
  scoreDelta: number;
}

export interface OptimizationResult {
  weekResolved: string;
  levelOptimized: string;
  totalSlotsAnalyzed: number;
  classesInvolved: number;
  teachersInvolved: number;
  scoreBefore: number;
  scoreAfter: number;
  improvementPercent: number;
  gapPenaltyBefore: number;
  gapPenaltyAfter: number;
  teacherLoadVarianceBefore: number;
  teacherLoadVarianceAfter: number;
  levelGroupingPenaltyBefore: number;
  levelGroupingPenaltyAfter: number;
  iterationsRun: number;
  swapsApplied: number;
  swaps: SwapInfo[];
}

export interface ClassInfo {
  id: number;
  name: string;
  level: string;
  departmentId?: number;
  departmentName?: string;
}

export type RiskSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface TimetableRisk {
  severity: RiskSeverity;
  category: string;
  title: string;
  detail: string;
  recommendation: string;
}

export interface TimetableTotals {
  totalSlots: number;
  totalTeachers: number;
  totalClasses: number;
}

export interface TimetableRiskReport {
  weekStart: string;
  weekEnd: string;
  totals: TimetableTotals;
  risks: TimetableRisk[];
}

@Injectable({ providedIn: 'root' })
export class TimetableService {
  private url = `${environment.apiUrl}/timetable`;

  constructor(private http: HttpClient) {}

  generate(
    establishmentId: number,
    level: string,
    semester: string,
    academicYear: string,
    courseIds: number[],
    weekStart: string,
    notifyEmail?: string
  ): Observable<GenerationResult> {
    let url = `${this.url}/generate?establishmentId=${establishmentId}&level=${level}&semester=${semester}&academicYear=${academicYear}&weekStart=${weekStart}`;
    if (notifyEmail) url += `&notifyEmail=${notifyEmail}`;
    return this.http.post<GenerationResult>(url, courseIds);
  }

  generateWithScope(
    establishmentId: number,
    scope: 'level' | 'class',
    classId: number | null,
    level: string,
    semester: string,
    academicYear: string,
    courseIds: number[],
    weekStart: string,
    notifyEmail?: string,
    slotIds: number[] = []
  ): Observable<GenerationResult> {
    let url = `${this.url}/generate?establishmentId=${establishmentId}&semester=${semester}&academicYear=${academicYear}&weekStart=${weekStart}`;
    if (scope === 'level' && level) {
      url += `&level=${encodeURIComponent(level)}`;
    } else if (scope === 'class' && classId) {
      url += `&classId=${classId}`;
    }
    if (notifyEmail) url += `&notifyEmail=${notifyEmail}`;
    if (slotIds.length > 0) {
      url += `&slotIds=${slotIds.join(',')}`;
    }
    return this.http.post<GenerationResult>(url, courseIds);
  }

  addRattrapage(dto: any): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/timetable/rattrapage`, dto);
  }

  copyWeek(
    establishmentId: number,
    sourceWeekStart: string,
    targetWeekStart: string,
    academicYear: string,
    semester: string
  ): Observable<GenerationResult> {
    return this.http.post<GenerationResult>(
      `${this.url}/copy-week?establishmentId=${establishmentId}&sourceWeekStart=${sourceWeekStart}&targetWeekStart=${targetWeekStart}&academicYear=${academicYear}&semester=${semester}`,
      {}
    );
  }

  getTeacherClasses(teacherId: number): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/timetable/teacher/${teacherId}/classes`);
  }

  getTeacherCoursesForClass(teacherId: number, classId: number): Observable<number[]> {
    return this.http.get<number[]>(`${environment.apiUrl}/timetable/teacher/${teacherId}/class/${classId}/courses`);
  }

  updateSlot(slotId: number, slot: any): Observable<any> {
    return this.http.put<any>(`${this.url}/slot/${slotId}`, slot);
  }

  getByClass(classId: number): Observable<TimetableSlot[]> {
    return this.http.get<TimetableSlot[]>(`${this.url}/class/${classId}`);
  }

  getTeachersByClass(classId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.url}/class/${classId}/teachers`);
  }

  getByLevel(
    establishmentId: number,
    level: string,
    academicYear: string,
    semester: string,
    weekStart: string
  ): Observable<TimetableSlot[]> {
    return this.http.get<TimetableSlot[]>(
      `${this.url}/level/slots?establishmentId=${establishmentId}&level=${encodeURIComponent(level)}&academicYear=${academicYear}&semester=${semester}&weekStart=${weekStart}`
    );
  }

  getByTeacher(teacherId: number): Observable<TimetableSlot[]> {
    return this.http.get<TimetableSlot[]>(`${this.url}/teacher/${teacherId}`);
  }

  deleteSlot(slotId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/slot/${slotId}`);
  }

  getTeacherCourses(): Observable<TeacherCourse[]> {
    return this.http.get<TeacherCourse[]>(`${environment.apiUrl}/teacher-courses`);
  }

  getTeacherCoursesByTeacher(teacherId: number): Observable<TeacherCourse[]> {
    return this.http.get<TeacherCourse[]>(`${environment.apiUrl}/teacher-courses/by-teacher/${teacherId}`);
  }

  assignTeacherCourse(tc: TeacherCourse): Observable<TeacherCourse> {
    return this.http.post<TeacherCourse>(`${environment.apiUrl}/teacher-courses`, tc);
  }

  removeTeacherCourse(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/teacher-courses/${id}`);
  }

  getCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${environment.apiUrl}/courses`);
  }

  optimize(request: OptimizationRequest): Observable<OptimizationResult> {
    return this.http.post<OptimizationResult>(`${environment.apiUrl}/timetable/optimize`, request);
  }

  getOptimizationScore(request: OptimizationRequest): Observable<OptimizationResult> {
    const params = new URLSearchParams();
    if (request.establishmentId) params.append('establishmentId', request.establishmentId.toString());
    if (request.weekStart) params.append('weekStart', request.weekStart);
    if (request.level) params.append('level', request.level);
    if (request.semester) params.append('semester', request.semester);
    if (request.academicYear) params.append('academicYear', request.academicYear);
    return this.http.get<OptimizationResult>(`${environment.apiUrl}/timetable/optimize/score?${params.toString()}`);
  }

  getClassesByEstablishment(establishmentId: number): Observable<ClassInfo[]> {
    return this.http.get<ClassInfo[]>(`${environment.apiUrl}/classes/establishment/${establishmentId}`);
  }

  getWeeklyRiskReport(establishmentId: number, weekStart: string): Observable<TimetableRiskReport> {
    return this.http.get<TimetableRiskReport>(`${this.url}/risk-report?establishmentId=${establishmentId}&weekStart=${weekStart}`);
  }
}
