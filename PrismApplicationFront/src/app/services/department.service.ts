import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface EstablishmentGrade {
  id: number;
  name: string;
  gradeOrder?: number;
}

export interface Department {
  id?: number;
  name: string;
  code: string;
  description?: string;
  headUserId?: number;
  establishment?: any;
  grades?: EstablishmentGrade[];
  gradeIds?: number[];
}

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private url = `${environment.apiUrl}/departments`;

  constructor(private http: HttpClient) {}

  getByEstablishment(establishmentId: number): Observable<Department[]> {
    return this.http.get<Department[]>(`${this.url}/by-establishment/${establishmentId}`);
  }

  getById(id: number): Observable<Department> {
    return this.http.get<Department>(`${this.url}/${id}`);
  }

  create(establishmentId: number, d: Department): Observable<Department> {
    const payload = {
      name: d.name,
      code: d.code,
      description: d.description,
      headUserId: d.headUserId ?? null,
      gradeIds: d.gradeIds || []
    };
    return this.http.post<Department>(`${this.url}/establishment/${establishmentId}`, payload);
  }

  update(id: number, d: Department): Observable<Department> {
    const payload = {
      name: d.name,
      code: d.code,
      description: d.description,
      headUserId: d.headUserId ?? null,
      gradeIds: d.gradeIds || []
    };
    return this.http.put<Department>(`${this.url}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
