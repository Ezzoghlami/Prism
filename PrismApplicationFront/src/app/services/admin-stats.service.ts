import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UserStats {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalAdmins: number;
  pending: number;
  active: number;
  blocked: number;
}

export interface DayRegistration {
  date: string;
  count: number;
}

@Injectable({ providedIn: 'root' })
export class AdminStatsService {
  private base = 'http://localhost:8080/api/users';

  constructor(private http: HttpClient) {}

  getStats(): Observable<UserStats> {
    return this.http.get<UserStats>(`${this.base}/stats`);
  }

  getRegistrationsPerDay(): Observable<DayRegistration[]> {
    return this.http.get<DayRegistration[]>(`${this.base}/registrations-per-day`);
  }

  getRecentUsers(): Observable<any[]> {
    return this.http.get<any[]>(this.base);
  }
}