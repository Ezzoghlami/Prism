import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MockStudent {
  id?: number;
  prenom: string;
  nom: string;
  email: string;
  establishmentId?: number;
  gradeId?: number;
  departmentId?: number;
  classId?: number;
  grade?: { id: number; name: string };
  department?: { id: number; name: string };
}

export interface AutoCreateRequest {
  establishmentId: number;
  gradeId: number;
  departmentId: number;
  academicYear: string;
  gradeName: string;
}

@Injectable({ providedIn: 'root' })
export class MockStudentService {
  private url = `${environment.apiUrl}/mock-students`;

  constructor(private http: HttpClient) {}

  getByEstablishment(establishmentId: number): Observable<MockStudent[]> {
    return this.http.get<MockStudent[]>(`${this.url}/establishment/${establishmentId}`);
  }

  getByClass(classId: number): Observable<MockStudent[]> {
    return this.http.get<MockStudent[]>(`${this.url}/class/${classId}`);
  }

  getUnassigned(establishmentId: number, gradeId: number, departmentId: number): Observable<MockStudent[]> {
    return this.http.get<MockStudent[]>(
      `${this.url}/unassigned?establishmentId=${establishmentId}&gradeId=${gradeId}&departmentId=${departmentId}`
    );
  }

  create(student: MockStudent): Observable<MockStudent> {
    return this.http.post<MockStudent>(this.url, student);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  autoCreateClasses(req: AutoCreateRequest): Observable<any[]> {
    return this.http.post<any[]>(`${this.url}/auto-create-classes`, req);
  }

  getUnassignedByGrade(establishmentId: number, gradeId: number): Observable<MockStudent[]> {
    return this.http.get<MockStudent[]>(
      `${this.url}/unassigned/by-grade?establishmentId=${establishmentId}&gradeId=${gradeId}`
    );
  }

  assignToClass(studentId: number, classId: number): Observable<MockStudent> {
    return this.http.patch<MockStudent>(`${this.url}/${studentId}/assign/${classId}`, {});
  }

  unassignFromClass(studentId: number): Observable<MockStudent> {
    return this.http.patch<MockStudent>(`${this.url}/${studentId}/unassign`, {});
  }

  getUnassignedByLevel(establishmentId: number, level: string): Observable<MockStudent[]> {
    return this.http.get<MockStudent[]>(
      `${this.url}/unassigned/by-level?establishmentId=${establishmentId}&level=${encodeURIComponent(level)}`
    );
  }
}
