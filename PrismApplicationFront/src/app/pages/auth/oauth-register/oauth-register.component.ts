import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { UserService } from '../../../services/user.service';

export interface OAuthUserInfo {
  email: string;
  firstName: string;
  lastName: string;
  photoUrl: string;
  provider: 'google' | 'github';
}

@Component({
  selector: 'app-oauth-register',
  templateUrl: './oauth-register.component.html',
})
export class OAuthRegisterComponent implements OnInit {

  form!: FormGroup;
  oauthInfo: OAuthUserInfo | null = null;
  isLoading = true;
  isSubmitting = false;
  errorMsg = '';
  pendingToken = '';
  todayDate = new Date().toISOString().split('T')[0];
  showPendingPopup = false;

  // Reference lists
  establishments: any[] = [];
  departments: any[] = [];
  grades: any[] = [];

  genders = ['MALE', 'FEMALE'];
  roles = [
    { value: 'ETUDIANT', label: 'Student' },
    { value: 'ENSEIGNANT', label: 'Teacher' },
  ];

  // Files
  diplomaFile: File | null = null;
  cvFile: File | null = null;
  photoFile: File | null = null;
  profilePhotoPreview: string | null = null;

  // Multi-step
  currentStep = 1;
  totalSteps = 5;
  steps = ['Basic Info', 'Personal Info', 'Academic', 'Documents', 'Face Capture'];

  // Face capture
  showFaceCapture = false;
  faceEncoding = false;
  faceEncoded = false;
  faceError = '';
  private stream: MediaStream | null = null;

  @ViewChild('videoRef') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasRef') canvasRef!: ElementRef<HTMLCanvasElement>;

