import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    Inject,
    OnDestroy,
    OnInit,
    PLATFORM_ID,
    ViewEncapsulation
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { filter, take, takeUntil } from 'rxjs/operators';
import { AnalyticsService } from '../../dashboards/analytics/analytics.service';
import { AuthService } from '../../../../services/auth.service';
import { ChartConfiguration, ChartData } from 'chart.js';

@Component({
    selector: 'app-dashboard-entreprise',
    templateUrl: './dashboard-entreprise.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardEntrepriseComponent implements OnInit, OnDestroy {
    /** Avoid Chart.js during SSR/prerender (canvas APIs are not implemented on the server). */
    isBrowser = false;

    data: any = null;
    loading: boolean = true;
    
    months: any[] = [
        { name: 'Janvier', value: 1 }, { name: 'Février', value: 2 }, { name: 'Mars', value: 3 },
        { name: 'Avril', value: 4 }, { name: 'Mai', value: 5 }, { name: 'Juin', value: 6 },
        { name: 'Juillet', value: 7 }, { name: 'Août', value: 8 }, { name: 'Septembre', value: 9 },
        { name: 'Octobre', value: 10 }, { name: 'Novembre', value: 11 }, { name: 'Décembre', value: 12 }
    ];
    years: number[] = [2024, 2025, 2026];
    
    selectedYear: number = new Date().getFullYear();
    selectedMonth: number = new Date().getMonth() + 1;

    // Chart.js Configuration
    public dailyChartData: ChartData<'line'> = {
        labels: [],
        datasets: [{
            data: [],
            label: 'Candidatures',
            fill: true,
            tension: 0.4,
            borderColor: '#0EA5E9',
            backgroundColor: 'rgba(14, 165, 233, 0.1)',
            pointBackgroundColor: '#0EA5E9'
        }]
    };
    public dailyChartOptions: ChartConfiguration<'line'>['options'] = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            y: { beginAtZero: true },
            x: { grid: { display: false } }
        }
    };

    public doughnutChartData: ChartData<'doughnut'> = {
        labels: ['Acceptées', 'Refusées', 'En attente'],
        datasets: [{ data: [0, 0, 0], backgroundColor: ['#10B981', '#F43F5E', '#F59E0B'] }]
    };
    public doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
            legend: { 
                position: 'bottom',
                labels: {
                    usePointStyle: true,
                    boxWidth: 8,
                    padding: 20,
                    font: { family: 'Inter', size: 12, weight: 500 }
                }
            } 
        },
        cutout: '80%',
        animation: {
            animateScale: true,
            animateRotate: true
        }
    };

    public doughnutChartPlugins = [{
        id: 'textCenter',
        beforeDraw(chart: any) {
            const { width, height, ctx } = chart;
            ctx.restore();
            
            // Get total value from datasets
            const dataset = chart.data.datasets[0];
            const total = dataset.data.reduce((a: number, b: number) => a + b, 0);

            // Font setting for total number
            const fontSize = (height / 110).toFixed(2);
            ctx.font = `900 ${fontSize}em Inter, sans-serif`;
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#0f172a'; // slate-900

            // Draw total number
            const text = total.toString();
            const textX = Math.round((width - ctx.measureText(text).width) / 2);
            const textY = height / 2 - 20; // Shift up to balance the subtitle
            ctx.fillText(text, textX, textY);
            
            // Draw subtitle
            ctx.font = `600 ${(Number(fontSize)*0.25).toFixed(2)}em Inter, sans-serif`;
            ctx.fillStyle = '#64748b'; // slate-500
            const subtitle = 'Candidatures';
            const subX = Math.round((width - ctx.measureText(subtitle).width) / 2);
            ctx.fillText(subtitle, subX, textY + 35); // 35px fixed distance below the number

            ctx.save();
        }
    }];

    private _unsubscribeAll: Subject<any> = new Subject<any>();

    constructor(
        private _analyticsService: AnalyticsService,
        private _authService: AuthService,
        private _router: Router,
        private _changeDetectorRef: ChangeDetectorRef,
        @Inject(PLATFORM_ID) private _platformId: object
    ) {
        this.isBrowser = isPlatformBrowser(this._platformId);
    }

    ngOnInit(): void {
        this._analyticsService.data$
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe((data) => {
                if (!data) return;
                this.data = this._enrichData(data);
                this._prepareChartData();
                this.loading = false;
                this._changeDetectorRef.markForCheck();
            });

        this._refreshData();
    }

    setYear(year: number): void {
        this.selectedYear = year;
        this._refreshData();
    }

    setMonth(month: number): void {
        this.selectedMonth = month;
        this._refreshData();
    }

    private _refreshData(): void {
        this.loading = true;
        
        const entrepriseId = this._authService.getUser()?.id;
        
        if (entrepriseId) {
            this._analyticsService.getEntrepriseData(entrepriseId, this.selectedYear, this.selectedMonth).subscribe({
                error: (err) => {
                    console.error("Erreur de chargement des statistiques", err);
                    this.loading = false;
                    this._changeDetectorRef.markForCheck();
                }
            });
        }
    }

    private _enrichData(data: any): any {
        const total = data.totals?.applied || 0;
        return {
            ...data,
            percentages: {
                accepted: total > 0 ? (data.totals.accepted / total) * 100 : 0,
                refused: total > 0 ? (data.totals.refused / total) * 100 : 0,
                pending: total > 0 ? (data.totals.pending / total) * 100 : 0
            }
        };
    }

    ngOnDestroy(): void {
        this._unsubscribeAll.next(null);
        this._unsubscribeAll.complete();
    }

    private _prepareChartData(): void {
        if (!this.data || !this.data.totals) return;
        const totals = this.data.totals;

        // Daily Chart
        this.dailyChartData = {
            labels: this.data.candidatures?.labels || [],
            datasets: [{
                ...this.dailyChartData.datasets[0],
                data: this.data.candidatures?.series[0]?.data || []
            }]
        };

        // Segmentation Chart
        this.doughnutChartData = {
            ...this.doughnutChartData,
            datasets: [{
                ...this.doughnutChartData.datasets[0],
                data: [totals.accepted || 0, totals.refused || 0, totals.pending || 0]
            }]
        };
    }
}






