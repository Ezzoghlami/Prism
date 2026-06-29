import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TeacherCourse {
  id?: number;
  teacherId: number;
  courseId: number;
  teacher?: { id: number; prenom: string; nom: string; email: string };
  course?: { id: number; name: string };
}

export interface Teacher {
  id: number;
  prenom: string;
  nom: string;
  email: string;
}

export interface Course {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class TeacherCourseService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) {}

  getTeachers(): Observable<Teacher[]> {
    return this.http.get<Teacher[]>(`${this.apiUrl}/users/teachers`);
  }

  getCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${this.apiUrl}/courses`);
  }

  assign(data: TeacherCourse): Observable<any> {
    return this.http.post(`${this.apiUrl}/teacher-courses`, data);
  }

  getAll(): Observable<TeacherCourse[]> {
    return this.http.get<TeacherCourse[]>(`${this.apiUrl}/teacher-courses`);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/teacher-courses/${id}`);
  }
}
