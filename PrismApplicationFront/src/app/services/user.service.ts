import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
export interface User {
  id?: number;
  nom?: string;
  prenom?: string;
  email?: string;
  /** LMS-style class assignment for student establishment profile */
  classId?: number | string | null;
  class_id?: number | string | null;
  schoolClassId?: number | string | null;
  classroomId?: number | string | null;
  class?: { id?: number | string } | number | string | null;
  schoolClass?: { id?: number | string } | number | string | null;
  establishmentId?: number | string | null;
  establishment_id?: number | string | null;
  role?: string;
  statut?: string;
  photo?: string;
  cin?: string;
  matricule?: string;
  gender?: string;
  address?: string;
  dateNaissance?: string;
  genre?: string;
  cv?: string;
  cvPath?: string;
  diploma?: string;
  diplomaPath?: string;
  diplome?: string;
  phoneNumber?: string;
  dateCreation?: string;
  deletionDate?: string;
  establishment?: any;
  department?: any;
  grade?: any;

  level?: string | null;

  // Admin / Enseignant
  poste?: string;
  service?: string;
  gradeName?: string;
  departmentName?: string;
  datePrisePoste?: string;

}

/** LMS components expect this name for profile payloads */
export type AppUser = User;

@Injectable({ providedIn: 'root' })
export class UserService {
  search(value: string) {
    throw new Error('Method not implemented.');
  }
  private apiUrl = `${environment.apiUrl}/users`;
  private dataUrl = `${environment.apiUrl}/data`;
  private baseUrl = environment.apiUrl;

  private userSubject = new BehaviorSubject<any>(null);
  user$ = this.userSubject.asObservable();


  constructor(private http: HttpClient, private authService: AuthService) {
    // Bridge to AuthService session
    const session = this.authService.getUserSession();
    if (session) {
      this.userSubject.next({
        id: this.authService.getCurrentUserNumericId(),
        ...session
      });
    }
  }

  getAll(page: number): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  getPending(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/pending`);
  }

  getById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  update(id: number, user: User): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, user);
  }

  create(formData: FormData) {
    return this.http.post(`${this.apiUrl}`, formData);
  }

  updateWithFiles(id: number, formData: FormData): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, formData);
  }

  updateJson(id: number, payload: any): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, payload);
  }
  uploadFiles(id: number, formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/files`, formData);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  approve(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${id}/approve`, {});
  }

  reject(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${id}/reject`, {});
  }

  /** === REFERENCE DATA === */
  getEstablishments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.dataUrl}/establishments`);
  }

  getDepartments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.dataUrl}/departments`);
  }

  getGrades(): Observable<any[]> {
    return this.http.get<any[]>(`${this.dataUrl}/grades`);
  }

  getDepartmentsByEstablishment(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.dataUrl}/departments/by-establishment/${id}`);
  }

  getGradesByEstablishment(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.dataUrl}/grades/by-establishment/${id}`);
  }


  /** Teachers linked to an establishment (LMS timetable / course assignment). */
  getTeachersByEstablishment(establishmentId: number): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(
      `${this.apiUrl}/establishments/${establishmentId}/teachers`
    );
  }

  getByEmail(email: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/by-email/${email}`);
  }

  getPendingByEstablishment(establishmentId: number): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/pending/by-establishment/${establishmentId}`);
  }

  // 🗑️ Trash Management
  getTrash(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/trash`);
  }

  restore(id: number): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}/restore`, {});
  }

  deletePermanently(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/permanent`);
  }

  emptyTrash(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/trash/empty`);
  }

  getGradesByDepartment(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.dataUrl}/grades/by-department/${id}`);
  }

  getPendingEntreprises(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiBaseUrl}/entreprise/pending`);
  }

  approveEntreprise(id: number): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/entreprise/${id}/approve`, {});
  }

  rejectEntreprise(id: number): Observable<any> {
    return this.http.put(`${environment.apiBaseUrl}/entreprise/${id}/reject`, {});
  }

}
