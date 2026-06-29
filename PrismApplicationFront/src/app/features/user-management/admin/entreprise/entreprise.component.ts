import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Entreprise, EntrepriseService } from '../../../../services/Entreprise.service';

@Component({
  selector: 'app-entreprise-form',
  templateUrl: './entreprise.component.html',
})
export class EntrepriseFormComponent implements OnInit {

  // ================= FORM =================
  form: Entreprise & { mdp: string; confirmMdp: string } = {
    nomE: '',
    adresseE: '',
    emailE: '',
    telephoneE: '',
    secteurActiviteE: '',
    descriptionE: '',
    mdp: '',
    confirmMdp: '',
    statut: 'PENDING',
    logoPath: '',
    legalDocPath: '',
  };

  // ================= STATE =================
  isEdit = false;
  entrepriseId: number | null = null;
  errorMsg = '';
  loading = false;

  // ================= FILES =================
  logoFile: File | null = null;
  logoPreview: string | null = null;
  legalDocFile: File | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private entrepriseService: EntrepriseService
  ) {}

  // ================= INIT =================
  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.isEdit = true;
      this.entrepriseId = +id;

      this.entrepriseService.getById(this.entrepriseId).subscribe({
        next: (e: Entreprise) => {
          this.form = {
            nomE:             e.nomE             ?? '',
            adresseE:         e.adresseE         ?? '',
            emailE:           e.emailE           ?? '',
            telephoneE:       e.telephoneE       ?? '',
            secteurActiviteE: e.secteurActiviteE ?? '',
            descriptionE:     e.descriptionE     ?? '',
            mdp:              '',
            confirmMdp:       '',
            statut:           e.statut           ?? 'PENDING',
            logoPath:         e.logoPath         ?? '',
            legalDocPath:     e.legalDocPath     ?? '',
          };
          this.logoPreview = e.logoPath ?? null;
        },
        error: () => { this.errorMsg = 'Failed to load company.'; }
      });
    }
  }

  // ================= FILE HANDLERS =================
  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.logoFile = input.files[0];
    const reader = new FileReader();
    reader.onload = (e) => { this.logoPreview = e.target?.result as string; };
    reader.readAsDataURL(this.logoFile);
  }

  onLegalDocSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.legalDocFile = input.files[0];
  }

  // ================= UTILS =================
  getFileName(path: string): string {
    if (!path) return '';
    const parts = path.split('/');
    const fullFileName = parts[parts.length - 1];
    if (fullFileName.length > 37 && fullFileName.includes('_')) {
      return fullFileName.substring(37);
    }
    return fullFileName;
  }

  // ================= SAVE =================
  onSave(): void {
    this.errorMsg = '';

    this.form.nomE         = this.form.nomE?.trim();
    this.form.emailE       = this.form.emailE?.trim();
    this.form.telephoneE   = this.form.telephoneE?.trim();
    this.form.adresseE     = this.form.adresseE?.trim();
    this.form.descriptionE = this.form.descriptionE?.trim();

    const phonePattern = /^[0-9]{8}$/;
    if (!phonePattern.test(this.form.telephoneE ?? '')) {
      this.errorMsg = 'Phone number must be exactly 8 digits.';
      return;
    }

    if (!this.isEdit) {
      const pwdPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
      if ((this.form.mdp ?? '').length < 8) {
        this.errorMsg = 'Password must be at least 8 characters.';
        return;
      }
      if (!pwdPattern.test(this.form.mdp ?? '')) {
        this.errorMsg = 'Password must include uppercase, lowercase, and a number.';
        return;
      }
      if (this.form.mdp !== this.form.confirmMdp) {
        this.errorMsg = 'Passwords do not match.';
        return;
      }
    }

    this.loading = true;

    // ─── CREATE ───────────────────────────────────────────────────────────────
    if (!this.isEdit) {
      const formData = new FormData();
      formData.append('nomE',             this.form.nomE             ?? '');
      formData.append('emailE',           this.form.emailE           ?? '');
      formData.append('telephoneE',       this.form.telephoneE       ?? '');
      formData.append('adresseE',         this.form.adresseE         ?? '');
      formData.append('secteurActiviteE', this.form.secteurActiviteE ?? '');
      formData.append('descriptionE',     this.form.descriptionE     ?? '');
      formData.append('mdp',              this.form.mdp              ?? '');
      formData.append('statut',           this.form.statut           ?? 'PENDING');

      if (this.logoFile)     formData.append('logo',     this.logoFile);
      if (this.legalDocFile) formData.append('legalDoc', this.legalDocFile);

      this.entrepriseService.create(formData).subscribe({
        next: () => {
          this.loading = false;
          alert('Company registered successfully!');
          this.router.navigate(['/admin/entreprises']);
        },
        error: (err: HttpErrorResponse) => {
          this.loading = false;
          const msg = (err?.error as { message?: string })?.message;
          if (msg === 'EMAIL_ALREADY_EXISTS') {
            this.errorMsg = 'This email is already used. Please choose another one.';
            return;
          }
          this.errorMsg = 'Something went wrong. Please try again.';
        }
      });
      return;
    }

    // ─── EDIT ─────────────────────────────────────────────────────────────────
    const payload: Partial<Entreprise> = {
      nomE:             this.form.nomE,
      emailE:           this.form.emailE,
      telephoneE:       this.form.telephoneE,
      adresseE:         this.form.adresseE         || undefined,
      secteurActiviteE: this.form.secteurActiviteE || undefined,
      descriptionE:     this.form.descriptionE     || undefined,
      statut:           this.form.statut,
    };

    this.entrepriseService.updateJson(this.entrepriseId!, payload).subscribe({
      next: () => {
        const hasFiles = this.logoFile || this.legalDocFile;

        if (hasFiles) {
          const fileData = new FormData();
          if (this.logoFile)     fileData.append('logo',     this.logoFile);
          if (this.legalDocFile) fileData.append('legalDoc', this.legalDocFile);

          this.entrepriseService.uploadFiles(this.entrepriseId!, fileData).subscribe({
            next: () => {
              this.loading = false;
              this.router.navigate(['/admin', 'entreprises']);
            },
            error: () => {
              this.loading = false;
              this.errorMsg = 'Company saved but file upload failed.';
            }
          });
        } else {
          this.loading = false;
          this.router.navigate(['/admin', 'entreprises']);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        const msg = (err?.error as { message?: string })?.message;
        if (msg === 'EMAIL_ALREADY_EXISTS') {
          this.errorMsg = 'This email is already used. Please choose another one.';
          return;
        }
        this.errorMsg = 'Something went wrong. Please try again.';
      }
    });
  }

  // ================= CANCEL =================
  onCancel(): void {
    this.router.navigate(['/admin', 'entreprises']);
  }
}