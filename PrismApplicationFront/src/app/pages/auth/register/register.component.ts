import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { UserService } from '../../../services/user.service';
import { HttpClient } from '@angular/common/http';
import { ReferenceDataService } from '../../../services/reference-data.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  isSubmitting = false;
  successMsg = '';
  errorMsg = '';
  todayDate = new Date().toISOString().split('T')[0];
  pendingFormData: FormData | null = null;

  // ── Face capture state ──
  showFaceCapture = false;
  faceEncoding = false;
  faceEncoded = false;
  faceError = '';
  registeredEmail = '';
  registeredToken = '';

  // ── Pending popup (shown after Skip) ──
  showPendingPopup = false;

  @ViewChild('videoRef') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasRef') canvasRef!: ElementRef<HTMLCanvasElement>;
  private stream: MediaStream | null = null;

  photoFile: File | null = null;
  cvFile: File | null = null;
  diplomaFile: File | null = null;
  profilePhotoPreview: string | null = null;

  genders = ['MALE', 'FEMALE'];
  // Remplacer votre tableau roles existant
roles = [
  { value: 'ETUDIANT',   label: 'Student',    desc: 'Access courses & exams' },
  { value: 'ENSEIGNANT', label: 'Teacher',     desc: 'Manage classes & grades' },
];

  establishments: any[] = [];
  departments: any[] = [];
  grades: any[] = [];

  showPw1: any;
  showPw2: any;

  // ── Multi-step ──
  currentStep = 1;
  totalSteps = 3;
  steps = ['Personal', 'Account', 'Academic'];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private userService: UserService,
      private refService: ReferenceDataService,  

    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      prenom: ['', [Validators.required, Validators.minLength(2)]],
      nom: ['', [Validators.required, Validators.minLength(2)]],
      cin: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      email: ['', [Validators.required, Validators.email]],
      genre: ['', Validators.required],
      role: ['ETUDIANT', Validators.required],
      phoneNumber: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      dateNaissance: ['', [Validators.required, this.dateNaissanceValidator.bind(this)]],
      address: ['', Validators.required],
      password: ['', [
        Validators.required, 
        Validators.minLength(8),
        Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$')
      ]],
      confirmPassword: ['', Validators.required],
      establishmentId: ['', Validators.required],
      departmentId: [''],
      gradeId: [''],
    }, { validators: this.passwordMatchValidator });

    this.loadReferenceData();
  }
loadReferenceData() {
  this.refService.getEstablishments()
    .subscribe(data => this.establishments = data);
}

onEstablishmentChange(event: any): void {
  const id = event?.target?.value;
  this.departments = [];
  this.grades = [];
  this.registerForm.get('departmentId')?.setValue('');
  this.registerForm.get('gradeId')?.setValue('');
  if (id) {
    this.refService.getDepartmentsByEstablishment(id)
      .subscribe(data => this.departments = data);
  }
}

