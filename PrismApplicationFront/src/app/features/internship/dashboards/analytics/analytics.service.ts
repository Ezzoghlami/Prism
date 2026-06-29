import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { tap, switchMap, take, catchError } from 'rxjs/operators';
import { UserService } from '../../../../services/user.service';
import { environment } from '../../../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class AnalyticsService {
    private _data: BehaviorSubject<any> = new BehaviorSubject(null);

    constructor(
        private _httpClient: HttpClient,
        private _userService: UserService
    ) { }

    get data$(): Observable<any> {
        return this._data.asObservable();
    }

    fetchStudentData(userId: number, year: number): Observable<any> {
        return this._httpClient.get(`${environment.apiBaseUrl}/analytics/student/${userId}/${year}`).pipe(
            catchError(() => of({
                dailyAppliedStats: Array(7).fill(0),
                candidatures: { labels: [], series: [{ name: 'Postulations', data: [] }] },
                acceptees: { labels: [], series: [{ name: 'Acceptées', data: [] }] },
                refusedStats: { labels: [], series: [{ name: 'Refusées', data: [] }] },
                totals: { applied: 0, accepted: 0, refused: 0, pending: 0 }
            }))
        );
    }

    getData(year?: number): Observable<any> {
        const queryYear = year || new Date().getFullYear();

        return this._userService.user$.pipe(
            take(1),
            switchMap((user: any) => {
                if (!user || !user?.id) return of(null);
                return this.fetchStudentData(user.id, queryYear);
            }),
            tap((response: any) => {
                this._data.next(response);
            })
        );
    }
    /**
     * Get teacher data
     */
    getTeacherData(profId: number, year: number): Observable<any>
    {
        return this._httpClient.get<any>(`${environment.apiBaseUrl}/analytics/teacher/${profId}/${year}`).pipe(
            tap((response) => {
                this._data.next(response);
            })
        );
    }
    /**
     * Get enterprise data
     */
    getEntrepriseData(entrepriseId: number, year: number, month: number): Observable<any>
    {
        return this._httpClient.get<any>(`${environment.apiBaseUrl}/analytics/entreprise/${entrepriseId}/${year}/${month}`).pipe(
            tap((response) => {
                this._data.next(response);
            })
        );
    }
}





