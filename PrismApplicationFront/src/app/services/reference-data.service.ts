import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReferenceDataService {

  private baseUrl = `${environment.apiUrl}/data`;

  constructor(private http: HttpClient) {}

  getEstablishments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/establishments`);
  }

  getDepartmentsByEstablishment(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/departments/by-establishment/${id}`);
  }

  getGradesByDepartment(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/grades/by-department/${id}`);  // needs backend endpoint
  }

  getGradesByEstablishment(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/grades/by-establishment/${id}`);  // ← fix: was /grades/establishment/
  }
}