import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AcademicPeriod {
  id?: number;
  name: string;
  periodType: string;
  startDate: string;
  endDate: string;
  description?: string;
  color?: string;
  academicYear: string;
}

@Injectable({ providedIn: 'root' })
export class AcademicCalendarService {
  private url = `${environment.apiUrl}/academic-calendar`;

  constructor(private http: HttpClient) {}

  getByEstablishment(id: number, year?: string): Observable<AcademicPeriod[]> {
    let url = `${this.url}/establishment/${id}`;
    if (year) url += `?academicYear=${year}`;
    return this.http.get<AcademicPeriod[]>(url);
  }

  create(establishmentId: number, period: AcademicPeriod): Observable<AcademicPeriod> {
    return this.http.post<AcademicPeriod>(`${this.url}/establishment/${establishmentId}`, period);
  }

  update(id: number, period: AcademicPeriod): Observable<AcademicPeriod> {
    return this.http.put<AcademicPeriod>(`${this.url}/${id}`, period);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
