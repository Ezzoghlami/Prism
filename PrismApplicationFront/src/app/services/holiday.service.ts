import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class HolidayService {
  private url = `${environment.apiUrl}/holidays`;

  constructor(private http: HttpClient) {}

  getHolidays(year: number, country: string = 'TN'): Observable<string[]> {
    return this.http.get<string[]>(`${this.url}/${year}/${country}`);
  }

  checkDate(date: string, country: string = 'TN'): Observable<any> {
    return this.http.get<any>(`${this.url}/check?date=${date}&country=${country}`);
  }
}
