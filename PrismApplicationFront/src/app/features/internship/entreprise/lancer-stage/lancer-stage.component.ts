import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { LancerStageService } from '../../services/lancer-stage.service';
import { UserService } from '../../../../services/user.service';
import { AuthService } from '../../../../services/auth.service';
import { take } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';

// TODO (REEL) : Quand l'authentification entreprise sera implémentée,
// importer le service dédié à la session entreprise :
// import { EntrepriseAuthService } from '../../../../services/entreprise-auth.service';
// Ce service devra exposer un observable ou un getter : entreprise$ ou getEntrepriseConnectee()
// qui retourne l'entité Entreprise (avec son id) stockée en session après le login.

// Validator date début
function dateDebutValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;

    const today = new Date();
    const inputDate = new Date(control.value);

    today.setHours(0, 0, 0, 0);

    return inputDate < today ? { dateDebutInvalide: true } : null;
}

// Validator date range
function dateRangeValidator(group: AbstractControl): ValidationErrors | null {
    const dateDebut = group.get('dateDebut')?.value;
    const dateFin = group.get('dateFin')?.value;

    if (!dateDebut || !dateFin) return null;

    return new Date(dateFin) <= new Date(dateDebut)
        ? { dateRangeInvalide: true }
        : null;
}

@Component({
    selector: 'lancer-stage',
    templateUrl: './lancer-stage.component.html',
    styleUrls: ['./lancer-stage.component.scss']
})
export class LancerStageComponent implements OnInit {

    form: FormGroup;
    submitting = false;
    today = new Date().toISOString().split('T')[0];

    isEditMode = false;
    stageIdToEdit: number | null = null;

    typesStage: string[] = [];
    niveauxEtude: string[] = [];

    constructor(
        private fb: FormBuilder,
        private lancerStageService: LancerStageService,
        private _userService: UserService,
        private authService: AuthService,
        private route: ActivatedRoute,
        private router: Router
    ) {
        this.form = this.fb.group({
            titre: ['', Validators.required],
            description: ['', Validators.required],
            dateDebut: ['', [Validators.required, dateDebutValidator]],
            dateFin: ['', Validators.required],
            duree: ['', Validators.required],
            lieu: ['', Validators.required],
            typeStage: ['', Validators.required],
            niveauEtude: ['', Validators.required],
            competencesRequises: ['', Validators.required]
        }, {
            validators: dateRangeValidator
        });
    }

    ngOnInit(): void {
        this.loadTypesStage();

        this.route.paramMap.subscribe(params => {
            const id = params.get('id');
            if (id) {
                this.isEditMode = true;
                this.stageIdToEdit = Number(id);
                this.loadStageDetails(this.stageIdToEdit);
            }
        });
    }

    loadStageDetails(id: number): void {
        this.lancerStageService.getStageById(id).subscribe({
            next: (stage: any) => {
                // Populate the form with fetched stage data
                this.form.patchValue({
                    titre: stage.titreS,
                    description: stage.descriptionS,
                    dateDebut: stage.dateDS ? new Date(stage.dateDS).toISOString().split('T')[0] : '',
                    dateFin: stage.dateFS ? new Date(stage.dateFS).toISOString().split('T')[0] : '',
                    duree: stage.dureeS ? `${stage.dureeS} mois` : '',
                    lieu: stage.lieuS,
                    typeStage: stage.typeStage,
                    niveauEtude: stage.niveauEtudeS,
                    competencesRequises: stage.compRequisS
                });
            },
            error: (err) => {
                console.error('Erreur chargement stage:', err);
                alert('Impossible de charger le stage.');
                this.router.navigate(['/company/internship/liste']);
            }
        });
    }

    loadTypesStage(): void {
        this.lancerStageService.getTypesStage().subscribe({
            next: (data: any) => this.typesStage = data,
            error: (err: any) => console.error(err)
        });

        this.lancerStageService.getGrades().subscribe({
            next: (data: any) => this.niveauxEtude = data,
            error: (err: any) => console.error(err)
        });
    }

    submit(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        this.submitting = true;

        const entrepriseId = this.authService.getUser()?.id;
        if (!entrepriseId) {
            alert('Erreur: Session entreprise introuvable. Veuillez vous reconnecter.');
            this.submitting = false;
            return;
        }

        console.log('Payload envoyé avec ID Entreprise:', entrepriseId, JSON.stringify(this.form.value));

        if (this.isEditMode && this.stageIdToEdit) {
            this.lancerStageService.updateStage(this.stageIdToEdit, this.form.value, entrepriseId).subscribe({
                next: () => {
                    this.submitting = false;
                    alert('Stage mis à jour avec succès');
                    this.router.navigate(['/company/internship/liste']);
                },
                error: (err: any) => {
                    this.submitting = false;
                    console.error(err);
                    alert('Erreur lors de la mise à jour');
                }
            });
        } else {
            this.lancerStageService.addStage(this.form.value, entrepriseId).subscribe({
                next: () => {
                    this.submitting = false;
                    alert('Stage publié avec succès');
                    this.form.reset();
                    this.router.navigate(['/company/internship/liste']);
                },
                error: (err: any) => {
                    this.submitting = false;
                    console.error(err);
                    alert('Erreur lors de la publication');
                }
            });
        }

        // -----------------------------------------------------------------------
        // 🔒 CODE REEL (à activer quand le login entreprise sera implémenté)
        // -----------------------------------------------------------------------
        // L'entité Entreprise n'est PAS un rôle dans la table Utilisateur.
        // Elle a sa propre table et son propre login.
        // Après authentification, le backend devra retourner un token JWT
        // contenant l'id de l'entreprise dans ses claims (ex: "entrepriseId").
        // Le frontend devra décoder ce token et stocker l'entité entreprise
        // dans un service dédié (ex: EntrepriseAuthService).
        //
        // Exemple de code réel :
        //
        // this._entrepriseAuthService.entreprise$.pipe(take(1)).subscribe((entreprise: any) => {
        //     if (entreprise && entreprise.id) {
        //         // entreprise.id est l'ID de l'entité Entreprise (depuis sa propre table)
        //         console.log('ID Entreprise connectée:', entreprise.id);
        //
        //         this.lancerStageService.addStage(this.form.value, entreprise.id).subscribe({
        //             next: () => {
        //                 this.submitting = false;
        //                 alert('Stage publié avec succès');
        //                 this.form.reset();
        //             },
        //             error: (err: any) => {
        //                 this.submitting = false;
        //                 console.error(err);
        //                 alert('Erreur lors de la publication');
        //             }
        //         });
        //     } else {
        //         this.submitting = false;
        //         alert('Erreur: Session entreprise introuvable. Veuillez vous reconnecter.');
        //     }
        // });
        // -----------------------------------------------------------------------
    }

    formatNiveau(value: string): string {
        if (!value) return '';
        return value.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    }

    goBack(): void {
        this.router.navigate(['/company/internship/liste']);
    }
}







