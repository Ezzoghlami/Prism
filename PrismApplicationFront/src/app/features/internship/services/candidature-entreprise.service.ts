import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';


export interface CandidatureEntrepriseListItem {
    idCanS: number;
    dateCanS: string;
    titreStage: string | null;
    statusS?: string;
}

export interface CandidatureDetail {
    idCanS: number;
    titreStage: string | null;
    dateCanS: string;
    statusS?: string;
    cvs: string | null;
    lettreMotivS: string | null;
}

@Injectable({
    providedIn: 'root'
})
export class CandidatureEntrepriseService {
    constructor(private http: HttpClient) {}

    getCandidaturesByEntreprise(idEntreprise: number): Observable<CandidatureEntrepriseListItem[]> {
        const url = `${environment.apiBaseUrl}/candidature/byEntreprise/${idEntreprise}`;
        return this.http.get<CandidatureEntrepriseListItem[]>(url);
    }

    getCandidatureDetail(idCanS: number): Observable<CandidatureDetail> {
        const url = `${environment.apiBaseUrl}/candidature/detail/${idCanS}`;
        return this.http.get<CandidatureDetail>(url);
    }

    accepterCandidature(id: number) {
        return this.http.put(`${environment.apiBaseUrl}/candidature/${id}/accepter`, {});
    }

    refuserCandidature(id: number) {
        return this.http.put(`${environment.apiBaseUrl}/candidature/${id}/refuser`, {});
    }
}






