import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Grade {
  id?: number;
  name: string;
  gradeOrder?: number;
  establishment?: any;
}

@Injectable({ providedIn: 'root' })
export class GradeService {
  private url = `${environment.apiUrl}/grades`;

  constructor(private http: HttpClient) {}

  getByEstablishment(establishmentId: number): Observable<Grade[]> {
    return this.http.get<Grade[]>(`${this.url}/establishment/${establishmentId}`);
  }

  getByDepartment(departmentId: number): Observable<Grade[]> {
    return this.http.get<Grade[]>(`${this.url}/by-department/${departmentId}`);
  }

  saveGrades(establishmentId: number, grades: Grade[]): Observable<Grade[]> {
    return this.http.post<Grade[]>(`${this.url}/establishment/${establishmentId}`, grades);
  }

  delete(gradeId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${gradeId}`);
  }
}
