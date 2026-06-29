import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-register-entreprise',
  templateUrl: './register-entreprise.component.html',
  styleUrls: ['./register-entreprise.component.css']
})
export class RegisterEntrepriseComponent implements OnInit {
  registerForm!: FormGroup;
  isSubmitting = false;
  errorMsg = '';
  showPendingPopup = false;

  logoFile: File | null = null;
  logoPreview: string | null = null;
  legalDocFile: File | null = null;

  showPw1 = false;
  showPw2 = false;

  currentStep = 1;
  totalSteps = 3;
  steps = ['Company', 'Account', 'Documents'];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      // Step 1 — company info
      nomE: ['', [Validators.required, Validators.minLength(2)]],
      secteurActiviteE: ['', Validators.required],
      adresseE: ['', Validators.required],
      descriptionE: ['', [Validators.required, Validators.minLength(10)]],

      // Step 2 — account
      emailE: ['', [Validators.required, Validators.email]],
      telephoneE: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      mdp: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$')
      ]],
      confirmPassword: ['', Validators.required],
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('mdp')?.value === g.get('confirmPassword')?.value
      ? null : { mismatch: true };
  }

  get f() { return this.registerForm.controls; }

  onFileChange(event: any, type: 'logo' | 'legal'): void {
    const file = event.target.files[0];
    if (!file) return;
    if (type === 'logo') {
      if (!file.type.startsWith('image/')) { alert('Please upload an image file.'); return; }
      this.logoFile = file;
      const reader = new FileReader();
      reader.onload = () => { this.logoPreview = reader.result as string; };
      reader.readAsDataURL(file);
    }
    if (type === 'legal') {
      if (file.type !== 'application/pdf') { alert('Please upload a PDF file.'); return; }
      this.legalDocFile = file;
    }
  }

  removeFile(type: 'logo' | 'legal'): void {
    if (type === 'logo') { this.logoFile = null; this.logoPreview = null; }
    if (type === 'legal') { this.legalDocFile = null; }
  }

  nextStep(): void {
    if (this.currentStep === 1) {
      const fields = ['nomE', 'secteurActiviteE', 'adresseE', 'descriptionE'];
      fields.forEach(f => this.registerForm.get(f)?.markAsTouched());
      if (fields.some(f => this.registerForm.get(f)?.invalid)) return;
    }
    if (this.currentStep === 2) {
      const fields = ['emailE', 'telephoneE', 'mdp', 'confirmPassword'];
      fields.forEach(f => this.registerForm.get(f)?.markAsTouched());
      if (fields.some(f => this.registerForm.get(f)?.invalid) || this.registerForm.errors?.['mismatch']) return;
    }
    if (this.currentStep < this.totalSteps) this.currentStep++;
  }

  prevStep(): void {
    if (this.currentStep > 1) this.currentStep--;
  }

  onSubmit(): void {
    this.errorMsg = '';
    if (!this.legalDocFile) {
      this.errorMsg = 'Please upload your legal registration document (PDF).';
      return;
    }
    if (this.registerForm.valid) {
      const val = this.registerForm.value;
      const payload = {
        nomE: val.nomE.trim(),
        adresseE: val.adresseE.trim(),
        emailE: val.emailE.trim(),
        telephoneE: val.telephoneE.trim(),
        secteurActiviteE: val.secteurActiviteE.trim(),
        descriptionE: val.descriptionE.trim(),
        mdp: val.mdp,
      };
      const formData = new FormData();
      formData.append('entreprise', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
      if (this.logoFile) formData.append('logo', this.logoFile);
      formData.append('legalDoc', this.legalDocFile);

      this.isSubmitting = true;
      this.authService.registerEntreprise(formData).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.showPendingPopup = true;
        },
        error: (err) => {
          this.isSubmitting = false;
          this.errorMsg = this.parseError(err);
        }
      });
    } else {
      Object.keys(this.registerForm.controls).forEach(k => this.registerForm.get(k)?.markAsTouched());
    }
  }

  onGoToLogin(): void {
    this.showPendingPopup = false;
    this.router.navigate(['/login']);
  }

  private parseError(err: any): string {
    const rawMsg = err?.error?.message || err?.error?.error || '';
    const msg = rawMsg.toLowerCase();
    const status: number = err?.status;
    if (msg.includes('email')) return '📧 This email is already registered.';
    if (status === 413) return '📦 Files are too large. Please upload files smaller than 5MB.';
    if (status === 400) return rawMsg || '⚠️ Some information is invalid. Please review your form.';
    if (status === 500) return '⚙️ A server error occurred. Please try again.';
    if (status === 0) return '🌐 Cannot connect to the server. Please check your internet connection.';
    return '❌ An unexpected error occurred.';
  }
}