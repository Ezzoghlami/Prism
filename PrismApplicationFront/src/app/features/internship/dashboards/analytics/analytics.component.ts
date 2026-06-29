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
import { AnalyticsService } from './analytics.service';
import { Subject } from 'rxjs';
import { take, takeUntil } from 'rxjs/operators';
import { AuthService } from '../../../../services/auth.service';
import { ChartConfiguration, ChartData } from 'chart.js';

@Component({
    selector: 'app-analytics',
    templateUrl: './analytics.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnalyticsComponent implements OnInit, OnDestroy {
    /** Avoid Chart.js during SSR/prerender (canvas APIs are not implemented on the server). */
    isBrowser = false;

    data: any;
    dataSegmentation: any;
    dataMonthly: any;
    years: number[] = [2024, 2025, 2026];
    selectedYearSegmentation: number = 2026;
    selectedYearMonthly: number = 2026;
    showSegmentationYearDropdown: boolean = false;
    showMonthlyYearDropdown: boolean = false;

    // Chart.js Data & Options
    public doughnutChartLabels: string[] = ['Acceptées', 'Refusées', 'En attente'];
    public doughnutChartData: ChartData<'doughnut'> = {
        labels: this.doughnutChartLabels,
        datasets: [{
            data: [0, 0, 0],
            backgroundColor: ['#10B981', '#F43F5E', '#6366F1'],
            hoverOffset: 0,
            borderRadius: 20,
            borderWidth: 0,
            borderColor: 'transparent',
            spacing: 0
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
                cornerRadius: 12,
                displayColors: true
            }
        },
        cutout: '82%',
        animation: {
            duration: 2000,
            easing: 'easeOutQuart'
        }
    };

    public lineChartData: ChartData<'line'> = {
        labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
        datasets: [{
            data: [],
            label: 'Postulations',
            fill: true,
            tension: 0.5,
            borderColor: '#6366F1',
            borderWidth: 4,
            pointBackgroundColor: '#ffffff',
            pointBorderColor: '#6366F1',
            pointBorderWidth: 3,
            pointRadius: 5,
            pointHoverRadius: 8,
            backgroundColor: 'rgba(99, 102, 241, 0.1)'
        }]
    };

    public lineChartOptions: ChartConfiguration<'line'>['options'] = {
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
        },
        interaction: {
            intersect: false,
            mode: 'index'
        }
    };

    private _unsubscribeAll: Subject<any> = new Subject<any>();

    constructor(
        private _analyticsService: AnalyticsService,
        private _authService: AuthService,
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
                this.data = data;
                this._changeDetectorRef.markForCheck();
            });

        this._analyticsService.getData().subscribe();
        this.setYearSegmentation(this.selectedYearSegmentation);
        this.setYearMonthly(this.selectedYearMonthly);
    }

    toggleSegmentationDropdown(): void {
        this.showSegmentationYearDropdown = !this.showSegmentationYearDropdown;
    }

    toggleMonthlyDropdown(): void {
        this.showMonthlyYearDropdown = !this.showMonthlyYearDropdown;
    }

    setYearSegmentation(year: number): void {
        this.selectedYearSegmentation = year;
        this.showSegmentationYearDropdown = false;
        
        const userId = this._authService.getCurrentUserNumericId();
        if (!userId) return;
        
        this._analyticsService.fetchStudentData(userId, year).subscribe((data) => {
            if (data && data.totals) {
                this.dataSegmentation = data;
                this.doughnutChartData = {
                    ...this.doughnutChartData,
                    datasets: [{
                        ...this.doughnutChartData.datasets[0],
                        data: [data.totals.accepted || 0, data.totals.refused || 0, data.totals.pending || 0]
                    }]
                };
                this._changeDetectorRef.markForCheck();
            }
        });
    }

    setYearMonthly(year: number): void {
        this.selectedYearMonthly = year;
        this.showMonthlyYearDropdown = false;

        const userId = this._authService.getCurrentUserNumericId();
        if (!userId) return;

        this._analyticsService.fetchStudentData(userId, year).subscribe((data) => {
            if (data && data.candidatures) {
                this.dataMonthly = data;
                this.lineChartData = {
                    ...this.lineChartData,
                    labels: data.candidatures.labels || this.lineChartData.labels,
                    datasets: [{
                        ...this.lineChartData.datasets[0],
                        data: data.candidatures.series[0]?.data || []
                    }]
                };
                this._changeDetectorRef.markForCheck();
            }
        });
    }

    ngOnDestroy(): void {
        this._unsubscribeAll.next(null);
        this._unsubscribeAll.complete();
    }
}
