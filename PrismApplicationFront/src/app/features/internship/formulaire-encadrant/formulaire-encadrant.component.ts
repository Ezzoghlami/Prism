import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../services/user.service';
import { filter, take } from 'rxjs/operators';

@Component({
  selector: 'app-formulaire-encadrant',
  templateUrl: './formulaire-encadrant.component.html',
  styleUrls: ['./formulaire-encadrant.component.scss']
})
export class FormulaireEncadrantComponent implements OnInit {
  form: FormGroup;
  cvFile: File | null = null;
  cvError = false;
  cvBase64: string = '';

  enseignants: any[] = [];
  candidatureId: number | null = null;
  studentData: any = null;
  identityMismatch = false;
  submitting = false;

  constructor(
    private fb: FormBuilder,
    public router: Router,
    private route: ActivatedRoute,
    private http: HttpClient,
    private userService: UserService
  ) {
    this.form = this.fb.group({
      nom: ['', Validators.required],
      prenom: ['', Validators.required],
      email: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,4}$/)]],
      telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
      niveau: ['CINQUIEME_ANNEE', Validators.required],
      titreProjet: ['', Validators.required],
      descriptionProjet: ['', Validators.required],
      enseignantsChoisis: [[], Validators.required]
    });
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['candidatureId']) {
        this.candidatureId = Number(params['candidatureId']);
      } else {
        alert("⚠️ Aucune candidature sélectionnée. Veuillez passer par le tableau des stages.");
        this.router.navigate(['/student/internship/table']);
      }
    });

    this.http.get<any[]>(`${environment.apiBaseUrl}/api/users/profs/all`).subscribe({
      next: (data) => this.enseignants = data,
      error: (err) => console.error('Error loading profs', err)
    });

    // 🔹 Charger données étudiant connecté
    this.userService.user$
      .pipe(
        filter((user: any) => !!user),
        take(1)
      )
      .subscribe((user: any) => {
        this.http.get(`${environment.apiBaseUrl}/api/users/etudiant/${user?.id}`).subscribe({
          next: (data: any) => {
              this.studentData = data;
              identityCheck(); // Initial check
          },
          error: (err: any) => console.error('Erreur lors du chargement de l\'étudiant', err)
        });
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

  onFileChange(event: any) {
    const file = event.target.files[0];
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (file && allowedTypes.includes(file.type)) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.cvFile = file;
        this.cvBase64 = e.target.result;
        this.cvError = false;
      };
      reader.readAsDataURL(file);
    } else {
      this.cvError = true;
    }
  }

  submit() {
    if (this.form.invalid || !this.cvFile) {
      this.form.markAllAsTouched();
      this.cvError = !this.cvFile;
      return;
    }

    // Validation Identité
    this.identityMismatch = false;
    if (this.studentData) {
      const nomSaisi = this.form.value.nom.trim().toLowerCase();
      const prenomSaisi = this.form.value.prenom.trim().toLowerCase();
      const nomOfficiel = this.studentData.nom.trim().toLowerCase();
      const prenomOfficiel = (this.studentData.prenom || '').trim().toLowerCase();

      if (nomSaisi !== nomOfficiel || prenomSaisi !== prenomOfficiel) {
        this.identityMismatch = true;
        return;
      }
    }

    this.submitting = true;
    this.userService.user$
      .pipe(
        filter((user: any) => !!user),
        take(1)
      )
      .subscribe({
        next: (user: any) => {
          const payload = {
            ...this.form.value,
            idEtudiant: user.id,
            idCandidature: this.candidatureId,
            cv: this.cvBase64
          };

          console.log("Données envoyées :", payload);

          this.http.post(`${environment.apiBaseUrl}/api/users/demande`, payload).subscribe({
            next: () => {
              this.submitting = false;
              alert("✅ Formulaire d'encadrement soumis avec succès !");
              this.form.reset();
              this.cvFile = null;
              this.cvBase64 = '';
              this.router.navigate(['/student/internship/table']);
            },
            error: (err: any) => {
              this.submitting = false;
              console.error('Erreur lors de la soumission', err);
              const errorMessage = err.error?.error || "Une erreur est survenue lors de l'envoi de la demande.";
              alert("❌ " + errorMessage);
            }
          });
        },
        error: () => {
          this.submitting = false;
        }
      });
  }
  onTeacherToggle(event: any, profId: number) {
    const selected = this.form.get('enseignantsChoisis')?.value as number[] || [];
    if ((event.target as HTMLInputElement).checked) {
      this.form.get('enseignantsChoisis')?.setValue([...selected, profId]);
    } else {
      this.form.get('enseignantsChoisis')?.setValue(selected.filter(id => id !== profId));
    }
  }

  isTeacherSelected(profId: number): boolean {
    const selected = this.form.get('enseignantsChoisis')?.value as number[] || [];
    return selected.includes(profId);
  }
}





