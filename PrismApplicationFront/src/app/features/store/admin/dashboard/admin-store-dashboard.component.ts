import { AfterViewInit, Component, ElementRef, Inject, OnDestroy, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { AdminStoreAnalyticsResponse, AnalyticsOnlineClient, StoreAnalyticsSnapshot } from '../../../../services/prism-api.service';
import { AdminStoreApiService } from '../admin-store-api.service';
import { API_CONFIG } from '../../../../config/api.config';

Chart.register(...registerables);

type DashboardPreset = '1d' | '7d' | '30d' | '90d' | 'yesterday' | 'custom';

@Component({
  selector: 'app-admin-store-dashboard',
  templateUrl: './admin-store-dashboard.component.html',
  styleUrls: ['./admin-store-dashboard.component.css'],
})
export class AdminStoreDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('visitorsChart') visitorsChart?: ElementRef<HTMLCanvasElement>;
  @ViewChild('salesChart') salesChart?: ElementRef<HTMLCanvasElement>;

  loading = true;
  overviewLoading = true;
  timelineLoading = true;
  error = '';
  days = 30;
  preset: DashboardPreset = '7d';
  fromDate = '';
  toDate = '';

  overview: AdminStoreAnalyticsResponse | null = null;
  analytics: StoreAnalyticsSnapshot | null = null;

  liveOnlineCount = 0;
  liveOnlineClients: AnalyticsOnlineClient[] = [];
  wsState: 'CONNECTING' | 'LIVE' | 'RECONNECTING' | 'OFFLINE' = 'OFFLINE';
  realtimeUpdatedAt: Date | null = null;
  dashboardUpdatedAt: Date | null = null;

  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;
  private reconnectAttempts = 0;
  private visitorsChartRef: Chart | null = null;
  private salesChartRef: Chart | null = null;
  private overviewRequestId = 0;
  private analyticsRequestId = 0;
  private renderRetry = 0;
  private lastVisitorsKey = '';
  private lastSalesKey = '';

  constructor(
    private adminApi: AdminStoreApiService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.applyQuickPreset('7d');
    this.connectRealtime();
  }

  ngAfterViewInit(): void {
    this.renderCharts();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    this.ws?.close(1000, 'component destroyed');
    this.destroyCharts();
  }

  loadOverview(): void {
    this.overviewLoading = true;
    this.loading = true;
    this.error = '';
    const requestId = ++this.overviewRequestId;
    this.adminApi.getDashboard(this.days).subscribe({
      next: (res) => {
        if (requestId !== this.overviewRequestId) {
          return;
        }
        this.overview = res;
        this.liveOnlineCount = res.onlineClientsNow ?? res.customersOnlineNow ?? 0;
        this.liveOnlineClients = res.onlineClientsList ?? [];
        this.dashboardUpdatedAt = new Date();
        this.overviewLoading = false;
        this.loading = this.overviewLoading || this.timelineLoading;
      },
      error: () => {
        if (requestId !== this.overviewRequestId) {
          return;
        }
        this.error = 'Unable to load dashboard analytics.';
        this.overviewLoading = false;
        this.loading = this.overviewLoading || this.timelineLoading;
      },
    });
  }

  applyQuickPreset(preset: Exclude<DashboardPreset, 'custom'>): void {
    this.preset = preset;
    const today = this.formatDate(new Date());

    if (preset === '1d') {
      this.fromDate = today;
      this.toDate = today;
      this.days = 1;
      this.loadOverview();
      this.loadTodayAnalytics();
      return;
    }

    if (preset === 'yesterday') {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      const yesterday = this.formatDate(y);
      this.fromDate = yesterday;
      this.toDate = yesterday;
      this.days = 1;
      this.loadOverview();
      this.loadRangeAnalytics(yesterday, yesterday);
      return;
    }

    const rangeDays = Number(preset.replace('d', ''));
    const from = new Date();
    from.setDate(from.getDate() - (rangeDays - 1));
    this.fromDate = this.formatDate(from);
    this.toDate = today;
    this.days = rangeDays;
    this.loadOverview();
    this.loadRangeAnalytics(this.fromDate, this.toDate);
  }

  applyCustomRange(): void {
    if (!this.fromDate || !this.toDate) {
      this.error = 'Please select both start and end dates.';
      return;
    }
    if (this.fromDate > this.toDate) {
      this.error = '"From" date cannot be after "To" date.';
      return;
    }
    this.error = '';
    this.preset = 'custom';
    this.loadRangeAnalytics(this.fromDate, this.toDate);
  }

  isPresetActive(p: DashboardPreset): boolean {
    return this.preset === p;
  }

  trackByClient(_: number, client: AnalyticsOnlineClient): string {
    return `${client.userId}-${client.lastSeenAt}`;
  }

  get wsStateLabel(): string {
    switch (this.wsState) {
      case 'LIVE':
        return 'Live';
      case 'CONNECTING':
        return 'Connecting';
      case 'RECONNECTING':
        return 'Reconnecting';
      default:
        return 'Offline';
    }
  }

  get wsStateClass(): string {
    switch (this.wsState) {
      case 'LIVE':
        return 'state-live';
      case 'CONNECTING':
      case 'RECONNECTING':
        return 'state-reconnecting';
      default:
        return 'state-offline';
    }
  }

  hasTimeline(rows: Array<{ value: number }> | null | undefined): boolean {
    return !!rows?.length;
  }

  toBarWidth(value: number, max: number): string {
    if (max <= 0) {
      return '0%';
    }
    return `${Math.max(4, Math.round((value / max) * 100))}%`;
  }

  private loadTodayAnalytics(): void {
    this.timelineLoading = true;
    this.loading = this.overviewLoading || this.timelineLoading;
    const requestId = ++this.analyticsRequestId;
    this.adminApi.getAnalyticsToday().subscribe({
      next: (snapshot) => {
        if (requestId !== this.analyticsRequestId) {
          return;
        }
        this.analytics = snapshot;
        this.dashboardUpdatedAt = new Date();
        this.timelineLoading = false;
        this.loading = this.overviewLoading || this.timelineLoading;
        this.queueChartRender();
      },
      error: () => {
        if (requestId !== this.analyticsRequestId) {
          return;
        }
        this.analytics = null;
        this.timelineLoading = false;
        this.loading = this.overviewLoading || this.timelineLoading;
      },
    });
  }

  private loadRangeAnalytics(from: string, to: string): void {
    this.timelineLoading = true;
    this.loading = this.overviewLoading || this.timelineLoading;
    const requestId = ++this.analyticsRequestId;
    this.adminApi.getAnalyticsRange(from, to).subscribe({
      next: (snapshot) => {
        if (requestId !== this.analyticsRequestId) {
          return;
        }
        this.analytics = snapshot;
        this.dashboardUpdatedAt = new Date();
        this.timelineLoading = false;
        this.loading = this.overviewLoading || this.timelineLoading;
        this.queueChartRender();
      },
      error: () => {
        if (requestId !== this.analyticsRequestId) {
          return;
        }
        this.analytics = null;
        this.timelineLoading = false;
        this.loading = this.overviewLoading || this.timelineLoading;
      },
    });
  }

  private connectRealtime(): void {
    if (this.destroyed) {
      return;
    }
    this.wsState = this.reconnectAttempts > 0 ? 'RECONNECTING' : 'CONNECTING';
    const wsBase = API_CONFIG.baseUrl.replace(/^http/, 'ws');
    this.ws = new WebSocket(`${wsBase}/ws-store-analytics-live`);
    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.wsState = 'LIVE';
    };
    this.ws.onmessage = (event) => this.applyRealtimePayload(String(event.data ?? ''));
    this.ws.onclose = () => {
      if (this.destroyed) {
        this.wsState = 'OFFLINE';
        return;
      }
      this.wsState = 'RECONNECTING';
      const backoffMs = Math.min(30000, 2000 * Math.max(1, ++this.reconnectAttempts));
      this.reconnectTimer = setTimeout(() => this.connectRealtime(), backoffMs);
    };
    this.ws.onerror = () => {
      this.wsState = 'OFFLINE';
      this.ws?.close();
    };
  }

  private applyRealtimePayload(raw: string): void {
    try {
      const payload = JSON.parse(raw) as { onlineClientsNow?: number; onlineClientsList?: AnalyticsOnlineClient[] };
      this.liveOnlineCount = payload.onlineClientsNow ?? this.liveOnlineCount;
      this.liveOnlineClients = payload.onlineClientsList ?? this.liveOnlineClients;
      this.realtimeUpdatedAt = new Date();
    } catch {
      return;
    }
  }

  private renderCharts(): void {
    if (!isPlatformBrowser(this.platformId) || !this.analytics) {
      return;
    }
    const visitorsReady = !!this.visitorsChart?.nativeElement;
    const salesReady = !!this.salesChart?.nativeElement;
    if ((!visitorsReady || !salesReady) && this.renderRetry < 5) {
      this.renderRetry += 1;
      this.queueChartRender();
      return;
    }
    this.renderRetry = 0;
    this.renderVisitorsChart(this.analytics);
    this.renderSalesChart(this.analytics);
  }

  private renderVisitorsChart(snapshot: StoreAnalyticsSnapshot): void {
    const canvas = this.visitorsChart?.nativeElement;
    if (!canvas) {
      return;
    }
    const labels = snapshot.liveVisitorsTimeline.map((r) => r.label);
    const values = snapshot.liveVisitorsTimeline.map((r) => Number(r.value || 0));
    const key = JSON.stringify([labels, values]);
    if (this.lastVisitorsKey === key && this.visitorsChartRef) {
      return;
    }
    this.lastVisitorsKey = key;
    this.visitorsChartRef?.destroy();
    const cfg: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Visitors',
            data: values,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79,70,229,0.18)',
            tension: 0.25,
            fill: true,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${Math.round(Number(ctx.raw || 0))} visitors`,
            },
          },
        },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 } },
        },
      },
    };
    this.visitorsChartRef = new Chart(canvas, cfg);
  }

  private renderSalesChart(snapshot: StoreAnalyticsSnapshot): void {
    const canvas = this.salesChart?.nativeElement;
    if (!canvas) {
      return;
    }
    const labels = snapshot.salesTimeline.map((r) => r.label);
    const values = snapshot.salesTimeline.map((r) => Number(r.value || 0));
    const key = JSON.stringify([labels, values]);
    if (this.lastSalesKey === key && this.salesChartRef) {
      return;
    }
    this.lastSalesKey = key;
    this.salesChartRef?.destroy();
    const cfg: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Revenue',
            data: values,
            borderColor: '#059669',
            backgroundColor: 'rgba(5,150,105,0.18)',
            tension: 0.25,
            fill: true,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${Number(ctx.raw || 0).toFixed(2)} TND`,
            },
          },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    };
    this.salesChartRef = new Chart(canvas, cfg);
  }

  private destroyCharts(): void {
    this.visitorsChartRef?.destroy();
    this.salesChartRef?.destroy();
    this.visitorsChartRef = null;
    this.salesChartRef = null;
  }

  private queueChartRender(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    setTimeout(() => this.renderCharts(), 0);
  }

  private formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
