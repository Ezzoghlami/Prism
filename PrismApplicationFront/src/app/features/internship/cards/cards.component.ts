import {
    ChangeDetectorRef,
    Component,
    ElementRef,
    HostListener,
    Input,
    OnInit,
    ViewChild
} from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { StageService } from '../services/stage.service';
import { Stage } from '../interfaces/stage';
import { AuthService } from '../../../services/auth.service';

@Component({
    selector: 'cards',
    templateUrl: './cards.component.html',
    styleUrls: ['./cards.component.scss']
})
export class CardsComponent implements OnInit {
    @ViewChild('filterAnchor', { static: false }) filterAnchor!: ElementRef<HTMLElement>;

    @Input() internalOnly = false;
    @Input() hideApply = false;
    @Input() showCompanyFilter = false;
    @Input() simpleFilter = false;

    stages: Stage[] = [];
    allStages: Stage[] = [];
    appliedStageIds: Set<number> = new Set<number>();

    /** Panneau filtres ouvert (clic sur l’icône) */
    filterPanelOpen = false;

    dateDebutFilter: Date | null = null;
    dureeFilter: number | null = null;
    typeFilter: string = '';
    entrepriseFilter: string = '';

    typesStage: string[] = [];

    get hasActiveFilterValues(): boolean {
        const dateOk = this._isValidFilterDate(this.dateDebutFilter);
        return !!(dateOk || this.dureeFilter != null || this.typeFilter);
    }

    constructor(
        private stageService: StageService,
        private router: Router,
        private cdr: ChangeDetectorRef,
        private authService: AuthService
    ) { }

    ngOnInit(): void {
        this.loadAppliedStages();
        this.loadStages();
        this.loadTypes();
    }

