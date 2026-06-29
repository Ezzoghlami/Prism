import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { EnseignantService, ProfDemandeDTO } from '../../services/enseignant.service';

@Component({
    selector: 'app-voir-demande',
    templateUrl: './voir-demande.component.html'
})
export class VoirDemandeComponent implements OnInit {
    demandeId: number | null = null;
    demande: ProfDemandeDTO | null = null;
    loading = false;
    error = '';
    safeCvUrl: SafeResourceUrl | null = null;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private enseignantService: EnseignantService,
        private sanitizer: DomSanitizer
    ) {}

    ngOnInit(): void {
        this.route.paramMap.subscribe(params => {
            const id = params.get('id');
            if (id) {
                this.demandeId = Number(id);
                this.loadDemande(this.demandeId);
            }
        });
    }

    loadDemande(id: number): void {
        this.loading = true;
        this.enseignantService.getDemandeDetail(id).subscribe({
            next: (data) => {
                this.demande = data;
                this.setupCv(data.cvs);
                this.loading = false;
            },
            error: (err) => {
                this.error = 'Erreur lors du chargement de la demande.';
                this.loading = false;
            }
        });
    }

    setupCv(cvs: string): void {
        if (!cvs || cvs.startsWith('pdf_fourni') || cvs.startsWith('test_')) {
            this.safeCvUrl = null;
            return;
        }

        let fileUrl = cvs;
        if (!cvs.startsWith('http') && !cvs.startsWith('data:')) {
            fileUrl = 'data:application/pdf;base64,' + cvs;
        }
        this.safeCvUrl = this.sanitizer.bypassSecurityTrustResourceUrl(fileUrl);
    }

    accepter(): void {
        if (!this.demandeId || !this.demande) return;
        this.enseignantService.accepterDemande(this.demandeId).subscribe({
            next: () => {
                alert('Demande acceptée');
                this.demande!.statusProf = 'ACCEPTEE';
                this.retourListe();
            },
            error: () => alert("Erreur lors de l'acceptation")
        });
    }

    refuser(): void {
        if (!this.demandeId || !this.demande) return;
        this.enseignantService.refuserDemande(this.demandeId).subscribe({
            next: () => {
                alert('Demande refusée');
                this.demande!.statusProf = 'REFUSEE';
                this.retourListe();
            },
            error: () => alert('Erreur lors du refus')
        });
    }

    retourListe(): void {
        this.router.navigate(['/prof/internship/demandes']);
    }
}




