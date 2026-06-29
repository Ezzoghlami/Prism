import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type RagChatContextMode = 'general' | 'student' | 'teacher' | 'establishment';

export interface RagChatContext {
  mode: RagChatContextMode;
  studentId?: number;
  teacherId?: number;
  establishmentId?: number;
  className?: string;
}

export interface AskRequest {
  question: string;
  studentId?: number;
  establishmentId?: number;
  teacherId?: number;
  className?: string;
}

export interface ReportRequest {
  language?: string;
  departmentName?: string;
}

export interface HealthStatus {
  status: string;
  llm: string;
  embeddings: string;
  vector_db: string;
}

export interface StatsStatus {
  status: string;
  indexed_documents: number;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class RagService {
  private url = `${environment.apiUrl}/ai`;

  constructor(private http: HttpClient) {}

  ask(request: AskRequest): Observable<any> {
    return this.http.post(`${this.url}/ask`, request);
  }

  getHealth(): Observable<HealthStatus> {
    return this.http.get<HealthStatus>(`${this.url}/health`);
  }

  getStats(): Observable<StatsStatus> {
    return this.http.get<StatsStatus>(`${this.url}/stats`);
  }

  reindex(): Observable<any> {
    return this.http.post(`${this.url}/reindex`, {});
  }

  generateReport(type: string, id: number, language: string = 'English', extra?: any): Observable<any> {
    return this.http.post(`${this.url}/report/${type}/${id}`, { language, ...extra });
  }
}
