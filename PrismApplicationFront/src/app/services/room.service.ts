import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Room {
  id?: number;
  name: string;
  type: 'CLASSROOM' | 'LAB' | 'AMPHITHEATER' | 'CONFERENCE';
  capacity: number;
  floor?: number;
  building?: string;
  hasProjector: boolean;
  hasComputers: boolean;
  isAvailable?: boolean;
  establishment?: any;
}

@Injectable({ providedIn: 'root' })
export class RoomService {
  private url = `${environment.apiUrl}/rooms`;

  constructor(private http: HttpClient) {}

  getByEstablishment(establishmentId: number): Observable<Room[]> {
    return this.http.get<Room[]>(`${this.url}/by-establishment/${establishmentId}`);
  }

  getAvailable(establishmentId: number): Observable<Room[]> {
    return this.http.get<Room[]>(`${this.url}/available/by-establishment/${establishmentId}`);
  }

  create(establishmentId: number, r: Room): Observable<Room> {
    return this.http.post<Room>(`${this.url}/establishment/${establishmentId}`, r);
  }

  getById(id: number): Observable<Room> {
    return this.http.get<Room>(`${this.url}/${id}`);
  }

  update(id: number, r: Room): Observable<Room> {
    return this.http.put<Room>(`${this.url}/${id}`, r);
  }

  toggleAvailability(id: number, available: boolean): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/availability?available=${available}`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
