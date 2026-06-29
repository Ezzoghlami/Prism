import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { EnseignantService, ProfDemandeDTO } from '../../services/enseignant.service';
import { AuthService } from '../../../../services/auth.service';
import { Subject } from 'rxjs';
import { filter, take, takeUntil } from 'rxjs/operators';

@Component({
    selector: 'app-liste-demandes',
    templateUrl: './liste-demandes.component.html',
    styleUrls: ['./liste-demandes.component.scss']
})
export class ListeDemandesComponent implements OnInit, OnDestroy {
    demandes: ProfDemandeDTO[] = [];
    loading = false;
    error = '';
    private _unsubscribeAll: Subject<any> = new Subject<any>();

    constructor(
        private enseignantService: EnseignantService,
        private authService: AuthService,
        private router: Router
    ) {}

    ngOnInit(): void {
        const profId = this.authService.getCurrentUserNumericId();
        if (profId) {
            this.loadDemandes(profId);
        } else {
            this.error = 'Enseignant non authentifié.';
        }
    }

    loadDemandes(profId: number): void {
        this.loading = true;
        this.enseignantService.getDemandes(profId).subscribe({  
            next: (data) => {
                this.demandes = data;
                this.loading = false;
            },
            error: (err) => {
                this.error = 'Erreur de chargement des demandes.';
                this.loading = false;
                console.error(err); 
            }
        });
    } 

    voirDemande(id: number): void {
        this.router.navigate(['/prof/internship/demandes', id]);
    }

    ngOnDestroy(): void {
        this._unsubscribeAll.next(null);
        this._unsubscribeAll.complete();
    }
}





