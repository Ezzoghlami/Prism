import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TimeSlot {
  id?: number;
  slotOrder?: number;
  startTime: string;
  endTime: string;
  label: string;
  establishment?: any;
}

@Injectable({ providedIn: 'root' })
export class TimeSlotService {
  private url = `${environment.apiUrl}/time-slots`;

  constructor(private http: HttpClient) {}

  getByEstablishment(establishmentId: number): Observable<TimeSlot[]> {
    return this.http.get<TimeSlot[]>(`${this.url}/establishment/${establishmentId}`);
  }

  saveSlots(establishmentId: number, slots: TimeSlot[]): Observable<TimeSlot[]> {
    return this.http.post<TimeSlot[]>(`${this.url}/establishment/${establishmentId}`, slots);
  }

  delete(slotId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${slotId}`);
  }
}
