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
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit, OnDestroy {
    /** Avoid Chart.js during SSR/prerender (canvas APIs are not implemented on the server). */
    isBrowser = false;

    data: any = null;
    loading: boolean = true;
    selectedYear: number = new Date().getFullYear();
    years: number[] = [2024, 2025, 2026];

    // Chart.js Configuration
    public doughnutChartData: ChartData<'doughnut'> = {
        labels: ['Acceptées', 'Refusées', 'En attente'],
        datasets: [{ 
            data: [0, 0, 0], 
            backgroundColor: ['#10B981', '#F43F5E', '#6366F1'],
            borderWidth: 0,
            hoverOffset: 4
        }]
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
                    font: { family: 'Outfit', size: 10, weight: 800 },
                    padding: 30,
                    color: '#64748b'
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                padding: 12,
                titleFont: { family: 'Outfit', size: 13, weight: 800 },
                bodyFont: { family: 'Outfit', size: 12 },
                cornerRadius: 12
            }
        },
        cutout: '82%',
        animation: { duration: 2000, easing: 'easeOutQuart' }
    };

    public barChartData: ChartData<'bar'> = {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
        datasets: [{ 
            data: Array(12).fill(0), 
            label: 'Demandes', 
            backgroundColor: '#6366F1', 
            borderRadius: 12,
            hoverBackgroundColor: '#4f46e5'
        }]
    };
    public barChartOptions: ChartConfiguration<'bar'>['options'] = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                padding: 12,
                titleFont: { family: 'Outfit', size: 13, weight: 800 },
                bodyFont: { family: 'Outfit', size: 12 },
                cornerRadius: 12
            }
        },
        scales: {
            y: { 
                beginAtZero: true,
                border: { display: false },
                grid: { color: 'rgba(226, 232, 240, 0.5)' },
                ticks: { font: { family: 'Outfit', weight: 600 }, color: '#94a3b8' }
            },
            x: { 
                border: { display: false },
                grid: { display: false },
                ticks: { font: { family: 'Outfit', weight: 600 }, color: '#94a3b8' }
            }
        }
    };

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

    private _refreshData(): void {
        this.loading = true;
        const profId = this._authService.getCurrentUserNumericId();
        if (profId) {
            this._analyticsService.getTeacherData(profId, this.selectedYear).subscribe();
        } else {
            this.loading = false;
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

        this.doughnutChartData = {
            ...this.doughnutChartData,
            datasets: [{
                ...this.doughnutChartData.datasets[0],
                data: [totals.accepted || 0, totals.refused || 0, totals.pending || 0]
            }]
        };

        this.barChartData = {
            ...this.barChartData,
            datasets: [{
                ...this.barChartData.datasets[0],
                data: this.data.candidatures?.series[0]?.data || Array(12).fill(0)
            }]
        };
    }
}




