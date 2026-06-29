import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private url = `${environment.apiUrl}/calendar`;

  constructor(private http: HttpClient) {}

  exportClassToCalendar(
    classId: number,
    calendarId: string = 'primary',
    weekStart?: string
  ): Observable<any> {
    let url = `${this.url}/export/class/${classId}?calendarId=${calendarId}`;
    if (weekStart) url += `&weekStart=${weekStart}`;
    return this.http.post<any>(url, {});
  }

  getAuthUrl(): Observable<any> {
    return this.http.get<any>(`${this.url}/auth-url`);
  }
}
