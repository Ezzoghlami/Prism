import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface ProfDemandeDTO {
    idCanS: number;
    nomEtPrenom: string;
    email: string;
    telephone: string;
    titreProjet: string;
    description: string;
    statusProf: string;
    cvs: string;
}

@Injectable({ providedIn: 'root' })
export class EnseignantService {
    private apiUrl = `${environment.apiBaseUrl}/api/users/demandes`;

    constructor(private http: HttpClient) {}

    getDemandes(profId: number): Observable<ProfDemandeDTO[]> {
        return this.http.get<ProfDemandeDTO[]>(`${environment.apiBaseUrl}/api/users/demandes/${profId}`);
    }

    getDemandeDetail(id: number): Observable<ProfDemandeDTO> {
        return this.http.get<ProfDemandeDTO>(`${environment.apiBaseUrl}/api/users/demande-detail/${id}`);
    }

    accepterDemande(id: number): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${id}/accepter`, {});
    }

    refuserDemande(id: number): Observable<void> {
        return this.http.put<void>(`${this.apiUrl}/${id}/refuser`, {});
    }
}






