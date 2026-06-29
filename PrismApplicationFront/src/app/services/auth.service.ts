import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { rewriteLocalAssetUrl } from '../utils/media-url';

export type AppRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'COMPANY';

export interface UserSession {
  id?: number;
  matricule?: string;
  email?: string;
  role?: string;
  photo?: string | null;
  statut?: string;
  status?: string;
  nom?: string;
  prenom?: string;
  grade?: string;
  department?: string;
  service?: string;
  startDate?: string;
  establishmentId?: number;
  establishment?: { id?: number | string } | null;
  company?: { id?: number; name?: string } | null;
  companyId?: number;
}

export interface LoginResponse {
  token: string;
  id?: number;
  matricule?: string;
  email?: string;
  role?: string;
  photo?: string | null;
  statut?: string;
  status?: string;
  nom?: string;
  prenom?: string;
  grade?: string;
  department?: string;
  service?: string;
  startDate?: string;
  establishmentId?: number;
  establishment?: { id?: number | string } | null;
  company?: { id?: number; name?: string } | null;
  companyId?: number;
}

const SESSION_KEY = 'user_session';
const TOKEN_KEY   = 'jwt_token';

interface JwtPayload {
  sub?: string;
  email?: string;
  role?: string;
  photo?: string;
  statut?: string;
  status?: string;
  nom?: string;
  prenom?: string;
  userId?: number;
  id?: number;
  establishmentId?: number;
  establishment_id?: number;
  establishment?: { id?: number | string } | number | string;
}

export interface OAuthUserInfo {
  email: string;
  firstName: string;
  lastName: string;
  photoUrl: string;
  provider: 'google' | 'github';
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  private apiUrl = environment.apiUrl;
  establishments: any[] | undefined;
  private currentUser: UserSession | null = null;
  
