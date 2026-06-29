import { Component, AfterViewInit, ViewChild, ElementRef, Inject, PLATFORM_ID, OnInit } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Chart from 'chart.js/auto';
import { AnalyticsService } from '../dashboards/analytics/analytics.service';

@Component({
  selector: 'app-internship-student',
  templateUrl: './internship.component.html',
  styleUrls: ['./internship.component.css']
})
export class InternshipStudentComponent implements AfterViewInit, OnInit {
  @ViewChild('appsChart') appsChartCanvas!: ElementRef;

  chart: any;
  analyticsData: any = null;

  stats = [
    { label: 'Total Applications', value: '0', icon: 'send' },
    { label: 'Accepted', value: '0', icon: 'trending-up' },
    { label: 'Pending', value: '0', icon: 'upload' }
  ];

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private _analyticsService: AnalyticsService
  ) { }

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics() {
    this._analyticsService.getData().subscribe({
      next: (data) => {
        if (data) {
          this.analyticsData = data;
          this.updateStats(data);
          if (this.chart) {
            this.updateChart(data);
          }
        }
      },
      error: (err) => console.error('Error loading analytics', err)
    });
  }

  updateStats(data: any) {
    const totals = data.totals || {};
    this.stats = [
      { label: 'Total Applications', value: (totals.applied || 0).toString(), icon: 'send' },
      { label: 'Accepted', value: (totals.accepted || 0).toString(), icon: 'trending-up' },
      { label: 'Pending', value: (totals.pending || 0).toString(), icon: 'upload' }
    ];
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.initChart();
    }
  }

  initChart() {
    const ctx = this.appsChartCanvas.nativeElement.getContext('2d');
    
    this.chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Acceptées', 'Refusées', 'En attente'],
        datasets: [{
          data: [0, 0, 0],
          backgroundColor: ['#10B981', '#F43F5E', '#6366F1'],
          borderWidth: 0,
          borderColor: 'transparent',
          borderRadius: 20,
          spacing: 0,
          hoverOffset: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '85%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 25,
              font: { family: 'Outfit', size: 12, weight: 600 }
            }
          }
        },
        animation: {
          duration: 1500,
          easing: 'easeOutQuart'
        }
      }
    });

    if (this.analyticsData) {
      this.updateChart(this.analyticsData);
    }
  }

  updateChart(data: any) {
    if (!this.chart || !data.totals) return;

    const totals = data.totals;
    const hasData = (totals.applied || 0) > 0;

    if (hasData) {
      this.chart.data.datasets[0].data = [
        totals.accepted || 0,
        totals.refused || 0,
        totals.pending || 0
      ];
      // Reset colors in case they were changed for empty state
      this.chart.data.datasets[0].backgroundColor = ['#10B981', '#F43F5E', '#6366F1'];
    } else {
      this.chart.data.datasets[0].data = [0, 0, 1];
      this.chart.data.datasets[0].backgroundColor = ['#f1f5f9', '#f1f5f9', '#f1f5f9'];
    }
    this.chart.update();
  }
}





