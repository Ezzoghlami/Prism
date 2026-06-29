import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  AdminOrderLineResponse,
  AdminOrderListItemResponse,
  AdminOrderSummaryResponse,
  PaymentMethod,
} from '../../../../services/prism-api.service';
import { AdminStoreApiService } from '../admin-store-api.service';
import jsPDF from 'jspdf';
import { Subject } from 'rxjs';
import { finalize, switchMap, takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-admin-store-orders',
  templateUrl: './admin-store-orders.component.html',
  styleUrls: ['./admin-store-orders.component.css'],
})
export class AdminStoreOrdersComponent implements OnInit, OnDestroy {
  loading = true;
  detailsLoading = false;
  detailsOpen = false;
  detailsError = '';
  message = '';
  error = '';
  orders: AdminOrderListItemResponse[] = [];
  totalElements = 0;
  totalPages = 1;
  page = 0;
  size = 4;

  q = '';
  orderStatus: '' | 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED' = '';
  paymentStatus: '' | 'PENDING' | 'PAID' = '';
  paymentMethod: '' | PaymentMethod = '';
  fromDate = '';
  toDate = '';
  minTotal: number | null = null;
  maxTotal: number | null = null;
  selectedOrderSummary: AdminOrderListItemResponse | null = null;
  selectedOrderDetails: AdminOrderSummaryResponse | null = null;
  detailLines: AdminOrderLineResponse[] = [];
  detailSubtotalHt = 0;
  detailTotalTva = 0;
  detailTotalTtc = 0;

  private readonly destroy$ = new Subject<void>();
  private readonly reload$ = new Subject<void>();
  private readonly detailRequest$ = new Subject<number>();
  private activeDetailOrderId: number | null = null;

  constructor(
    private adminApi: AdminStoreApiService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.bindReloadStream();
    this.bindDetailsStream();
    this.triggerReload();
  }

  load(): void {
    this.triggerReload();
  }

  applyFilters(): void {
    this.page = 0;
    this.triggerReload();
  }

  resetFilters(): void {
    this.q = '';
    this.orderStatus = '';
    this.paymentStatus = '';
    this.paymentMethod = '';
    this.fromDate = '';
    this.toDate = '';
    this.minTotal = null;
    this.maxTotal = null;
    this.page = 0;
    this.triggerReload();
  }

  setPage(page: number): void {
    const next = Math.max(0, Math.min(page, this.totalPages - 1));
    if (next === this.page) {
      return;
    }
    this.page = next;
    this.triggerReload();
  }

  setStatus(order: { id: number }, status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'): void {
    this.adminApi.updateOrderStatus(order.id, status).subscribe({
      next: () => {
        this.message = `Order #${order.id} updated to ${status}.`;
        this.triggerReload();
      },
      error: () => {
        this.error = 'Order status update failed.';
      },
    });
  }

  openDetails(order: AdminOrderListItemResponse): void {
    this.detailsOpen = true;
    this.detailsLoading = true;
    this.detailsError = '';
    this.selectedOrderSummary = order;
    this.selectedOrderDetails = null;
    this.detailLines = [];
    this.detailSubtotalHt = 0;
    this.detailTotalTva = 0;
    this.detailTotalTtc = order.totalTtc;
    this.activeDetailOrderId = order.id;
    this.detailRequest$.next(order.id);
  }