  private currentUserSubject = new BehaviorSubject<UserSession | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    const session = this.getUserSession();
    if (session) {
      this.currentUserSubject.next(session);
      this.currentUser = session;
    }
  }

  // ─── OAuth ────────────────────────────────────────────────────────────────

  saveTokenFromOAuth(token: string): void {
    if (!token) return;
    this.saveToken(token);
    const fromJwt = this.decodeJwtPayload(token);
    const session: UserSession = {
      email:  fromJwt?.email ?? fromJwt?.sub,
      role:   fromJwt?.role,
      photo:  fromJwt?.photo ?? null,
      statut: fromJwt?.statut ?? fromJwt?.status,
      status: fromJwt?.status ?? fromJwt?.statut,
      nom:    fromJwt?.nom,
      prenom: fromJwt?.prenom,
    };
    this.saveUserSession(session);
  }

  fetchOAuthUserInfo(): Observable<OAuthUserInfo> {
    return this.http.get<OAuthUserInfo>(`${this.apiUrl}/auth/oauth2/user-info`, {
      withCredentials: true,
    });
  }

  loginWithGoogle() {
    window.location.href = `${this.apiUrl.replace('/api', '')}/oauth2/authorization/google`;
  }

  loginWithGithub() {
    window.location.href = `${this.apiUrl.replace('/api', '')}/oauth2/authorization/github`;
  }

  // ─── Auth API ─────────────────────────────────────────────────────────────

  login(credentials: { email: string; password: string }): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, credentials);
  }

  loginEntreprise(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/auth/login-entreprise`, credentials);
  }
  register(formData: FormData): Observable<any> {
    console.log('===== FORM DATA SENT TO BACKEND =====');
    formData.forEach((value, key) => {
      if (value instanceof File) {
        console.log(key, 'FILE =>', value.name, value.type, value.size);
      } else {
        console.log(key, '=>', value);
      }
    });
    return this.http.post<any>(`${this.apiUrl}/auth/register`, formData);
  }

  registerEntreprise(formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/register-entreprise`, formData);
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/forgot-password`, { email });
  }

  verifyOtp(email: string, otp: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/verify-otp`, { email, otp });
  }

  resetPassword(email: string, otp: string, password: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/reset-password`, {
      email,
      otp,
      password:    password,
      newPassword: password,
    });
  }

  changePassword(oldPassword: string, newPassword: string): Observable<{ message: string }> {
    const headers = new HttpHeaders({
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${this.getToken()}`,
    });
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/auth/change-password`,
      { oldPassword, newPassword },
      { headers }
    );
  }

  completeProfile(formData: FormData): Observable<any> {
    return this.http.post(`${this.apiUrl}/users/complete-profile`, formData);
  }

  loginSilent(email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, { email, password });
  }

  getCurrentUser() {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.getToken()}`
    });
    return this.http.get<UserSession>(`${this.apiUrl}/users/me`, { headers });
  }

  // ─── Session ──────────────────────────────────────────────────────────────

  saveSessionFromLogin(res: LoginResponse): void {
    const token = res?.token || '';
    if (!token) return;
    this.saveToken(token);
    const fromJwt = this.decodeJwtPayload(token);
    const session: UserSession = {
      id:            res.id,
      matricule:     res.matricule && res.matricule !== '' ? res.matricule : undefined,
      email:         res.email         ?? fromJwt?.email ?? fromJwt?.sub,
      role:          res.role          ?? fromJwt?.role,
      photo:         res.photo         ?? fromJwt?.photo ?? null,
      statut:        res.statut        ?? res.status  ?? fromJwt?.statut ?? fromJwt?.status,
      status:        res.status        ?? res.statut  ?? fromJwt?.status ?? fromJwt?.statut,
      nom:           res.nom           ?? fromJwt?.nom,
      prenom:        res.prenom        ?? fromJwt?.prenom,
      establishment: res.establishment ?? null,
      grade:         res.grade,
      department:    res.department,
      service:       res.service,
      startDate:     res.startDate,
      company:       res.company       ?? null,
      companyId:     res.companyId     ?? undefined,
    };
    this.saveUserSession(session);
  }
  

  setUser(user: UserSession): void {
    this.currentUser = user;
    this.saveUserSession(user);
    this.currentUserSubject.next(user);
  }

  getUser(): UserSession | null {
    return this.currentUser ?? this.getUserSession();
  }

  // ─── Storage ──────────────────────────────────────────────────────────────

  private hasStorage(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  saveToken(token: string): void {
    if (this.hasStorage()) localStorage.setItem(TOKEN_KEY, token);
  }

  getToken(): string | null {
    return this.hasStorage() ? localStorage.getItem(TOKEN_KEY) : null;
  }

  saveUserSession(session: UserSession): void {
    if (this.hasStorage()) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    this.currentUserSubject.next(session);
  }

  getUserSession(): UserSession | null {
    if (!this.hasStorage()) return null;
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserSession;
    } catch {
      return null;
    }
  }

  // ─── JWT ──────────────────────────────────────────────────────────────────

  private decodeJwtPayload(token: string): JwtPayload | null {
    try {
      const part = token.split('.')[1];
      if (!part) return null;
      const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(json) as JwtPayload;
    } catch {
      return null;
    }
  }

  // ─── Role & Status ────────────────────────────────────────────────────────

  getNormalizedRole(): AppRole | null {
    const session  = this.getUserSession();
    const token    = this.getToken();
    const fromJwt  = token ? this.decodeJwtPayload(token) : null;
    const raw      = session?.role ?? fromJwt?.role ?? '';
    return normalizeRole(raw);
  }

  getAccountStatus(): string | null {
    const session = this.getUserSession();
    const token   = this.getToken();
    const fromJwt = token ? this.decodeJwtPayload(token) : null;
    const s = session?.statut ?? session?.status ?? fromJwt?.statut ?? fromJwt?.status;
    return s ? String(s).toUpperCase() : null;
  }
  

  getProfilePhotoUrl(): string | null {
    const session = this.getUserSession();
    const token   = this.getToken();
    const fromJwt = token ? this.decodeJwtPayload(token) : null;
    const p = session?.photo ?? fromJwt?.photo;
    return rewriteLocalAssetUrl(p && String(p).trim() ? String(p) : null);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  // ─── Establishment ────────────────────────────────────────────────────────

  getCurrentUserNumericId(): number | null {
    const token = this.getToken();
    if (!token) return null;
    const payload = this.decodeJwtPayload(token);
    if (!payload) return null;
    if (payload.userId != null && Number.isFinite(Number(payload.userId))) return Number(payload.userId);
    if (payload.id     != null && Number.isFinite(Number(payload.id)))     return Number(payload.id);
    const sub = payload.sub;
    if (sub && /^\d+$/.test(String(sub))) return Number(sub);
    return null;
  }

  getCurrentUserEstablishmentId(): number | null {
    const session = this.getUserSession();
    const token   = this.getToken();
    const payload = token ? this.decodeJwtPayload(token) : null;
    return this.extractEstablishmentId(session ?? undefined, payload);
  }

  fetchAndCacheEstablishmentId(): Observable<number | null> {
    const userId = this.getCurrentUserNumericId();
    if (!userId) return of(null);
    return this.http.get<any>(`${this.apiUrl}/users/${userId}`).pipe(
      tap((user: any) => {
        const estId = user?.establishment?.id ?? user?.establishmentId ?? user?.establishment_id ?? null;
        if (estId != null && Number.isFinite(Number(estId))) {
          const session = this.getUserSession() ?? {};
          session.establishmentId = Number(estId);
          this.saveUserSession(session);
        }
      }),
      map((user: any) => {
        const estId = user?.establishment?.id ?? user?.establishmentId ?? user?.establishment_id ?? null;
        return estId != null && Number.isFinite(Number(estId)) ? Number(estId) : null;
      }),
      catchError(() => of(null))
    );
  }

  private extractEstablishmentId(
    source?: { establishmentId?: number; establishment?: { id?: number | string } | number | string | null },
    payload?: JwtPayload | null
  ): number | null {
    const candidates: unknown[] = [
      source?.establishmentId,
      typeof source?.establishment === 'object' ? source?.establishment?.id : source?.establishment,
      payload?.establishmentId,
      payload?.establishment_id,
      typeof payload?.establishment === 'object' ? payload?.establishment?.id : payload?.establishment,
    ];
    for (const value of candidates) {
      if (value != null && Number.isFinite(Number(value))) return Number(value);
    }
    return null;
  }

  // ─── Logout ───────────────────────────────────────────────────────────────

  logout(): void {
    if (this.hasStorage()) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
    }
    this.currentUserSubject.next(null);
    this.currentUser = null;
  }
}

// ─── Helpers (exported) ─────────────────────────────────────────────────────

export function normalizeRole(raw: string | undefined | null): AppRole | null {
  const u = (raw || '').toUpperCase();
  if (u === 'ADMIN')                    return 'ADMIN';
  if (u === 'TEACHER' || u === 'ENSEIGNANT') return 'TEACHER';
  if (u === 'STUDENT' || u === 'ETUDIANT')   return 'STUDENT';
  if (u === 'COMPANY')                  return 'COMPANY';
  return null;
}

export function dashboardPathForRole(role: AppRole | null): string {
  switch (role) {
    case 'ADMIN':   return '/admin/home';
    case 'TEACHER': return '/prof/home';
    case 'STUDENT': return '/student/home';
    case 'COMPANY': return '/company/home';
    default:        return '/login';
  }
  
}