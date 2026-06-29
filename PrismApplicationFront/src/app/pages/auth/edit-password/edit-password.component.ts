import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-edit-password',
  templateUrl: './edit-password.component.html',
  styleUrls: ['./edit-password.component.css']
})
export class EditPasswordComponent implements OnInit {
  editPasswordForm!: FormGroup;
  isSubmitting = false;
  successMsg = '';
  errorMsg = '';
  email = '';
  otp = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.email = this.route.snapshot.queryParamMap.get('email') || '';
    this.otp = this.route.snapshot.queryParamMap.get('otp') || '';
    console.log('EditPassword Init:', { email: this.email, otp: this.otp });

    this.editPasswordForm = this.fb.group(
      {
        newPassword: ['', [
          Validators.required, 
          Validators.minLength(8),
          Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$')
        ]],
        confirmPassword: ['', Validators.required]
      },
      { validators: this.passwordMatchValidator }  // ← arrow fn fixes "this" context
    );
  }

  // ✅ Arrow function — avoids "this" binding issues when passed as validator
  passwordMatchValidator = (group: AbstractControl): ValidationErrors | null => {
    const pw = group.get('newPassword')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return pw === confirm ? null : { mismatch: true };
  };

  onSubmit(): void {
    console.log('Form valid:', this.editPasswordForm.valid);
    console.log('Form errors:', this.editPasswordForm.errors);
    console.log('Form values:', this.editPasswordForm.value);
    console.log('Email:', this.email, '| OTP:', this.otp);

    // ✅ Add this to see EXACTLY which control is invalid and why
    Object.keys(this.editPasswordForm.controls).forEach(key => {
      const control = this.editPasswordForm.get(key);
      console.log(`Control "${key}":`, {
        valid: control?.valid,
        errors: control?.errors,
        value: control?.value
      });
    });

    if (this.editPasswordForm.invalid) {

      Object.keys(this.editPasswordForm.controls).forEach(key => {
        this.editPasswordForm.get(key)?.markAsTouched();
      });

      // Show mismatch error to user
      if (this.editPasswordForm.errors?.['mismatch']) {
        this.errorMsg = 'Les mots de passe ne correspondent pas.';
      } else if (this.f['newPassword'].errors?.['pattern']) {
        this.errorMsg = 'Le mot de passe doit contenir une majuscule, une minuscule et un chiffre.';
      }
      return;
    }

    this.isSubmitting = true;
    this.errorMsg = '';
    this.successMsg = '';

    const password = this.editPasswordForm.value.newPassword;

    this.authService.resetPassword(this.email, this.otp, password).subscribe({
      next: (res) => {
        console.log('Reset Password Success:', res);
        this.isSubmitting = false;
        this.successMsg = 'Mot de passe réinitialisé avec succès !';
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (err) => {
        console.error('Reset Password Error:', err);
        this.isSubmitting = false;
        this.errorMsg =
          err?.error?.error ||
          err?.error?.message ||
          'Erreur lors de la réinitialisation.';
      }
    });
  }

  get f() { return this.editPasswordForm.controls; }
}