  private apiUrl = 'https://tableful-musky-severity.ngrok-free.dev/api';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private userService: UserService
  ) {}

  ngOnInit() {
    this.buildForm();
    this.loadReferenceData();

    this.route.queryParams.subscribe((params: any) => {
      const token: string = params['token'];
      const provider: string = params['provider'];
      const photo: string = params['photo'];

      if (!token) {
        this.router.navigate(['/register']);
        return;
      }

      const payload = this.decodeJwt(token);
      if (!payload) {
        this.router.navigate(['/register']);
        return;
      }

      this.pendingToken = token;

      const safePhotoUrl = this.safeDecodePhotoParam(params['photo']);

      this.oauthInfo = {
        email:     payload.sub || payload.email || '',
        firstName: payload.prenom || '',
        lastName:  payload.nom || '',
        photoUrl:  safePhotoUrl,
        provider:  provider as 'google' | 'github',
      };

      this.form.patchValue({
        prenom: this.oauthInfo.firstName,
        nom:    this.oauthInfo.lastName,
        email:  this.oauthInfo.email,
      });

      if (this.oauthInfo.photoUrl) {
        this.profilePhotoPreview = this.oauthInfo.photoUrl;
      }

      this.form.get('email')?.disable();
      this.isLoading = false;
    });
  }

  buildForm() {
    this.form = this.fb.group({
      prenom:          ['', Validators.required],
      nom:             ['', Validators.required],
      email:           ['', [Validators.required, Validators.email]],
      cin:             ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      genre:           ['', Validators.required],
      role:            ['ETUDIANT', Validators.required],
      dateNaissance:   ['', [Validators.required, this.dateNaissanceValidator.bind(this)]],
      address:         ['', Validators.required],
      phoneNumber:     ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      establishmentId: ['', Validators.required],
      departmentId:    [''],
      gradeId:         [''],
      password:        ['', [
        Validators.required, 
        Validators.minLength(8),
        Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$')
      ]],
      confirmPassword: ['', Validators.required],
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(g: AbstractControl) {
    const pw  = g.get('password')?.value;
    const cpw = g.get('confirmPassword')?.value;
    return pw === cpw ? null : { mismatch: true };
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

  loadReferenceData() {
    this.userService.getEstablishments().subscribe(data => this.establishments = data);
    this.userService.getDepartments().subscribe(data => this.departments = data);
    this.userService.getGrades().subscribe(data => this.grades = data);
  }

  onEstablishmentChange() {
    const id = this.form.get('establishmentId')?.value;
    if (id) {
      this.userService.getDepartmentsByEstablishment(id).subscribe(data => this.departments = data);
      this.userService.getGradesByEstablishment(id).subscribe(data => this.grades = data);
    }
  }

  onFileChange(event: any, type: 'diploma' | 'cv' | 'photo') {
    const file = event.target.files?.[0];
    if (!file) return;

    if (type === 'diploma') this.diplomaFile = file;
    if (type === 'cv')      this.cvFile      = file;
    if (type === 'photo') {
      this.photoFile = file;
      const reader = new FileReader();
      reader.onload = () => this.profilePhotoPreview = reader.result as string;
      reader.readAsDataURL(file);
    }
  }

  get f() { return this.form.controls; }
  get role(): string { return this.form.get('role')?.value; }

  nextStep() {
    if (this.currentStep === 1) {
      if (this.f['prenom'].invalid || this.f['nom'].invalid || this.f['email'].invalid) {
        this.f['prenom'].markAsTouched();
        this.f['nom'].markAsTouched();
        this.f['email'].markAsTouched();
        return;
      }
    }
    if (this.currentStep === 2) {
      const keys = ['cin', 'genre', 'dateNaissance', 'phoneNumber', 'address'];
      keys.forEach(k => this.f[k].markAsTouched());
      if (keys.some(k => this.f[k].invalid)) return;
    }
    if (this.currentStep === 3) {
      this.f['establishmentId'].markAsTouched();
      if (this.f['establishmentId'].invalid) return;
    }
    if (this.currentStep === 4) {
      if (this.role === 'ENSEIGNANT' && !this.cvFile) {
        this.errorMsg = 'CV is required for teachers.';
        return;
      }
      if (!this.diplomaFile) {
        this.errorMsg = 'Diploma is required.';
        return;
      }
      this.f['password'].markAsTouched();
      this.f['confirmPassword'].markAsTouched();
      if (this.f['password'].invalid || this.form.errors?.['mismatch']) return;
      this.errorMsg = '';
    }

    if (this.currentStep < this.totalSteps) {
      this.currentStep++;
      if (this.currentStep === 5) {
        this.startCamera();
      }
    }
  }

  prevStep() {
    if (this.currentStep > 1) {
      if (this.currentStep === 5) this.stopCamera();
      this.currentStep--;
    }
  }

  startCamera() {
    this.showFaceCapture = true;
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        this.stream = stream;
        if (this.videoRef?.nativeElement) {
          this.videoRef.nativeElement.srcObject = stream;
          this.videoRef.nativeElement.play();
        }
      })
      .catch(() => {
        this.faceError = 'Cannot access camera. You can skip this step.';
      });
  }

  stopCamera() {
    this.stream?.getTracks().forEach(t => t.stop());
  }

  captureFace() {
    const video = this.videoRef.nativeElement;
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d')!;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    const imageBase64 = canvas.toDataURL('image/jpeg', 0.8);

    this.faceEncoding = true;
    this.faceError = '';
    this.onSubmit(imageBase64);
  }

  skipFace() {
    this.stopCamera();
    this.onSubmit();
  }

  private decodeJwt(token: string): any {
    try {
      const part = token.split('.')[1];
      return JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }

  private safeDecodePhotoParam(photoParam: string | undefined): string {
    if (!photoParam) return '';
    try {
      return decodeURIComponent(photoParam);
    } catch {
      return photoParam;
    }
  }

  onGoToLogin(): void {
    this.showPendingPopup = false;
    this.router.navigate(['/login'], { queryParams: { registered: 'pending' } });
  }

  onSubmit(faceImage?: string) {
    this.isSubmitting = true;
    this.errorMsg     = '';

    const raw = this.form.getRawValue();
    const userDto = {
      prenom:          raw.prenom.trim(),
      nom:             raw.nom.trim(),
      email:           raw.email.trim(),
      photoUrl:        this.oauthInfo?.photoUrl || '',
      cin:             raw.cin.trim(),
      genre:           raw.genre,
      role:            raw.role,
      dateNaissance:   raw.dateNaissance,
      address:         raw.address.trim(),
      phoneNumber:     raw.phoneNumber.trim(),
      establishmentId: raw.establishmentId ? Number(raw.establishmentId) : null,
      departmentId:    raw.departmentId    ? Number(raw.departmentId)    : null,
      gradeId:         raw.gradeId         ? Number(raw.gradeId)         : null,
      password:        raw.password,
    };

    const formData = new FormData();
    formData.append('user', new Blob([JSON.stringify(userDto)], { type: 'application/json' }));
    if (this.diplomaFile) formData.append('diploma', this.diplomaFile);
    if (this.cvFile)      formData.append('cv',      this.cvFile);
    if (this.photoFile)   formData.append('photo',   this.photoFile);

    this.http.post(
      `${this.apiUrl}/auth/complete-profile-oauth`,
      formData,
      { headers: { Authorization: `Bearer ${this.pendingToken}` } }
    ).subscribe({
      next: (res: any) => {
        if (faceImage) {
          // ✅ Use the token from the response, NOT the old pending token
          this.sendFaceEncoding(faceImage, res.token || this.pendingToken);
        } else {
          this.isSubmitting = false;
          this.showPendingPopup = true;
        }
      },
      error: (err: any) => {
        const rawMsg = err?.error?.message || '';
        if (rawMsg.toLowerCase().includes('email déjà utilisé')) {
          this.errorMsg = '📧 This email address is already registered and is currently pending administrator approval.';
        } else {
          this.errorMsg = rawMsg || 'Registration failed. Please try again.';
        }
        this.isSubmitting = false;
        this.currentStep  = 4; // Retour aux documents si erreur
      }
    });
  }

  private sendFaceEncoding(imageBase64: string, token: string) {
    this.http.post(
      `${this.apiUrl}/auth/face-encode`,
      { image: imageBase64 },
      { headers: { Authorization: `Bearer ${token}` } }
    ).subscribe({
      next: () => {
        this.faceEncoding = false;
        this.faceEncoded = true;
        this.stopCamera();
        setTimeout(() => {
          this.router.navigate(['/login'], { queryParams: { registered: 'pending' } });
        }, 2000);
      },
      error: () => {
        this.faceEncoding = false;
        this.faceError = 'Face encoding failed. You can skip and do it later.';
      }
    });
  }
}