    loadAppliedStages(): void {
        const userId = this.authService.getCurrentUserNumericId();
        if (userId) {
            this.stageService.getCandidaturesEtudiant(userId).subscribe({
                next: (candidatures: any[]) => {
                    this.appliedStageIds = new Set(candidatures.map(c => c.idStageS).filter(id => id != null));
                    this.cdr.markForCheck();
                },
                error: (err) => console.error('Erreur chargement candidatures', err)
            });
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(ev: MouseEvent): void {
        if (!this.filterPanelOpen) {
            return;
        }
        const t = ev.target as HTMLElement;
        if (t.closest('.cdk-overlay-container')) {
            return;
        }
        const root = this.filterAnchor?.nativeElement;
        if (root && root.contains(t)) {
            return;
        }
        this.filterPanelOpen = false;
        this.cdr.markForCheck();
    }

    toggleFilterPanel(ev: MouseEvent): void {
        ev.stopPropagation();
        this.filterPanelOpen = !this.filterPanelOpen;
        this.cdr.markForCheck();
    }

    closeFilterPanel(): void {
        this.filterPanelOpen = false;
        this.cdr.markForCheck();
    }

    loadStages(): void {
        console.log('Fetching stages...');

        const local$ = this.stageService.getStages().pipe(
            catchError(err => {
                console.error('Error fetching local stages:', err);
                return of([]);
            })
        );

        if (this.internalOnly) {
            local$.subscribe((local: Stage[]) => {
                console.log(`Loaded ${local?.length ?? 0} internal stages.`);
                this.allStages = this.shuffleArray(local ?? []);
                this.stages = [...this.allStages];
                this.cdr.markForCheck();
            });
            return;
        }

        const scraped$ = this.stageService.getScrapedStages().pipe(
            catchError(err => {
                console.error('Error fetching scraped stages (Indeed):', err);
                return of([]);
            })
        );

        forkJoin({ local: local$, scraped: scraped$ }).subscribe(({ local, scraped }: { local: Stage[], scraped: Stage[] }) => {
            console.log(`Loaded ${local?.length ?? 0} local stages and ${scraped?.length ?? 0} scraped stages.`);
            const list = [...(local ?? []), ...(scraped ?? [])];
            this.allStages = this.shuffleArray(list);
            this.stages = [...this.allStages];
            this.cdr.markForCheck();
        });
    }

    /** Simple Fisher-Yates shuffle algorithm */
    private shuffleArray(array: any[]): any[] {
        const result = [...array];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }

    loadTypes(): void {
        this.stageService.getTypesStage().subscribe({
            next: (types) => {
                console.log('Loaded typesStage:', types);
                this.typesStage = types;
                this.cdr.markForCheck();
            },
            error: (err) => {
                console.error('Error fetching typesStage:', err);
                // Fallback to static types if backend fails
                this.typesStage = ['PFE', 'STAGE_ETE', 'STAGE_OUVRIER', 'STAGE_PERFECTIONNEMENT', 'ALTERNANCE'];
                this.cdr.markForCheck();
            }
        });
    }

    applyFilters(): void {
        this.stages = this.allStages.filter((stage) => {

            if (this._isValidFilterDate(this.dateDebutFilter)) {
                const filterDay = this._startOfLocalDay(this.dateDebutFilter as Date);
                const stageDay = this._startOfLocalDayFromApi(this._rawDateDebutStage(stage));
                if (stageDay === null || stageDay !== filterDay) {
                    return false;
                }
            }

            if (this.dureeFilter != null) {
                const sd = stage.dureeS === null || stage.dureeS === undefined || stage.dureeS === '-'
                    ? NaN
                    : Number(stage.dureeS);
                if (Number.isNaN(sd) || sd !== Number(this.dureeFilter)) {
                    return false;
                }
            }

            if (this.typeFilter) {
                if (stage.typeStage !== this.typeFilter) return false;
            }

            if (this.entrepriseFilter) {
                const nomE = (stage.entreprise?.nomE || '').toLowerCase();
                if (!nomE.includes(this.entrepriseFilter.toLowerCase())) return false;
            }

            return true;
        });

        this.filterPanelOpen = false;
        this.cdr.markForCheck();
    }

    resetFilters(): void {
        this.dateDebutFilter = null;
        this.dureeFilter = null;
        this.typeFilter = '';
        this.entrepriseFilter = '';

        this.stages = [...this.allStages];
        this.cdr.markForCheck();
    }

    onSearchChange(): void {
        if (!this.entrepriseFilter) {
            this.stages = [...this.allStages];
        } else {
            const query = this.entrepriseFilter.toLowerCase();
            this.stages = this.allStages.filter(stage => {
                const nomE = (stage.entreprise?.nomE || '').toLowerCase();
                return nomE.includes(query);
            });
        }
        this.cdr.markForCheck();
    }

    /** Date du datepicker : jour sélectionné valide */
    private _isValidFilterDate(d: Date | string | null): boolean {
        if (!d) return false;
        const parsed = new Date(d);
        return !Number.isNaN(parsed.getTime());
    }

    /** Minuit local du jour calendaire (évite décalages UTC sur dateDS). */
    private _startOfLocalDay(d: Date | string): number {
        const parsed = new Date(d);
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
    }

    /**
     * dateDS API : string ISO, nombre (timestamp ms), tableau [y, m, d] (Jackson), ou absent.
     * Retourne le timestamp du début du jour local de cette date, ou null.
     */
    private _startOfLocalDayFromApi(dateDS: string | number | number[] | undefined | null): number | null {
        if (dateDS === null || dateDS === undefined || dateDS === '') {
            return null;
        }
        let parsed: Date;
        if (Array.isArray(dateDS)) {
            const [y, m, d] = dateDS;
            if (y == null || m == null || d == null) {
                return null;
            }
            parsed = new Date(Number(y), Number(m) - 1, Number(d));
        }
        else {
            parsed = new Date(dateDS as string | number);
        }
        if (Number.isNaN(parsed.getTime())) {
            return null;
        }
        return this._startOfLocalDay(parsed);
    }

    /** Valeur brute renvoyée par le backend pour la date de début du stage. */
    private _rawDateDebutStage(stage: Stage): string | number | number[] | undefined | null {
        const s = stage as unknown as Record<string, unknown>;
        const v = s['dateDS'] ?? s['dateds'] ?? s['dateDs'];
        return v as string | number | number[] | undefined | null;
    }

    /** Formats dates coming from backend (could be arrays like [y,m,d]) to Date for DatePipe */
    formatDate(date: any): Date | string | null {
        if (!date) return null;
        if (Array.isArray(date)) {
            const [y, m, d] = date;
            return new Date(y, m - 1, d);
        }
        return date;
    }
}





