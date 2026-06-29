import { Component, Inject, LOCALE_ID, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { formatDate } from '@angular/common';
import { OrderResponse, PrismApiService } from '../../../services/prism-api.service';
import { isPlatformBrowser } from '@angular/common';
import { normalizeOrdersPayload } from '../utils/store-order.util';
import { StoreActivityTrackerService } from '../store-activity-tracker.service';
import { AuthService } from '../../../services/auth.service';
import { storePortalPrefix } from '../utils/store-portal-path';

@Component({
  selector: 'app-store-purchases-student',
  templateUrl: './store-purchases.component.html',
  styleUrls: ['./store-purchases.component.css'],
})
export class StorePurchasesStudentComponent implements OnInit, OnDestroy {
  orders: OrderResponse[] = [];
  ordersLoading = true;
  purchaseSearch = '';
  purchaseStatusFilter: 'ALL' | 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED' = 'ALL';
  orderDetailsOpen: Record<number, boolean> = {};
  stripeStatusText = '';
  paymentMessage = '';
  paymentError = '';
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private prismApi: PrismApiService,
    private storeActivityTrackerService: StoreActivityTrackerService,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: object,
    @Inject(LOCALE_ID) private locale: string
  ) {}

  /** `/student/store` or `/prof/store` for back link. */
  get marketplaceLink(): string[] {
    const prefix = storePortalPrefix(this.authService.getNormalizedRole());
    return [prefix, 'store'];
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.refreshOrders();
    this.storeActivityTrackerService.start(10000);

    this.prismApi.getStripeStatus().subscribe({
      next: (status: unknown) => {
        const s = status as { enabled?: boolean };
        this.stripeStatusText = s?.enabled ? 'Stripe enabled' : 'Stripe disabled';
      },
      error: () => {
        this.stripeStatusText = 'Stripe status unavailable';
      },
    });

    this.refreshTimer = setInterval(() => {
      if (this.orders.some((o) => o.status === 'PENDING')) {
        this.refreshOrders();
      }
    }, 20000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
    this.storeActivityTrackerService.stop();
  }

  refreshOrders(): void {
    this.ordersLoading = true;
    this.prismApi.getMyOrders().subscribe({
      next: (rows: unknown) => {
        const normalized = normalizeOrdersPayload(rows);
        this.orders = normalized.sort((a, b) => {
          const ta = new Date(a.createdAt).getTime();
          const tb = new Date(b.createdAt).getTime();
          const sa = Number.isFinite(ta) ? ta : 0;
          const sb = Number.isFinite(tb) ? tb : 0;
          return sb - sa;
        });
        this.ordersLoading = false;
      },
      error: () => {
        this.orders = [];
        this.ordersLoading = false;
      },
    });
  }

  trackByOrderId(_index: number, order: OrderResponse): number {
    return order.id;
  }

  formatOrderWhen(order: OrderResponse): string {
    if (!order.createdAt) {
      return '—';
    }
    const d = new Date(order.createdAt);
    if (Number.isNaN(+d)) {
      return '—';
    }
    try {
      return formatDate(d, 'short', this.locale);
    } catch {
      return d.toLocaleString();
    }
  }

  statusBadgeClass(status: OrderResponse['status']): string {
    switch (status) {
      case 'PAID':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'PENDING':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'CANCELLED':
      case 'REFUNDED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  }

  payWithStripe(order: OrderResponse): void {
    if (order.paymentMethod !== 'STRIPE') {
      this.paymentError = 'This order is not configured for Stripe payment.';
      return;
    }
    this.paymentMessage = '';
    this.paymentError = '';
    this.prismApi.createStripeCheckoutSession({ orderId: order.id }).subscribe({
      next: (response: { url?: string }) => {
        if (response.url) {
          window.location.href = response.url;
          return;
        }
        this.paymentError = 'Stripe URL missing.';
      },
      error: (err: { error?: { message?: string; error?: string } }) => {
        this.paymentError =
          err?.error?.message ?? err?.error?.error ?? 'Unable to create Stripe checkout session.';
      },
    });
  }

  simulatePayment(order: OrderResponse, success: boolean): void {
    this.paymentMessage = '';
    this.paymentError = '';
    this.prismApi.simulatePayment({ orderId: order.id, success }).subscribe({
      next: () => {
        this.paymentMessage = `Order #${order.id} simulated as ${success ? 'PAID' : 'FAILED'}.`;
        this.refreshOrders();
      },
      error: () => {
        this.paymentError = 'Simulation failed.';
      },
    });
  }

  downloadInvoice(order: OrderResponse): void {
    this.prismApi.getOrderInvoice(order.id, 'attachment').subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-order-${order.id}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.paymentError = 'Invoice download failed.';
      },
    });
  }

  get filteredOrders(): OrderResponse[] {
    const search = this.purchaseSearch.trim().toLowerCase();
    return this.orders.filter((o) => {
      const byStatus = this.purchaseStatusFilter === 'ALL' || o.status === this.purchaseStatusFilter;
      const bySearch =
        !search ||
        String(o.id).includes(search) ||
        (o.city ?? '').toLowerCase().includes(search) ||
        (o.email ?? '').toLowerCase().includes(search);
      return byStatus && bySearch;
    });
  }

  get totalSpent(): number {
    return this.orders.filter((o) => o.status === 'PAID').reduce((acc, o) => acc + (o.total ?? 0), 0);
  }

  get paidOrdersCount(): number {
    return this.orders.filter((o) => o.status === 'PAID').length;
  }

  toggleOrderDetails(orderId: number): void {
    this.orderDetailsOpen[orderId] = !this.orderDetailsOpen[orderId];
  }
}
