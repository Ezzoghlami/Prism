import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FormulaireService } from '../services/formulaire.service';
import { UserService } from '../../../services/user.service';
import { forkJoin, of } from 'rxjs';
import { switchMap, take } from 'rxjs/operators';

export function ageValidator(minAge: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    const birthDate = new Date(control.value);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age < minAge ? { ageInvalid: true } : null;
  };
}

@Component({
  selector: 'app-formulaire',
  templateUrl: './formulaire.component.html',
  styleUrls: ['./formulaire.component.scss']
})
export class FormulaireComponent implements OnInit {

  form: FormGroup;

  cvFile: File | null = null;
  lettreFile: File | null = null;

  cvError = false;
  lettreError = false;

  etablissements: any[] = [];
  specialites: any[] = [];
  niveaux: any[] = [];

  stageId: number | null = null;
  submitting = false;
  studentData: any = null;
  userId: number | null = null;
  typesStage: string[] = [];
  identityMismatch = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    public router: Router,
    private formulaireService: FormulaireService,
    private _userService: UserService
  ) {

    // ✅ FORM avec disabled initial
    this.form = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      dateNaissance: ['', [Validators.required, ageValidator(18)]],
      adresse: [''], // Optionnel ou à rajouter si nécessaire
      telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
      email: ['', [
        Validators.required,
        Validators.pattern(/^[a-zA-Z0-9._%+-]+@(gmail\.com|esprit\.tn|yahoo\.com)$/)
      ]],

      etablissement: ['', Validators.required],

      specialite: [{ value: '', disabled: true }, Validators.required],
      niveau: [{ value: '', disabled: true }, Validators.required]
    });
  }

  ngOnInit(): void {

    // 🔹 récupérer ID stage
    this.route.paramMap.subscribe(params => {
      if (params.get('id')) {
        this.stageId = Number(params.get('id'));
      }
    });

    // 🔹 charger établissements
    this.formulaireService.getEstablishments().subscribe({
      next: (data) => this.etablissements = data,
      error: (err) => console.error(err)
    });

    // 🔹 charger données étudiant connecté
    this._userService.user$.pipe(take(1)).subscribe((user: any) => {
      if (!user || !user.id) return;
      this.userId = user.id;
      this.formulaireService.getEtudiant(user.id).subscribe({
        next: (data) => this.studentData = data,
        error: (err) => console.error('Erreur lors du chargement de l\'étudiant', err)
      });
    });

    // 🔥 cascade établissement → spécialité
    this.form.get('etablissement')?.valueChanges.subscribe(establishmentId => {

      if (establishmentId) {
        this.loadDepartments(establishmentId);

        // activer spécialité
        this.form.get('specialite')?.enable();
      } else {
        // reset + disable
        this.specialites = [];
        this.niveaux = [];

        this.form.get('specialite')?.disable();
        this.form.get('niveau')?.disable();

        this.form.patchValue({
          specialite: '',
          niveau: ''
        });
      }
    });

    // 🔥 cascade spécialité → niveau
    this.form.get('specialite')?.valueChanges.subscribe(departmentId => {

      if (departmentId) {
        this.loadClasses(departmentId);

        // activer niveau
        this.form.get('niveau')?.enable();
      } else {
        this.niveaux = [];

        this.form.get('niveau')?.disable();

        this.form.patchValue({
          niveau: ''
        });
      }
    });

    // 🔥 Validation Identité en temps réel
    const identityCheck = () => {
      if (this.studentData) {
        const nomSaisi = (this.form.get('nom')?.value || '').trim().toLowerCase();
        const prenomSaisi = (this.form.get('prenom')?.value || '').trim().toLowerCase();
        const nomOfficiel = (this.studentData.nom || '').trim().toLowerCase();
        const prenomOfficiel = (this.studentData.prenom || '').trim().toLowerCase();

        this.identityMismatch = nomSaisi !== nomOfficiel || prenomSaisi !== prenomOfficiel;
      }
    };

    this.form.get('nom')?.valueChanges.subscribe(identityCheck);
    this.form.get('prenom')?.valueChanges.subscribe(identityCheck);
  }

  // 🔹 charger departments
  loadDepartments(establishmentId: number) {
    this.formulaireService.getDepartments(establishmentId).subscribe({
      next: (data) => {
        this.specialites = data;

        // reset niveau
        this.niveaux = [];

        this.form.patchValue({
          specialite: '',
          niveau: ''
        });

        this.form.get('niveau')?.disable();
      },
      error: (err) => console.error(err)
    });
  }

  // 🔹 charger classes
  loadClasses(departmentId: number) {
    this.formulaireService.getGrades(departmentId).subscribe({
      next: (data) => {
        this.niveaux = data.filter(
          (value, index, self) =>
            index === self.findIndex(n => n.level === value.level)
        );

        this.form.patchValue({
          niveau: ''
        });
      },
      error: (err) => console.error(err)
    });
  }

  // 🔹 fichiers
  onFileChange(event: any, type: string) {
    const file = event.target.files[0];

    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ''
    ];

    if (file && (allowedTypes.includes(file.type) || /\.(pdf|doc|docx)$/i.test(file.name))) {
      if (type === 'cv') {
        this.cvFile = file;
        this.cvError = false;
      } else {
        this.lettreFile = file;
        this.lettreError = false;
      }
    } else {
      if (type === 'cv') this.cvError = true;
      else this.lettreError = true;
    }
  }

  // 🔹 submit
  submit() {

    if (this.form.invalid || !this.cvFile || !this.lettreFile || this.identityMismatch) {
      this.form.markAllAsTouched();
      this.cvError = !this.cvFile;
      this.lettreError = !this.lettreFile;
      return;
    }

    if (!this.stageId) {
      alert("Erreur : Aucun stage sélectionné.");
      return;
    }

    this.submitting = true;

    this._userService.user$.pipe(
      take(1),
      switchMap((user: any) => {
        if (!user || !user?.id) {
          this.submitting = false;
          return of(null);
        }

        return forkJoin({
          cv: this.formulaireService.uploadDocument(this.cvFile!),
          lettre: this.formulaireService.uploadDocument(this.lettreFile!),
          userId: of(user.id)
        });
      }),
      switchMap((data: any) => {
        if (!data) {
          throw new Error('Utilisateur non connecté');
        }

        const candidature = {
          dateCanS: new Date().toISOString(),
          statusS: 'EN_ATTENTE',
          cvs: data.cv.url,
          lettreMotivS: data.lettre.url,
          etudiant: {
            id: data.userId
          },
          nom: this.form.value.nom,
          prenom: this.form.value.prenom
        };

        return this.formulaireService.ajouterCandidature(candidature, this.stageId!);
      })
    ).subscribe({
      next: () => {
        this.submitting = false;
        alert('Candidature envoyée avec succès');
        this.router.navigate(['/student/internship/cards']);
      },
      error: (err: any) => {
        this.submitting = false;
        console.error(err);
        alert('Erreur lors de l’envoi. Vérifiez que vous êtes connecté.');
      }
    });
  }
}
