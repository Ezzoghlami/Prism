import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { StageService } from '../../services/stage.service';
import { Stage } from '../../interfaces/stage';
import { UserService } from '../../../../services/user.service';
import { AuthService } from '../../../../services/auth.service';
import { take } from 'rxjs/operators';
import { Router } from '@angular/router';

@Component({
    selector: 'app-liste-stages',
    templateUrl: './liste-stages.component.html',
    styleUrls: ['./liste-stages.component.scss'],
    encapsulation: ViewEncapsulation.None
})
export class ListeStagesComponent implements OnInit {
    /** Stages de l’entreprise courante */
    stages: Stage[] = [];

    loading = false;
    loadError = false;

    /** Grille vide */
    readonly emptySlots = [0, 1, 2];

    constructor(
        private stageService: StageService,
        private _userService: UserService,
        private authService: AuthService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.loadStages();
    }

    loadStages(): void {
        this.loading = true;
        this.loadError = false;

        const entrepriseId = this.authService.getUser()?.id;
        if (!entrepriseId) {
            this.loading = false;
            this.loadError = true;
            return;
        }

        this.stageService.getStagesByEntreprise(entrepriseId).subscribe({
            next: (list: any[]) => {
                this.stages = list;
                this.loading = false;
            },
            error: () => {
                this.stages = [];
                this.loading = false;
                this.loadError = true;
            }
        });

        // -----------------------------------------------------------------------
        // 🔒 CODE REEL (à activer quand le login entreprise sera implémenté)
        // -----------------------------------------------------------------------
        // this._entrepriseAuthService.entreprise$.pipe(take(1)).subscribe((entreprise: any) => {
        //     if (entreprise && entreprise.id) {
        //         this.stageService.getStagesByEntreprise(entreprise.id).subscribe({
        //             next: (list: any[]) => {
        //                 this.stages = list;
        //                 this.loading = false;
        //             },
        //             error: () => {
        //                 this.stages = [];
        //                 this.loading = false;
        //                 this.loadError = true;
        //             }
        //         });
        //     } else {
        //         this.loading = false;
        //     }
        // });
        // -----------------------------------------------------------------------
    }

    editStage(id: number | undefined): void {
        if (!id) return;
        this.router.navigate(['/company/internship/edit', id]);
    }

    deleteStage(id: number | undefined): void {
        if (!id) return;
        if (confirm('Voulez-vous vraiment supprimer ce stage ? Cette action est irréversible.')) {
            this.stageService.deleteStage(id).subscribe({
                next: () => {
                    alert('Stage supprimé avec succès.');
                    this.stages = this.stages.filter(s => s.idStageS !== id);
                },
                error: (err) => {
                    console.error('Erreur lors de la suppression du stage:', err);
                    alert('Erreur lors de la suppression.');
                }
            });
        }
    }
}