  closeDetails(): void {
    this.detailsOpen = false;
    this.selectedOrderSummary = null;
    this.selectedOrderDetails = null;
    this.activeDetailOrderId = null;
    this.detailsLoading = false;
    this.detailsError = '';
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  downloadInvoice(order: { id: number }): void {
    this.adminApi.getOrderInvoice(order.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-order-${order.id}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.error = 'Invoice download failed.';
      },
    });
  }

  exportCsv(): void {
    const header = [
      'Order ID',
      'Customer',
      'Email',
      'Phone',
      'Date',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Total TTC',
      'Invoice',
    ];
    const rows = this.orders.map((o) => [
      o.id,
      o.customerName,
      o.email,
      o.tel,
      o.createdAt,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.totalTtc.toFixed(3),
      o.invoiceAvailable ? 'YES' : 'NO',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'admin-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  exportCurrentPagePdf(): void {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const marginLeft = 40;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = 42;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('Admin Orders Export', marginLeft, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, marginLeft, y);
    y += 18;
    doc.text(`Rows in current page: ${this.orders.length}`, marginLeft, y);
    y += 20;

    doc.setFont('helvetica', 'bold');
    doc.text('ID | Customer | Email | Order/Payment | Total TTC', marginLeft, y);
    y += 12;
    doc.setDrawColor(170);
    doc.line(marginLeft, y, pageWidth - marginLeft, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    this.orders.forEach((order) => {
      const row = `#${order.id} | ${order.customerName} | ${order.email} | ${order.orderStatus}/${order.paymentStatus} | ${order.totalTtc.toFixed(3)} TND`;
      const wrapped = doc.splitTextToSize(row, pageWidth - marginLeft * 2);
      const rowHeight = wrapped.length * 12 + 4;
      if (y + rowHeight > pageHeight - 40) {
        doc.addPage();
        y = 42;
      }
      doc.text(wrapped, marginLeft, y);
      y += rowHeight;
    });

    doc.save('admin-orders-export.pdf');
  }

  statusBadgeClass(status: AdminOrderListItemResponse['orderStatus']): string {
    switch (status) {
      case 'PAID':
        return 'bg-emerald-100 text-emerald-700';
      case 'PENDING':
        return 'bg-amber-100 text-amber-700';
      case 'CANCELLED':
        return 'bg-rose-100 text-rose-700';
      case 'REFUNDED':
        return 'bg-slate-100 text-slate-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  paymentBadgeClass(status: AdminOrderListItemResponse['paymentStatus']): string {
    return status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700';
  }

  getOrderStatusOptions(): Array<'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'> {
    return ['PENDING', 'PAID', 'CANCELLED', 'REFUNDED'];
  }

  get detailsHeaderOrder(): AdminOrderSummaryResponse | AdminOrderListItemResponse | null {
    return this.selectedOrderDetails ?? this.selectedOrderSummary;
  }

  trackByOrderId(_: number, order: AdminOrderListItemResponse): number {
    return order.id;
  }

  trackByLineId(_: number, line: AdminOrderLineResponse): number {
    return line.id;
  }

  getOrderCustomerName(order: AdminOrderSummaryResponse | AdminOrderListItemResponse): string {
    const full = `${order.customerName || ''}`.trim();
    if (full) {
      return full;
    }
    return 'Unknown customer';
  }

  getOrderPaymentMethod(order: AdminOrderSummaryResponse | AdminOrderListItemResponse): string {
    return order.paymentMethod || '-';
  }

  getOrderPaymentStatus(order: AdminOrderSummaryResponse | AdminOrderListItemResponse): string {
    if (order.paymentStatus) {
      return order.paymentStatus;
    }
    return order.orderStatus === 'PAID' ? 'PAID' : 'PENDING';
  }

  private bindReloadStream(): void {
    this.reload$
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          this.loading = true;
          this.error = '';
          return this.adminApi.searchOrders({
            q: this.q || undefined,
            orderStatus: this.orderStatus || undefined,
            paymentStatus: this.paymentStatus || undefined,
            paymentMethod: this.paymentMethod || undefined,
            fromDate: this.fromDate || undefined,
            toDate: this.toDate || undefined,
            minTotal: this.minTotal ?? undefined,
            maxTotal: this.maxTotal ?? undefined,
            page: this.page,
            size: this.size,
            sort: ['createdAt,desc', 'id,desc'],
          }).pipe(
            finalize(() => {
              this.loading = false;
            })
          );
        })
      )
      .subscribe({
        next: (res) => {
          const nextTotalPages = Math.max(1, res.totalPages ?? 1);
          const nextPage = Math.max(0, Math.min(res.number ?? this.page, nextTotalPages - 1));
          const nextOrders = res.content ?? [];

          // When backend returns an out-of-range page (often after filters/status updates),
          // jump to the last valid page and reload automatically to avoid manual extra clicks.
          if (nextOrders.length === 0 && (res.totalElements ?? 0) > 0 && this.page !== nextPage) {
            this.totalElements = res.totalElements ?? 0;
            this.totalPages = nextTotalPages;
            this.page = nextPage;
            this.triggerReload();
            return;
          }

          this.orders = nextOrders;
          this.totalElements = res.totalElements ?? this.orders.length;
          this.totalPages = nextTotalPages;
          this.page = nextPage;
        },
        error: () => {
          this.orders = [];
          this.totalElements = 0;
          this.totalPages = 1;
          this.error = 'Unable to load orders.';
        },
      });
  }

  triggerReload(): void {
    this.reload$.next();
  }

  private bindDetailsStream(): void {
    this.detailRequest$
      .pipe(
        takeUntil(this.destroy$),
        switchMap((orderId) =>
          this.adminApi.getAdminOrderById(orderId).pipe(
            finalize(() => {
              if (this.activeDetailOrderId === orderId) {
                this.detailsLoading = false;
              }
            })
          )
        )
      )
      .subscribe({
        next: (details) => {
          if (!this.detailsOpen || this.activeDetailOrderId !== details.id) {
            return;
          }
          this.selectedOrderDetails = details;
          this.detailsError = '';
          this.detailLines = details.items ?? [];
          this.detailSubtotalHt = details.subtotalHt ?? 0;
          this.detailTotalTva = details.totalTva ?? 0;
          this.detailTotalTtc = details.totalTtc ?? 0;
        },
        error: () => {
          this.selectedOrderDetails = null;
          this.detailLines = [];
          this.detailsError = 'Unable to load full order details.';
        },
      });
  }
}
