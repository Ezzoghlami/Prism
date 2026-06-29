import { Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

type Status = 'idle' | 'loading' | 'success' | 'error';

@Component({
  selector: 'app-face-login',
  templateUrl: './face-login.component.html',
})
export class FaceLoginComponent implements OnInit, OnDestroy {

  @ViewChild('videoRef') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasRef') canvasRef!: ElementRef<HTMLCanvasElement>;
@Output() back = new EventEmitter<void>();

@Output() loginSuccess = new EventEmitter<any>();
@Output() loginError = new EventEmitter<string>();
  email = '';
  status: Status = 'idle';
  message = '';
  similarity: number | null = null;
  private stream: MediaStream | null = null;

  get borderColor(): string {
    const map: Record<Status, string> = {
      idle:    '#e2e8f0',
      loading: '#f59e0b',
      success: '#22c55e',
      error:   '#ef4444',
    };
    return map[this.status];
  }

  constructor(private router: Router, private http: HttpClient) {}

  ngOnInit(): void {
    this.startCamera();
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }

  goBack(): void {
  this.stopCamera();
  this.back.emit();
}

  startCamera(): void {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        this.stream = stream;
        const video = this.videoRef?.nativeElement;
        if (video) {
          video.srcObject = stream;
          video.play();
        }
      })
      .catch(() => {
        this.status = 'error';
        this.message = 'Camera access denied. Please allow camera access and refresh.';
      });
  }

  stopCamera(): void {
    this.stream?.getTracks().forEach(t => t.stop());
  }

  captureAndSend(): void {
    if (!this.email.trim()) {
      this.status = 'error';
      this.message = 'Please enter your email address.';
      this.similarity = null;
      return;
    }

    const video = this.videoRef.nativeElement;
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d')!;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);

    this.status = 'loading';
    this.message = 'Analysing your face…';
    this.similarity = null;

    this.http.post<any>('https://tableful-musky-severity.ngrok-free.dev/api/auth/face-login', {
      email: this.email,
      image: imageBase64,
    }).subscribe({
    next: (res) => {
  this.status = 'success';
  this.message = `Welcome back, ${res.prenom ?? ''} !`;
  this.stopCamera();
  setTimeout(() => this.loginSuccess.emit(res), 1800);
},
     error: (err) => {
  console.log('ERROR status:', err.status);
  console.log('ERROR body:', err.error);    
  this.status = 'error';
  this.similarity = err?.error?.similarity ?? null;

  const msg = err?.error?.error ?? '';
  const status = err?.status;

  if (status === 429 || err?.error?.blocked) {
    this.message = err.error.error; // "Too many attempts. Please try again in X min."

  } else if (status === 401 && msg === 'User not found') {
    this.message = 'No account found with this email address.';

  } else if (status === 400 && msg === 'No facial embedding found. Please register your face first.') {
    this.message = 'No Face ID registered on this account. Please sign in with your password and set it up from your profile.';

  } else if (status === 403 && msg === 'Account is pending approval') {
    this.message = 'Your account is pending validation. An administrator will review your documents within 24–48 hours.';

  } else if (status === 403 && msg === 'Account is blocked') {
    this.message = 'Your account has been blocked. Please contact administration.';

  } else if (status === 401 && msg === 'Face not recognized.') {
    const remaining = err?.error?.remainingAttempts ?? null;
    this.message = remaining !== null
      ? `Face not recognised. ${remaining} attempt${remaining > 1 ? 's' : ''} remaining before lockout.`
      : 'Face not recognised. Please reposition and try again.';

  } else {
    this.message = 'An unexpected error occurred. Please try again.';
  }
}
    });
  }
}