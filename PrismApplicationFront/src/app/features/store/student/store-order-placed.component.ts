import { Component, Inject, LOCALE_ID, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { formatDate } from '@angular/common';
import { isPlatformBrowser } from '@angular/common';
import { OrderResponse, PrismApiService } from '../../../services/prism-api.service';
import { normalizeOrderRow } from '../utils/store-order.util';
import { StoreActivityTrackerService } from '../store-activity-tracker.service';
import { AuthService } from '../../../services/auth.service';
import { storePortalPrefix } from '../utils/store-portal-path';

@Component({
  selector: 'app-store-order-placed-student',
  templateUrl: './store-order-placed.component.html',
  styleUrls: ['./store-order-placed.component.css'],
})
export class StoreOrderPlacedStudentComponent implements OnInit, OnDestroy {
  orderId: number | null = null;
  order: OrderResponse | null = null;
  stripeEnabled = false;
  orderLoading = true;
  payRedirecting = false;
  loadError = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private prismApi: PrismApiService,
    private storeActivityTrackerService: StoreActivityTrackerService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: object,
    @Inject(LOCALE_ID) private locale: string
  ) {}

  private storePrefix(): string {
    return storePortalPrefix(this.authService.getNormalizedRole());
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const idParam = this.route.snapshot.paramMap.get('orderId');
    const parsed = idParam ? Number.parseInt(idParam, 10) : NaN;
    if (!Number.isFinite(parsed) || parsed <= 0) {
      this.loadError = 'Invalid order number.';
      this.orderLoading = false;
      return;
    }
    this.orderId = parsed;
    this.storeActivityTrackerService.start(10000);

    this.prismApi.getStripeStatus().subscribe({
      next: (status: unknown) => {
        const s = status as { enabled?: boolean };
        this.stripeEnabled = !!s?.enabled;
      },
      error: () => {
        this.stripeEnabled = false;
      },
    });

    this.prismApi.getOrderById(parsed).subscribe({
      next: (row: unknown) => {
        this.order = normalizeOrderRow(row) ?? null;
        if (!this.order) {
          this.loadError = 'Invalid order data.';
        }
        this.orderLoading = false;
      },
      error: () => {
        this.order = null;
        this.loadError = '';
        this.orderLoading = false;
      },
    });
  }

  formatWhen(o: OrderResponse | null): string {
    if (!o?.createdAt) {
      return '—';
    }
    const d = new Date(o.createdAt);
    if (Number.isNaN(+d)) {
      return '—';
    }
    try {
      return formatDate(d, 'medium', this.locale);
    } catch {
      return d.toLocaleString();
    }
  }

  payNow(): void {
    if (!this.order || this.order.status !== 'PENDING' || this.order.paymentMethod !== 'STRIPE' || !this.stripeEnabled) {
      return;
    }
    this.payRedirecting = true;
    this.prismApi.createStripeCheckoutSession({ orderId: this.order.id }).subscribe({
      next: (response: { url?: string }) => {
        if (response.url) {
          window.location.href = response.url;
          return;
        }
        this.payRedirecting = false;
      },
      error: () => {
        this.payRedirecting = false;
      },
    });
  }

  payLater(): void {
    const p = this.storePrefix();
    void this.router.navigate([p, 'store'], {
      queryParams: { orderPlaced: this.orderId },
    });
  }

  goToPurchases(): void {
    const p = this.storePrefix();
    void this.router.navigate([p, 'store', 'orders']);
  }

  goToMarketplace(): void {
    const p = this.storePrefix();
    void this.router.navigate([p, 'store']);
  }

  statusChipClass(status: OrderResponse['status'] | undefined): string {
    switch (status) {
      case 'PAID':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800';
      case 'PENDING':
        return 'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800';
      default:
        return 'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
    }
  }

  ngOnDestroy(): void {
    this.storeActivityTrackerService.stop();
  }
}