onDepartmentChange(event: any): void {
  const id = event?.target?.value;
  this.grades = [];
  this.registerForm.get('gradeId')?.setValue('');
  if (id) {
    this.refService.getGradesByDepartment(id)
      .subscribe(data => this.grades = data);
  }
}
  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value
      ? null : { mismatch: true };
  }

  onFileChange(event: any, type: string): void {
    const file = event.target.files[0];
    if (!file) return;

    if (type === 'cv' || type === 'diploma') {
      if (file.type !== 'application/pdf') {
        alert('Please upload a PDF file.');
        return;
      }
      if (type === 'cv') this.cvFile = file;
      if (type === 'diploma') this.diplomaFile = file;
    } else if (type === 'photo') {
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file.');
        return;
      }
      this.photoFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.profilePhotoPreview = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeFile(type: string): void {
    if (type === 'cv') this.cvFile = null;
    if (type === 'diploma') this.diplomaFile = null;
    if (type === 'photo') {
      this.photoFile = null;
      this.profilePhotoPreview = null;
    }
  }

  formSubmitAttempted = false;
onSubmit(): void {
  this.errorMsg = '';

  if (this.registerForm.valid) {
    const val = this.registerForm.value;

    const userPayload = {
      nom: val.nom.trim(),
      prenom: val.prenom.trim(),
      email: val.email.trim(),
      password: val.password,
      role: val.role,
      cin: val.cin.trim(),
      genre: val.genre,
      phoneNumber: val.phoneNumber.trim(),
      address: val.address.trim(),
      dateNaissance: val.dateNaissance,
      establishmentId: val.establishmentId ? Number(val.establishmentId) : null,
      departmentId: val.departmentId ? Number(val.departmentId) : null,
      gradeId: val.gradeId ? Number(val.gradeId) : null,
    };

    const formData = new FormData();
    formData.append('user', new Blob([JSON.stringify(userPayload)], { type: 'application/json' }));

    if (this.photoFile) formData.append('photo', this.photoFile);

    if (val.role === 'ENSEIGNANT' && !this.cvFile) {
      this.errorMsg = 'CV is required for teachers.';
      return;
    }
    if (this.cvFile) formData.append('cv', this.cvFile);

    if (!this.diplomaFile) {
      this.errorMsg = val.role === 'ETUDIANT' ? 'Last diploma is required.' : 'Diploma is required.';
      return;
    }
    formData.append('diploma', this.diplomaFile);

    // Stocker sans envoyer, juste afficher la caméra
    this.pendingFormData = formData;
    this.showFaceCapture = true;
    setTimeout(() => this.startCamera(), 300);

  } else {
    Object.keys(this.registerForm.controls).forEach(key => {
      this.registerForm.get(key)?.markAsTouched();
    });
  }
}

  get f() {
    return this.registerForm.controls;
  }

  private parseError(err: any): string {
    const rawMsg = err?.error?.message || err?.error?.error || '';
    const msg = rawMsg.toLowerCase();
    const status: number = err?.status;

    if (msg.includes('email déjà utilisé'))
      return '📧 This email address is already registered and is currently pending administrator approval.';
    if (msg.includes('cin déjà utilisé'))
      return '🆔 This CIN is already registered. Please check your CIN or contact administration.';
    if (msg.includes('cv obligatoire'))
      return '📄 Please upload your CV (PDF required) before submitting.';
    if (msg.includes('diplôme obligatoire') || msg.includes('diplome obligatoire'))
      return '📄 Please upload your diploma (PDF required) before submitting.';
    if (status === 413 || msg.includes('size') || msg.includes('too large') || msg.includes('exceeded'))
      return '📦 One or more files are too large. Please upload files smaller than 5MB.';
    if (status === 400)
      return rawMsg || '⚠️ Some information is invalid. Please review your form.';
    if (status === 500)
      return rawMsg || '⚙️ A server error occurred. Please try again.';
    if (status === 0 && !rawMsg)
      return '🌐 Cannot connect to the server. Please check your internet connection.';

    return '❌ An unexpected error occurred.';
  }

  dateNaissanceValidator(control: any) {
    if (!control.value) return null;
    const today = new Date();
    const birthDate = new Date(control.value);
    if (birthDate > today) return { futureDate: true };
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    if (age < 6) return { tooYoung: true };
    if (age > 100) return { tooOld: true };
    return null;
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
        this.faceError = 'Cannot access camera. You can skip this step.';
      });
  }

  stopCamera(): void {
    this.stream?.getTracks().forEach(t => t.stop());
  }

 captureFace(): void {
  const video = this.videoRef.nativeElement;
  const canvas = this.canvasRef.nativeElement;
  const ctx = canvas.getContext('2d')!;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0);
  const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);

  this.faceEncoding = true;
  this.faceError = '';

  // Enregistrer le user ET encoder le visage
  this.registerUser(this.pendingFormData!, imageBase64);
}

 skipFace(): void {
  this.stopCamera();
  // Enregistrer le user sans visage
  this.registerUser(this.pendingFormData!);
}

  // ── Popup CTA ──
  onGoToLogin(): void {
    this.showPendingPopup = false;
    this.router.navigate(['/login', { registered: 'pending' }]);
  }

  nextStep(): void {
    if (this.currentStep === 1) {
      const fields = ['prenom', 'nom', 'cin', 'genre', 'dateNaissance', 'phoneNumber', 'address'];
      fields.forEach(f => this.registerForm.get(f)?.markAsTouched());
      if (fields.some(f => this.registerForm.get(f)?.invalid)) return;
    }
    if (this.currentStep === 2) {
      const fields = ['email', 'role', 'password', 'confirmPassword'];
      fields.forEach(f => this.registerForm.get(f)?.markAsTouched());
      if (fields.some(f => this.registerForm.get(f)?.invalid) || this.registerForm.errors?.['mismatch']) return;
    }
    if (this.currentStep < this.totalSteps) this.currentStep++;
  }

  prevStep(): void {
    if (this.currentStep > 1) this.currentStep--;
  }
  private registerUser(formData: FormData, faceImage?: string): void {
  this.isSubmitting = true;

  this.authService.register(formData).subscribe({
    next: (res: any) => {
      this.isSubmitting = false;
      this.registeredEmail = this.registerForm.value.email;
      this.registeredToken = res.token;

      // Si on a une image face, on l'encode après l'enregistrement
      if (faceImage) {
        this.sendFaceEncoding(faceImage, res.token);
      } else {
        // Skip : afficher le popup pending directement
        this.showPendingPopup = true;
      }
    },
    error: (err) => {
      this.isSubmitting = false;
      this.errorMsg = this.parseError(err);
      this.showFaceCapture = false; // retour au formulaire en cas d'erreur
      if (err?.error?.message?.includes('Email déjà utilisé')) {
        this.registerForm.get('email')?.setErrors({ alreadyUsed: true });
        this.registerForm.get('email')?.markAsTouched();
        this.currentStep = 2;
      }
    }
  });
}

private sendFaceEncoding(imageBase64: string, token: string): void {
  this.http.post(
    'https://tableful-musky-severity.ngrok-free.dev/api/auth/face-encode',
    { image: imageBase64 },
    { headers: { Authorization: `Bearer ${token}` } }
  ).subscribe({
    next: () => {
      this.faceEncoding = false;
      this.faceEncoded = true;
      this.stopCamera();
      setTimeout(() => {
        this.router.navigate(['/login', { registered: 'pending' }]);
      }, 2000);
    },
    error: () => {
      this.faceEncoding = false;
      this.faceError = 'Face encoding failed. You can skip and do it later.';
    }
  });
}

}