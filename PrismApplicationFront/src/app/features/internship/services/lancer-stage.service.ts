import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Stage } from '../interfaces/stage';

/** Valeurs du formulaire lancer-stage */
export interface LancerStageFormValue {
    titre: string;
    description: string;
    dateDebut: string;
    dateFin: string;
    duree: string;
    lieu: string;
    typeStage: string; // ⚠️ sera directement l'ENUM backend
    niveauEtude: string;
    competencesRequises: string;
}

@Injectable({
    providedIn: 'root'
})
export class LancerStageService {

    constructor(private http: HttpClient) { }

    /**
     * 🔹 Récupérer les types de stage depuis le backend (ENUM)
     * Exemple retour: ["PFE","STAGE_ETE","STAGE_OUVRIER",...]
     */
    getTypesStage(): Observable<string[]> {
        const url = `${environment.apiBaseUrl}/stage/typesStage`;
        return this.http.get<string[]>(url);
    }

    /**
     * 🔹 Récupérer les niveaux d'études depuis le backend
     */
    getGrades(): Observable<string[]> {
        const url = `${environment.apiBaseUrl}/stage/niveauxEtude`;
        return this.http.get<string[]>(url);
    }

    addStage(form: LancerStageFormValue, idEntreprise: number): Observable<Stage> {
        const body = this.toApiPayload(form, idEntreprise);
        const url = `${environment.apiBaseUrl}/stage/addStage`;
        return this.http.post<Stage>(url, body);
    }

    /**
     * 🔹 Récupérer un stage par ID
     */
    getStageById(id: number): Observable<Stage> {
        const url = `${environment.apiBaseUrl}/stage/retrieveStage/${id}`;
        return this.http.get<Stage>(url);
    }

    /**
     * 🔹 Mettre à jour un stage
     */
    updateStage(id: number, form: LancerStageFormValue, idEntreprise: number): Observable<Stage> {
        const body = this.toApiPayload(form, idEntreprise);
        const url = `${environment.apiBaseUrl}/stage/updateStage/${id}`;
        return this.http.put<Stage>(url, body);
    }

    /**
     * 🔹 Transformation Front → Backend
     */
    private toApiPayload(v: LancerStageFormValue, idEntreprise: number): Record<string, unknown> {
        const description = v.description;

        return {
            titreS: v.titre,
            descriptionS: description,
            dateDS: new Date(v.dateDebut),
            dateFS: new Date(v.dateFin),
            dureeS: this.parseDureeMois(v.duree),

            typeStage: v.typeStage,
            niveauEtudeS: v.niveauEtude,

            compRequisS: v.competencesRequises,

            lieuS: v.lieu,

            entreprise: { idEntreprise: idEntreprise }
        };
    }

    /**
     * 🔹 Convertir durée (ex: "6 mois" → 6)
     */
    private parseDureeMois(raw: string): number {
        const m = raw?.match(/\d+/);
        if (!m) return 1;

        const n = parseInt(m[0], 10);
        return Number.isFinite(n) && n > 0 ? n : 1;
    }

    /**
     * 🔹 Plus de mapping front-end : on utilise directement la valeur textuelle
     */
}






