import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Entreprise {
  idEntreprise?: number;
  nomE?: string;
  adresseE?: string;
  emailE?: string;
  telephoneE?: string;
  secteurActiviteE?: string;
  descriptionE?: string;
  mdp?: string;
  statut?: string;
  logoPath?: string;
  legalDocPath?: string;
  dateInscription?: string;
}

@Injectable({ providedIn: 'root' })
export class EntrepriseService {

  private apiUrl = `${environment.apiBaseUrl}/entreprise`;

  constructor(private http: HttpClient) { }

  getAll(): Observable<Entreprise[]> {
    return this.http.get<Entreprise[]>(`${this.apiUrl}/retrieveAllEntreprises`);
  }

  getById(id: number): Observable<Entreprise> {
    return this.http.get<Entreprise>(`${this.apiUrl}/retrieveEntreprise/${id}`);
  }

  getPending(): Observable<Entreprise[]> {
    return this.http.get<Entreprise[]>(`${this.apiUrl}/pending`);
  }

  create(formData: FormData): Observable<Entreprise> {
    return this.http.post<Entreprise>(`${this.apiUrl}/addEntreprise`, formData);
  }

  updateJson(id: number, payload: Partial<Entreprise>): Observable<Entreprise> {
    return this.http.put<Entreprise>(`${this.apiUrl}/updateEntreprise/${id}`, payload);
  }

  uploadFiles(id: number, formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/files`, formData);
  }

  approve(id: number): Observable<Entreprise> {
    return this.http.put<Entreprise>(`${this.apiUrl}/${id}/approve`, {});
  }

  reject(id: number): Observable<Entreprise> {
    return this.http.put<Entreprise>(`${this.apiUrl}/${id}/reject`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/deleteEntreprise/${id}`);
  }
}