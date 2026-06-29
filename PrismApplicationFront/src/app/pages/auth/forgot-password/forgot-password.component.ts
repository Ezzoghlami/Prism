import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent implements OnInit {
  forgotForm!: FormGroup;
  isSubmitting = false;
  successMsg = '';
  errorMsg = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.forgotForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  onSubmit(): void {
    if (this.forgotForm.valid) {
      this.isSubmitting = true;
      this.errorMsg = '';
      this.successMsg = '';

      this.authService.forgotPassword(this.forgotForm.value.email).subscribe({
        next: (res) => {
          this.isSubmitting = false;
          this.successMsg = res.message || 'If an account exists with this email, you will receive a code.';
          // Navigate to verify code page
          setTimeout(() => this.router.navigate(['/verify-email', { email: this.forgotForm.value.email }]), 2000);
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMsg = err?.error?.error || 'Une erreur est survenue.';
        }
      });
    } else {
      this.forgotForm.markAllAsTouched();
    }
  }

  get f() { return this.forgotForm.controls; }
}
