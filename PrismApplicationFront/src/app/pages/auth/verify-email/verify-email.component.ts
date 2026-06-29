import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-verify-email',
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.css']
})
export class VerifyEmailComponent implements OnInit {
  verifyForm!: FormGroup;
  isSubmitting = false;
  successMsg = '';
  errorMsg = '';
  email = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.email = this.route.snapshot.paramMap.get('email') || '';
    this.verifyForm = this.fb.group({
      otp: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(6)]]
    });
  }

  onSubmit(): void {
    if (this.verifyForm.valid) {
      this.isSubmitting = true;
      this.errorMsg = '';
      this.successMsg = '';

      const otp = this.verifyForm.value.otp;
      this.authService.verifyOtp(this.email, otp).subscribe({
        next: (res) => {
          this.isSubmitting = false;
          this.successMsg = res.message || 'OTP Verified !';
          setTimeout(() => this.router.navigate(['/edit-password'], { queryParams: { email: this.email, otp: otp } }), 2000);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMsg = err?.error?.error || 'Invalid OTP.';
        }
      });
    } else {
      this.verifyForm.markAllAsTouched();
    }
  }

  resendCode(): void {
    this.authService.forgotPassword(this.email).subscribe({
      next: (res) => alert('Code renvoyé !'),
      error: (err) => alert('Erreur lors du renvoi.')
    });
  }

  get f() { return this.verifyForm.controls; }
}
