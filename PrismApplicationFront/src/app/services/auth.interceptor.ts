import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) { }

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();
    const url = request.url.toLowerCase();
    const isNgrok = url.includes('ngrok');

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (isNgrok) {
      headers['ngrok-skip-browser-warning'] = 'true';
    }
    if (Object.keys(headers).length) {
      request = request.clone({ setHeaders: headers });
    }

    return next.handle(request);
  }
}
