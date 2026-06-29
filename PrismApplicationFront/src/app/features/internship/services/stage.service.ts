import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Stage } from '../interfaces/stage';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StageService {

  constructor(private http: HttpClient) { }

  getStages(): Observable<Stage[]> {
    return this.http.get<Stage[]>(`${environment.apiBaseUrl}/stage/retrieveAllStages`);
  }

  getStagesByEntreprise(id: number): Observable<Stage[]> {
    return this.http.get<Stage[]>(`${environment.apiBaseUrl}/stage/byEntreprise/${id}`);
  }
  getTypesStage(): Observable<string[]> {
    return this.http.get<string[]>(`${environment.apiBaseUrl}/stage/typesStage`);
  }

  getScrapedStages(): Observable<Stage[]> {
    return this.http.get<Stage[]>(`${environment.apiBaseUrl}/stage/scraped`);
  }

  getCandidaturesEtudiant(idEtudiant: number): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiBaseUrl}/candidature/etudiant/${idEtudiant}`);
  }

  deleteStage(id: number): Observable<any> {
    return this.http.delete(`${environment.apiBaseUrl}/stage/deleteStage/${id}`);
  }
}






