import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../../services/user.service';
import { ReferenceDataService } from '../../../../services/reference-data.service';

@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.component.html',
})
export class UserFormComponent implements OnInit {

  // ================= FORM =================
  form: any = {
    prenom: '', nom: '', cin: '', email: '',
    genre: 'MALE', role: 'STUDENT',
    dateNaissance: '', address: '',
    statut: 'ACTIVE', password: '', confirmPassword: '',
    establishmentId: null,
    departmentId: null,
    gradeId: null,
    dernierDiplome: '',
    photo: '',
    cvPath: '',
    diplome: '',
    poste: '',
    gradeEtablissement: '',
    phoneNumber: '',
    service: '',
    datePrisePoste: '',
    diplomaPath: ''
  };

  // ================= STATE =================
  isEdit = false;
  userId: number | null = null;
  errorMsg = '';
  loading = false;

  // ================= FILES =================
  photoFile: File | null = null;
  photoPreview: string | null = null;
  cvFile: File | null = null;
  diplomaFile: File | null = null;

  // ================= DATA =================
  establishments: any[] = [];
  departments: any[] = [];
  grades: any[] = [];
  pageSize: number = 5;
  currentPage: number = 0;
  users: any[] = [];
  row: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private refService: ReferenceDataService
  ) {}

  nextPage() {
    if ((this.currentPage + 1) * this.pageSize < this.users.length) {
      this.currentPage++;
    }
  }

  prevPage() {
    if (this.currentPage > 0) {
      this.currentPage--;
    }
  }

  get paginatedUsers() {
    const start = this.currentPage * this.pageSize;
    const end = start + this.pageSize;
    return this.users.slice(start, end);
  }

  // ================= INIT =================
  ngOnInit(): void {
    this.loadEstablishments();

    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.isEdit = true;
      this.userId = +id;

      this.userService.getById(this.userId).subscribe({
        next: (u: any) => {
          this.form = {
            prenom:             u.prenom ?? '',
            nom:                u.nom ?? '',
            cin:                u.cin ?? '',
            email:              u.email ?? '',
            genre:              u.genre ?? 'MALE',
            role:               u.role ?? 'ETUDIANT',
            dateNaissance:      u.dateNaissance ?? '',
            address:            u.address ?? '',
            statut:             u.statut ?? 'ACTIVE',
            password:           '',
            confirmPassword:    '',
            establishmentId:    u.establishmentId ?? null,
            departmentId:       u.departmentId ?? null,
            gradeId:            u.gradeId ?? null,
            dernierDiplome:     u.dernierDiplome ?? '',
            photo:              u.photo ?? '',
            diplome:            u.diplome ?? '',
            poste:              u.poste ?? '',
            gradeEtablissement: u.gradeEtablissement ?? '',
            phoneNumber:        u.phoneNumber ?? '',
            service:            u.service ?? '',
            datePrisePoste:     u.datePrisePoste ?? '',
            cvPath:             u.cvPath ?? '',
            diplomaPath:        u.diplomaPath ?? '',
          };

          this.photoPreview = u.photo ?? null;

          if (this.form.establishmentId) {
            this.loadDepartments(this.form.establishmentId, true);
            if (this.form.departmentId) {
              this.loadGrades(this.form.departmentId, true);
            }
          }
        },
        error: () => this.errorMsg = 'Failed to load user'
      });
    }
  }

  // ================= LOAD DATA =================
  loadEstablishments(): void {
    if (this.establishments.length > 0) return;
    this.refService.getEstablishments().subscribe({
      next: (data) => this.establishments = data,
      error: (err) => console.error('Failed to load establishments:', err)
    });
  }

  toDateString(val: any): string {
    if (!val) return '';
    if (Array.isArray(val)) {
      const [y, m, d] = val;
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return String(val).substring(0, 10);
  }

  loadDepartments(establishmentId: number, isInitialLoad: boolean = false): void {
    if (!isInitialLoad) {
      this.departments = [];
      this.grades = [];
      this.form.departmentId = null;
      this.form.gradeId = null;
    }
    this.refService.getDepartmentsByEstablishment(establishmentId).subscribe({
      next: (data) => this.departments = data,
      error: (err) => console.error('Failed to load departments:', err)
    });
  }

  loadGrades(departmentId: number, isInitialLoad: boolean = false): void {
    if (!isInitialLoad) {
      this.grades = [];
      this.form.gradeId = null;
    }
    this.refService.getGradesByDepartment(departmentId).subscribe({
      next: (data) => this.grades = data,
      error: (err) => console.error('Failed to load grades:', err)
    });
  }

  // ================= CASCADE HANDLERS =================
  onEstablishmentChange(): void {
    if (!this.form.establishmentId) {
      this.departments = [];
      this.grades = [];
      this.form.departmentId = null;
      this.form.gradeId = null;
      return;
    }
    this.loadDepartments(this.form.establishmentId);
  }

  onDepartmentChange(): void {
    if (this.form.departmentId) {
      this.loadGrades(this.form.departmentId);
    } else {
      this.grades = [];
      this.form.gradeId = null;
    }
  }

  // ================= FILE HANDLERS =================
  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.photoFile = input.files[0];
    const reader = new FileReader();
    reader.onload = (e) => this.photoPreview = e.target?.result as string;
    reader.readAsDataURL(this.photoFile);
  }

  onCvSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.cvFile = input.files[0];
  }

  onDiplomaSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.diplomaFile = input.files[0];
  }

  // ================= UTILS =================
  getInitials(): string {
    return ((this.form.prenom?.[0] ?? '') + (this.form.nom?.[0] ?? '')).toUpperCase();
  }

  getFileName(path: string): string {
    if (!path) return '';
    // Extracts filename from "cv/uuid_name.pdf" or "diplomas/uuid_name.pdf"
    const parts = path.split('/');
    const fullFileName = parts[parts.length - 1];
    // Optional: remove the UUID prefix (36 chars + underscore) if you want it cleaner
    if (fullFileName.length > 37 && fullFileName.includes('_')) {
        return fullFileName.substring(37);
    }
    return fullFileName;
  }

  // ================= SAVE =================
  onSave() {
    this.errorMsg = '';

    // Trimming inputs
    this.form.nom = this.form.nom?.trim();
    this.form.prenom = this.form.prenom?.trim();
    this.form.email = this.form.email?.trim();
    this.form.cin = this.form.cin?.trim();
    this.form.phoneNumber = this.form.phoneNumber?.trim();
    this.form.address = this.form.address?.trim();

    // ── STRICT VALIDATIONS ──
    
    // CIN: 8 digits
    const cinPattern = /^[0-9]{8}$/;
    if (!cinPattern.test(this.form.cin)) {
      this.errorMsg = 'CIN must be exactly 8 digits.';
      return;
    }

    // Phone: 8 digits
    const phonePattern = /^[0-9]{8}$/;
    if (!phonePattern.test(this.form.phoneNumber)) {
      this.errorMsg = 'Phone number must be exactly 8 digits.';
      return;
    }

    // Age: 6 to 100
    if (this.form.dateNaissance) {
      const birthDate = new Date(this.form.dateNaissance);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      
      if (age < 6 || age > 100) {
        this.errorMsg = 'Date of birth is not valid';
        return;
      }
    }

    // Password (only for new users)
    if (!this.isEdit) {
      const pwdPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
      if (this.form.password.length < 8) {
        this.errorMsg = 'Password must be at least 8 characters.';
        return;
      }
      if (!pwdPattern.test(this.form.password)) {
        this.errorMsg = 'Password must include uppercase, lowercase, and a number.';
        return;
      }
      if (this.form.password !== this.form.confirmPassword) {
        this.errorMsg = 'Passwords do not match.';
        return;
      }
    }

    this.loading = true;

    // ─── CAS CREATE ───────────────────────────────────────────────────────────
    if (!this.isEdit) {
      const formData = new FormData();

      formData.append('prenom',   this.form.prenom);
      formData.append('nom',      this.form.nom);
      formData.append('email',    this.form.email);
      formData.append('cin',      this.form.cin ?? '');
      formData.append('password', this.form.password);
      formData.append('role',     this.form.role);
      formData.append('statut',   this.form.statut); 
      formData.append('genre',    this.form.genre);
      formData.append('phoneNumber', (this.form.phoneNumber || '').trim());

      if (this.form.dateNaissance)
        formData.append('dateNaissance', this.form.dateNaissance);
      if (this.form.address)
        formData.append('address', this.form.address);
      if (this.form.establishmentId)
        formData.append('establishmentId', String(this.form.establishmentId));
      if (this.form.departmentId)
        formData.append('departmentId', String(this.form.departmentId));
      if (this.form.gradeId)
        formData.append('gradeId', String(this.form.gradeId));
      if (this.form.diplome)
        formData.append('diplome', this.form.diplome);
      if (this.form.poste)
        formData.append('poste', this.form.poste);
      if (this.form.gradeEtablissement)
        formData.append('gradeEtablissement', this.form.gradeEtablissement);
      if (this.form.service)
        formData.append('service', this.form.service);
      if (this.form.datePrisePoste)
        formData.append('datePrisePoste', this.form.datePrisePoste);

      if (this.photoFile)   formData.append('photo',   this.photoFile);
      if (this.cvFile)      formData.append('cv',       this.cvFile);
      if (this.diplomaFile) formData.append('diploma',  this.diplomaFile);

      this.userService.create(formData).subscribe({
        next: () => {
          this.loading = false;
          alert('User created successfully!');
          this.router.navigate(['/admin/users']);
        },
       error: (err) => {
  this.loading = false;

  const msg = err?.error?.message;

  if (msg === 'EMAIL_ALREADY_EXISTS') {
    this.errorMsg = 'This email is already used. Please choose another one.';
    return;
  }

  if (msg === 'CIN_ALREADY_EXISTS') {
    this.errorMsg = 'This CIN is already used. Please check again.';
    return;
  }

  this.errorMsg = 'Something went wrong. Please try again.';
}
      });
      return;
    }

    // ─── CAS EDIT ─────────────────────────────────────────────────────────────
    const payload: any = {
      prenom:             this.form.prenom,
      nom:                this.form.nom,
      cin:                this.form.cin,
      email:              this.form.email,
      genre:              this.form.genre,
      role:               this.form.role,
      statut:             this.form.statut,
      address:            this.form.address || null,
      dateNaissance:      this.form.dateNaissance || null,
      diplome:            this.form.diplome || null,
      poste:              this.form.poste || null,
      gradeEtablissement: this.form.gradeEtablissement || null,
      phoneNumber:        (this.form.phoneNumber || '').trim(),
      service:            this.form.service || null,
      datePrisePoste:     this.form.datePrisePoste || null,
      establishment:      this.form.establishmentId ? { id: this.form.establishmentId } : null,
      department:         this.form.departmentId    ? { id: this.form.departmentId }    : null,
      grade:              this.form.gradeId         ? { id: this.form.gradeId }         : null,
    };

    if (this.form.password) {
      payload.password = this.form.password;
    }

    this.userService.updateJson(this.userId!, payload).subscribe({
      next: () => {
        const hasFiles = this.photoFile || this.cvFile || this.diplomaFile;

        if (hasFiles) {
          const fileData = new FormData();
          if (this.photoFile)   fileData.append('photo',   this.photoFile);
          if (this.cvFile)      fileData.append('cv',      this.cvFile);
          if (this.diplomaFile) fileData.append('diploma', this.diplomaFile);

          this.userService.uploadFiles(this.userId!, fileData).subscribe({
            next: () => {
              this.loading = false;
              this.router.navigate(['/admin', 'users']);
            },
            error: () => {
              this.loading = false;
              this.errorMsg = 'User saved but file upload failed';
            }
          });
        } else {
          this.loading = false;
          this.router.navigate(['/admin', 'users']);
        }
      },
     error: (err) => {
  this.loading = false;

  const msg = err?.error?.message;

  if (msg === 'EMAIL_ALREADY_EXISTS') {
    this.errorMsg = 'This email is already used. Please choose another one.';
    return;
  }

  if (msg === 'CIN_ALREADY_EXISTS') {
    this.errorMsg = 'This CIN is already used. Please check again.';
    return;
  }

  this.errorMsg = 'Something went wrong. Please try again.';
}
    });
  }

  
  // ================= CANCEL =================
  onCancel(): void {
    this.router.navigate(['/admin', 'users']);
  }
}