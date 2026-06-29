import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Department {
  id: number;
  name: string;
}

export interface Course {
  id: number;
  name: string;
  code: string;
}

export interface InvitationTargetDTO {
  userId: number;
  userFullName: string; 
  userEmail: string;    
  userType: 'STUDENT' | 'PROFESSOR' | 'TEACHER'; // Standardized naming
  roleInEvent: 'HOST' | 'PARTICIPANT';
  description: string;
  included?: boolean; 
}

export type TargetPreviewResponse = InvitationTargetDTO[];

@Injectable({
  providedIn: 'root'
})
export class EventTargetService {
  private readonly BASE_URL = 'https://tableful-musky-severity.ngrok-free.dev/api/event-targets';

  constructor(private http: HttpClient) {}

  getDepartmentsByEstablishment(establishmentId: number): Observable<Department[]> {
    return this.http.get<Department[]>(`${this.BASE_URL}/departments/${establishmentId}`);
  }

  // Corrected: Backend returns List<String>
  getAvailableLevels(departmentId: number): Observable<string[]> {
    return this.http.get<string[]>(`${this.BASE_URL}/levels/${departmentId}`);
  }

  getCoursesByEstablishment(establishmentId: number): Observable<Course[]> {
    return this.http.get<Course[]>(`${this.BASE_URL}/courses/${establishmentId}`);
  }

  // Corrected: Backend returns List<InvitationPreviewDTO>
  previewTargets(payload: {
    eventId: number;
    departmentId?: number;
    levels?: string[]; // Corrected: Backend expects List<String>
    courseIds?: number[];
    roleInEvent: string;
  }): Observable<TargetPreviewResponse> {
    return this.http.post<TargetPreviewResponse>(`${this.BASE_URL}/preview`, payload);
  }

  sendInvitations(payload: any): Observable<string> {
    return this.http.post(`${this.BASE_URL}/send`, payload, { responseType: 'text' });
  }

  getInvitationsByEvent(eventId: number): Observable<any[]> {
    return this.http.get<any[]>(`https://tableful-musky-severity.ngrok-free.dev/api/invitations/event/${eventId}`);
  }

  getTargetByEvent(eventId: number): Observable<any> {
    return this.http.get<any>(`${this.BASE_URL}/event/${eventId}`);
  }

  cancelTargeting(eventId: number): Observable<void> {
    return this.http.delete<void>(`${this.BASE_URL}/event/${eventId}`);
  }
}
