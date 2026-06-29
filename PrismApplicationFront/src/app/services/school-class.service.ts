import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SchoolClass {
  id?: number;
  name: string;
  level: string;
  academicYear: string;
  maxStudents: number;
  currentStudents?: number;
  active?: boolean;
  gradeId?: number;
  department?: any;
}

@Injectable({ providedIn: 'root' })
export class SchoolClassService {
  private url = `${environment.apiUrl}/classes`;

  constructor(private http: HttpClient) {}

  getByDepartment(departmentId: number): Observable<SchoolClass[]> {
    return this.http.get<SchoolClass[]>(`${this.url}/by-department/${departmentId}`);
  }

  getById(id: number): Observable<SchoolClass> {
    return this.http.get<SchoolClass>(`${this.url}/${id}`);
  }

  getActiveByEstablishment(establishmentId: number): Observable<SchoolClass[]> {
    return this.http.get<SchoolClass[]>(`${this.url}/active/by-establishment/${establishmentId}`);
  }

  getDetail(id: number): Observable<any> {
    return this.http.get<any>(`${this.url}/${id}/detail`);
  }

  create(departmentId: number, sc: SchoolClass): Observable<SchoolClass> {
    return this.http.post<SchoolClass>(`${this.url}/department/${departmentId}`, sc);
  }

  update(id: number, sc: SchoolClass): Observable<SchoolClass> {
    return this.http.put<SchoolClass>(`${this.url}/${id}`, sc);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
