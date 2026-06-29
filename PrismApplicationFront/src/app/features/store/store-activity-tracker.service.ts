import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PrismApiService } from '../../services/prism-api.service';
import { AuthService } from '../../services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class StoreActivityTrackerService {
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly isBrowser: boolean;

  constructor(
    private prismApi: PrismApiService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  start(intervalMs = 10000): void {
    if (!this.isBrowser || this.timer) {
      return;
    }
    const token = this.authService.getToken();
    if (!token) {
      return;
    }
    const sessionId = this.getOrCreateSessionId();
    this.sendNow(sessionId);
    this.timer = setInterval(() => this.sendNow(sessionId), intervalMs);
  }

  stop(): void {
    if (!this.timer) {
      return;
    }
    clearInterval(this.timer);
    this.timer = null;
  }

  private sendNow(sessionId: string): void {
    const path = window.location.pathname || '/store';
    this.prismApi.sendStoreHeartbeat({ sessionId, path }).subscribe({
      error: () => {},
    });
  }

  private getOrCreateSessionId(): string {
    const key = 'store_activity_session_id';
    const existing = window.sessionStorage.getItem(key);
    if (existing) {
      return existing;
    }
    const generated = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    window.sessionStorage.setItem(key, generated);
    return generated;
  }
}
