import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CandidatureEntrepriseService } from '../../services/candidature-entreprise.service';
import { UserService } from '../../../../services/user.service';
import { AuthService } from '../../../../services/auth.service';
import { take } from 'rxjs/operators';

export interface CandidatureTableRow {
    id: number;
    dateCandidature: string;
    titreStage: string;
    statusS: string;
}

@Component({
    selector: 'gestion-candidatures',
    templateUrl: './gestion-candidatures.component.html',
    styleUrls: ['./gestion-candidatures.component.scss']
})
export class GestionCandidaturesComponent implements OnInit {
    rows: CandidatureTableRow[] = [];
    /** yyyy-MM-dd — filtre sur le jour calendaire de la candidature */
    filterDateCandidature: string | null = null;
    activePreset: '7d' | '30d' | 'month' | null = null;
    loading = false;
    loadError: string | null = null;

    constructor(
        private router: Router,
        private candidatureEntrepriseService: CandidatureEntrepriseService,
        private _userService: UserService,
        private authService: AuthService
    ) {
    }

    ngOnInit(): void {
        this._loadCandidatures();
    }

    private _loadCandidatures(): void {
        this.loading = true;
        this.loadError = null;

        const entrepriseId = this.authService.getUser()?.id;
        if (!entrepriseId) {
            this.loadError = 'Session entreprise introuvable. Veuillez vous reconnecter.';
            this.loading = false;
            return;
        }

        this.candidatureEntrepriseService.getCandidaturesByEntreprise(entrepriseId).subscribe({
            next: (list: any[]) => {
                this.rows = list.map((c: any) => ({
                    id: c.idCanS,
                    dateCandidature: c.dateCanS,
                    titreStage: c.titreStage ?? '—',
                    statusS: c.statusS || 'EN_ATTENTE'
                }));
                this.loading = false;
            },
            error: () => {
                this.loadError = 'Impossible de charger les candidatures. Vérifiez que le backend est démarré.';
                this.loading = false;
            }
        });

        // -----------------------------------------------------------------------
        // 🔒 CODE REEL (à activer quand le login entreprise sera implémenté)
        // -----------------------------------------------------------------------
        // this._userService.user$.pipe(take(1)).subscribe((user: any) => {
        //     if (user && user.id) {
        //         this.candidatureEntrepriseService.getCandidaturesByEntreprise(user.id).subscribe({
        //             next: (list: any[]) => {
        //                 this.rows = list.map((c: any) => ({
        //                     id: c.idCanS,
        //                     dateCandidature: c.dateCanS,
        //                     titreStage: c.titreStage ?? '—',
        //                     statusS: c.statusS || 'EN_ATTENTE'
        //                 }));
        //                 this.loading = false;
        //             },
        //             error: () => {
        //                 this.loadError = 'Impossible de charger les candidatures.';
        //                 this.loading = false;
        //             }
        //         });
        //     } else {
        //         this.loading = false;
        //     }
        // });
        // -----------------------------------------------------------------------
    }

    get displayRows(): CandidatureTableRow[] {
        return this.rows.filter((r) => this._matchesDateFilter(r.dateCandidature));
    }

    get hasActiveDateFilter(): boolean {
        return !!this.filterDateCandidature || this.activePreset !== null;
    }

    applyPreset(preset: '7d' | '30d' | 'month'): void {
        this.activePreset = preset;
        this.filterDateCandidature = null;
    }

    clearDateFilter(): void {
        this.filterDateCandidature = null;
        this.activePreset = null;
    }

    onFilterDateChange(): void {
        this.activePreset = null;
    }

    private _matchesDateFilter(iso: string): boolean {
        const d = new Date(iso);
        const invalid = Number.isNaN(d.getTime());

        if (this.activePreset) {
            if (invalid) {
                return false;
            }
            const { from, to } = this._presetRange();
            return d >= from && d <= to;
        }
        if (this.filterDateCandidature) {
            if (invalid) {
                return false;
            }
            return this._toInputDate(d) === this.filterDateCandidature;
        }
        return true;
    }

    private _presetRange(): { from: Date; to: Date } {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        let start = new Date();
        if (this.activePreset === '7d') {
            start.setDate(start.getDate() - 6);
        }
        else if (this.activePreset === '30d') {
            start.setDate(start.getDate() - 29);
        }
        else {
            start = new Date(end.getFullYear(), end.getMonth(), 1);
        }
        start.setHours(0, 0, 0, 0);
        return { from: start, to: end };
    }

    private _toInputDate(date: Date): string {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    onVoir(row: CandidatureTableRow): void {
        this.router.navigate(['/company/internship/voir-candidature', row.id]);
    }
}






