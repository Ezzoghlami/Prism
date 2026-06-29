import {
  Component, OnInit, AfterViewInit,
  ViewChild, ElementRef, Inject, PLATFORM_ID
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Chart from 'chart.js/auto';
import { AdminStatsService, UserStats, DayRegistration } from '../../../services/admin-stats.service';

@Component({
  selector: 'app-home-admin',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeAdminComponent implements OnInit, AfterViewInit {
  @ViewChild('gpaChart') gpaChartCanvas!: ElementRef;

  statsGroups: any[] = [];
  recentActivities: any[] = [];
  chartLabels: string[] = [];
  chartData: number[] = [];
  chartReady = false;
  private chart: Chart | null = null;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private statsService: AdminStatsService
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.loadRecentUsers();
    this.loadChartData();
  }

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId) && this.chartReady) {
      this.initChart();
    }
  }

  loadStats(): void {
    this.statsService.getStats().subscribe({
      next: (stats: UserStats) => {
              console.log('STATS REÇUES:', stats); // 👈 ajoute ça

        this.statsGroups = [
          {
            label: 'Total Users',
            value: stats.totalUsers.toLocaleString(),
            icon: 'users',
            trend: `+${stats.active} active`
          },
          {
            label: 'Students',
            value: stats.totalStudents.toLocaleString(),
            icon: 'book-open',
            trend: `+${stats.totalStudents}`
          },
          {
            label: 'Pending Approvals',
            value: stats.pending.toLocaleString(),
            icon: 'file-text',
            trend: stats.pending > 0 ? `${stats.pending} waiting` : 'None'
          },
          {
            label: 'Teachers',
            value: stats.totalTeachers.toLocaleString(),
            icon: 'calendar',
            trend: `${stats.totalAdmins} admins`
          }
        ];
      },
      error: (err) => console.error('Stats error:', err)
    });
  }

  loadRecentUsers(): void {
    this.statsService.getRecentUsers().subscribe({
      next: (users: any[]) => {
        // Trier par dateCreation desc, prendre les 5 derniers
        const sorted = users
          .filter(u => u.dateCreation)
          .sort((a, b) =>
            new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime()
          )
          .slice(0, 5);

        this.recentActivities = sorted.map(u => ({
          type: this.mapRoleToType(u.role),
          title: `${u.prenom} ${u.nom} — ${u.role}`,
          time: this.timeAgo(new Date(u.dateCreation)),
          statut: u.statut
        }));
      },
      error: (err) => console.error('Recent users error:', err)
    });
  }

  loadChartData(): void {
    this.statsService.getRegistrationsPerDay().subscribe({
      next: (data: DayRegistration[]) => {
        // Garder les 7 derniers jours
        const last7 = data.slice(-7);
        this.chartLabels = last7.map(d => {
          const date = new Date(d.date);
          return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        });
        this.chartData = last7.map(d => d.count);
        this.chartReady = true;

        if (isPlatformBrowser(this.platformId)) {
          setTimeout(() => this.initChart(), 0);
        }
      },
      error: (err) => console.error('Chart data error:', err)
    });
  }

  initChart(): void {
    if (!this.gpaChartCanvas?.nativeElement) return;

    if (this.chart) {
      this.chart.destroy();
    }

    this.chart = new Chart(this.gpaChartCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: this.chartLabels,
        datasets: [{
          label: 'New Registrations',
          data: this.chartData,
          borderColor: '#4F46E5',
          backgroundColor: 'rgba(79,70,229,0.08)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#4F46E5',
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.parsed.y} registrations`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
            grid: { color: '#F3F4F6' }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
  }

  // ================= UTILS =================

  private mapRoleToType(role: string): string {
    switch (role) {
      case 'ETUDIANT':   return 'User';
      case 'ENSEIGNANT': return 'Teacher';
      case 'ADMIN':      return 'System';
      default:           return 'User';
    }
  }

  private timeAgo(date: Date): string {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60)   return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  }
}