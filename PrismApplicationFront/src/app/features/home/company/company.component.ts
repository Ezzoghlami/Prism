// src/app/features/home/company/company.component.ts
import { ChangeDetectorRef, Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthService } from '../../../services/auth.service';
import { CandidatureEntrepriseService, CandidatureEntrepriseListItem } from '../../internship/services/candidature-entreprise.service';
import { ChartConfiguration, ChartData } from 'chart.js';

@Component({
  selector: 'app-company-dashboard',
  templateUrl: './company.component.html',
  styleUrls: ['./company.component.css']
})
export class CompanyComponent implements OnInit {

  /** Chart.js touches the canvas immediately; avoid instantiating charts during SSR/prerender. */
  isBrowser = false;

  companyName = '';
  loading = true;
  years: number[] = [2024, 2025, 2026];
  selectedYear: number = new Date().getFullYear();
  showYearDropdown = false;
  allCandidatures: CandidatureEntrepriseListItem[] = [];

  kpis = [
    { label: 'Candidatures Totales', value: '0', icon: 'users', color: 'indigo'  },
    { label: 'En Attente',           value: '0', icon: 'clock', color: 'amber'   },
    { label: 'Acceptées',            value: '0', icon: 'check', color: 'emerald' },
    { label: 'Refusées',             value: '0', icon: 'file',  color: 'rose'    },
  ];

  modules = [
    { title: 'Publier une offre',  desc: 'Diffusez vos opportunités et recrutez les meilleurs talents.',        icon: 'file',  link: '/company/internship/lancer'  },
    { title: 'Gérer Candidatures', desc: 'Examinez les dossiers et répondez aux postulants en temps réel.',     icon: 'users', link: '/company/internship/gestion' },
    { title: 'Mes Stages',         desc: 'Consultez et modifiez l\'ensemble de vos offres de stage publiées.',  icon: 'book',  link: '/company/internship/liste'   },
  ];

  public lineChartLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
  public lineChartData: ChartData<'line'> = {
    labels: this.lineChartLabels,
    datasets: [
      { data: new Array(12).fill(0), label: 'Total',      borderColor: '#6366F1', backgroundColor: 'rgba(99,102,241,0.1)', fill: true,  tension: 0.4, borderWidth: 2.5, pointRadius: 4 },
      { data: new Array(12).fill(0), label: 'Acceptées',  borderColor: '#10B981', backgroundColor: 'transparent',           fill: false, tension: 0.4, borderWidth: 2,   pointRadius: 3 },
      { data: new Array(12).fill(0), label: 'Refusées',   borderColor: '#F43F5E', backgroundColor: 'transparent',           fill: false, tension: 0.4, borderWidth: 2,   pointRadius: 3 },
      { data: new Array(12).fill(0), label: 'En Attente', borderColor: '#F59E0B', backgroundColor: 'transparent',           fill: false, tension: 0.4, borderWidth: 2,   pointRadius: 3 }
    ]
  };

  public lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { font: { family: 'Outfit', weight: 600 }, boxWidth: 12, padding: 20 }
      },
      tooltip: {
        backgroundColor: 'rgba(15,23,42,0.9)',
        padding: 12,
        cornerRadius: 12,
        titleFont: { family: 'Outfit', weight: 800 },
        bodyFont:  { family: 'Outfit' }
      }
    },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(226,232,240,0.5)' }, ticks: { font: { family: 'Outfit' } } },
      x: { grid: { display: false },                                     ticks: { font: { family: 'Outfit' } } }
    }
  };

  constructor(
    private authService: AuthService,
    private candidatureService: CandidatureEntrepriseService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    const session = this.authService.getUser();
    this.companyName = session?.company?.name || session?.nom || 'Votre Entreprise';

    // ✅ Récupération dynamique de l'ID entreprise (identique aux autres composants qui marchent)
    const entrepriseId = session?.id || session?.company?.id || session?.companyId;

    if (!entrepriseId) {
      console.warn("Aucun ID entreprise trouvé dans la session.");
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    console.log('Fetching candidatures for Entreprise ID:', entrepriseId);
    this.candidatureService.getCandidaturesByEntreprise(entrepriseId).subscribe({
      next: (candidatures: any[]) => {
        console.log('Candidatures fetched:', candidatures.length, candidatures);
        this.allCandidatures = candidatures.map((c: any) => ({
          idCanS:     c.idCanS,
          dateCanS:   c.dateCanS,
          titreStage: c.titreStage ?? '—',
          statusS:    c.statusS || 'EN_ATTENTE'
        }));
        this.updateStats();
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        console.error('Error fetching candidatures:', err);
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  setYear(year: number): void {
    this.selectedYear = year;
    this.showYearDropdown = false;
    this.updateStats();
    this.cdr.markForCheck();
  }

  private updateStats(): void {
    // Filtre strict par année avec parsing robuste
    const filtered = this.allCandidatures.filter(c => {
      const d = this.parseSafeDate(c.dateCanS);
      return d && d.getFullYear() === this.selectedYear;
    });

    const total    = filtered.length;
    const accepted = filtered.filter(c => c.statusS === 'ACCEPTEE' || c.statusS === 'APPROUVE').length;
    const rejected = filtered.filter(c => c.statusS === 'REFUSEE').length;
    const pending  = total - accepted - rejected;

    // Nouveau tableau pour forcer la détection de changements Angular
    this.kpis = [
      { ...this.kpis[0], value: total.toString()    },
      { ...this.kpis[1], value: pending.toString()  },
      { ...this.kpis[2], value: accepted.toString() },
      { ...this.kpis[3], value: rejected.toString() },
    ];

    // Calcul mensuel
    const monthlyTotal    = new Array(12).fill(0);
    const monthlyAccepted = new Array(12).fill(0);
    const monthlyRejected = new Array(12).fill(0);
    const monthlyPending  = new Array(12).fill(0);

    filtered.forEach(c => {
      const d = this.parseSafeDate(c.dateCanS);
      if (d) {
        const month = d.getMonth();
        monthlyTotal[month]++;
        if (c.statusS === 'ACCEPTEE' || c.statusS === 'APPROUVE') monthlyAccepted[month]++;
        else if (c.statusS === 'REFUSEE') monthlyRejected[month]++;
        else monthlyPending[month]++;
      }
    });

    // Nouvel objet pour déclencher la mise à jour du graphique
    this.lineChartData = {
      labels: [...this.lineChartLabels],
      datasets: [
        { ...this.lineChartData.datasets[0], data: [...monthlyTotal]    },
        { ...this.lineChartData.datasets[1], data: [...monthlyAccepted] },
        { ...this.lineChartData.datasets[2], data: [...monthlyRejected] },
        { ...this.lineChartData.datasets[3], data: [...monthlyPending]  }
      ]
    };
  }

  /**
   * Parse robuste des dates (supporte ISO string, timestamp et format tableau Jackson)
   */
  private parseSafeDate(date: any): Date | null {
    if (!date) return null;
    if (date instanceof Date) return date;
    if (Array.isArray(date) && date.length >= 3) {
      // Jackson format: [year, month, day, hour, min, sec]
      return new Date(date[0], date[1] - 1, date[2]);
    }
    const d = new Date(date);
    return isNaN(d.getTime()) ? null : d;
  }
}