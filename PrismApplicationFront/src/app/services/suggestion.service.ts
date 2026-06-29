import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EventResponse } from './event.service';
import { environment } from '../../environments/environment';

export interface EventSuggestionResponse {
  idSuggestion: number;
  title: string;
  description: string;
  type: 'ONLINE' | 'ONSITE';
  eventEnvironment: 'INDOOR' | 'OUTDOOR';
  visibility: string;
  proposedByFullName: string;
  proposedById: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'BLOCKED';
  adminComment: string | null;
  createdAt: string;
  imageUrl: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class SuggestionService {
  private readonly BASE_URL = `${environment.apiUrl}/suggestions`;

  constructor(private http: HttpClient) {}

  getAllSuggestions(): Observable<EventSuggestionResponse[]> {
    return this.http.get<EventSuggestionResponse[]>(this.BASE_URL);
  }

  getPendingSuggestions(): Observable<EventSuggestionResponse[]> {
    return this.http.get<EventSuggestionResponse[]>(`${this.BASE_URL}/pending`);
  }

  approveSuggestion(id: number, adminId: number): Observable<EventResponse> {
    return this.http.patch<EventResponse>(`${this.BASE_URL}/${id}/approve?adminId=${adminId}`, {});
  }

  rejectSuggestion(id: number, comment: string): Observable<EventSuggestionResponse> {
    return this.http.patch<EventSuggestionResponse>(`${this.BASE_URL}/${id}/reject?adminComment=${comment}`, {});
  }

  deleteSuggestion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.BASE_URL}/${id}`);
  }
}
