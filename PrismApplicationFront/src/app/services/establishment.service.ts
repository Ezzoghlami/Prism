import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Establishment {
  id?: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city: string;
  country: string;
  website?: string;
  logoUrl?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
}

export interface EstablishmentStats {
  totalStudents: number;
  activeClasses: number;
  averageFillRate: number;
  totalDepartments: number;
}

@Injectable({ providedIn: 'root' })
export class EstablishmentService {
  private url = `${environment.apiUrl}/establishments`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Establishment[]> {
    return this.http.get<Establishment[]>(this.url);
  }

  getById(id: number): Observable<Establishment> {
    return this.http.get<Establishment>(`${this.url}/${id}`);
  }

  create(e: Establishment): Observable<Establishment> {
    return this.http.post<Establishment>(this.url, e);
  }

  update(id: number, e: Establishment): Observable<Establishment> {
    return this.http.put<Establishment>(`${this.url}/${id}`, e);
  }

  updateStatus(id: number, status: string): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/status?status=${status}`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  getStats(id: number): Observable<EstablishmentStats> {
    return this.http.get<EstablishmentStats>(`${this.url}/${id}/stats`);
  }
}
