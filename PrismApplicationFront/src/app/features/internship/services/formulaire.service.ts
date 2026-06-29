import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FormulaireService {

  private readonly base = environment.apiBaseUrl;

  constructor(private http: HttpClient) { }

  /**
   * Envoie le fichier au serveur ; la réponse contient l’URL réelle (HTTP) du document stocké.
   */
  uploadDocument(file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>(`${this.base}/candidature/upload-document`, formData);
  }

  ajouterCandidature(candidature: any, idStageS: number): Observable<any> {
    return this.http.post(`${this.base}/candidature/addCandidature/${idStageS}`, candidature);
  }

  getEstablishments(): Observable<string[]> {
    return this.http.get<string[]>(`${this.base}/api/establishments`);
  }

getGrades(departmentId: number): Observable<any[]> {
  return this.http.get<any[]>(`${this.base}/api/classes/by-department/${departmentId}`);
}

  getDepartments(establishmentId : number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/api/departments/by-establishment/${establishmentId}`);
  }

  getEtudiant(id: number): Observable<any> {
    return this.http.get<any>(`${this.base}/api/users/etudiant/${id}`);
  }
}






