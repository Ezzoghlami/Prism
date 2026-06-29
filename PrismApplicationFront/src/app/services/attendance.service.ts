import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AttendanceSubmitRequest,
  TeacherAttendanceSubmission,
  AttendanceRecordDto
} from './timetable.service';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private url = `${environment.apiUrl}/attendance`;

  constructor(private http: HttpClient) {}

  submitAttendance(teacherId: number, request: AttendanceSubmitRequest): Observable<any> {
    return this.http.post(`${this.url}/submit/${teacherId}`, request);
  }

  getAttendanceBySlot(slotId: number, date: string): Observable<AttendanceRecordDto[]> {
    return this.http.get<AttendanceRecordDto[]>(`${this.url}/slot/${slotId}?date=${date}`);
  }

  getClassAttendance(classId: number, date: string): Observable<AttendanceRecordDto[]> {
    return this.http.get<AttendanceRecordDto[]>(`${this.url}/class/${classId}?date=${date}`);
  }

  getStudentAbsences(studentId: number): Observable<AttendanceRecordDto[]> {
    return this.http.get<AttendanceRecordDto[]>(`${this.url}/student/${studentId}/absences`);
  }

  getSubmissions(date: string): Observable<TeacherAttendanceSubmission[]> {
    return this.http.get<TeacherAttendanceSubmission[]>(`${this.url}/submissions?date=${date}`);
  }
}
