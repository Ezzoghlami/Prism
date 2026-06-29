import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminOrderSearchResponse,
  AdminStoreAnalyticsResponse,
  CategoryResponse,
  ExternalImportStatus,
  ExternalProductResponse,
  ExternalProductStatsResponse,
  InvoicePdfSettings,
  AdminOrderSummaryResponse,
  PaymentMethod,
  PrismApiService,
  ProductResponse,
  StoreAnalyticsSnapshot,
  SpringPage,
} from '../../../services/prism-api.service';

@Injectable({
  providedIn: 'root',
})
export class AdminStoreApiService {
  constructor(private api: PrismApiService) {}

  getDashboard(days = 30): Observable<AdminStoreAnalyticsResponse> {
    return this.api.getAdminStoreAnalytics(days);
  }

  getAnalyticsToday(): Observable<StoreAnalyticsSnapshot> {
    return this.api.getStoreAnalyticsToday();
  }

  getAnalyticsLive(): Observable<StoreAnalyticsSnapshot> {
    return this.api.getStoreAnalyticsLive();
  }

  getAnalyticsRange(from?: string, to?: string): Observable<StoreAnalyticsSnapshot> {
    return this.api.getStoreAnalyticsRange(from, to);
  }

  getCategories(includeInactive = true): Observable<CategoryResponse[]> {
    return this.api.getCategories(includeInactive);
  }

  createCategory(payload: { nom: string }): Observable<unknown> {
    return this.api.createCategory(payload);
  }

  updateCategory(id: number, payload: { nom: string }): Observable<unknown> {
    return this.api.updateCategory(id, payload);
  }

  toggleCategoryStatus(id: number): Observable<unknown> {
    return this.api.toggleCategoryStatus(id);
  }

  deleteCategory(id: number): Observable<void> {
    return this.api.deleteCategory(id);
  }

  searchProducts(query: {
    q?: string;
    categorieId?: number;
    onlyActiveCategory?: boolean;
    onlyAvailable?: boolean;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<SpringPage<ProductResponse>> {
    return this.api.searchProducts(query);
  }

  createProduct(payload: unknown): Observable<unknown> {
    return this.api.createProduct(payload);
  }

  updateProduct(id: number, payload: unknown): Observable<unknown> {
    return this.api.updateProduct(id, payload);
  }

  deleteProduct(id: number): Observable<void> {
    return this.api.deleteProduct(id);
  }

  updateProductStock(id: number, stock: number): Observable<unknown> {
    return this.api.updateProductStock(id, stock);
  }

  toggleProductFeatured(id: number): Observable<ProductResponse> {
    return this.api.toggleProductFeatured(id);
  }

  getProductReviews(productId: number) {
    return this.api.getProductReviews(productId);
  }

  deleteProductReviewAsAdmin(reviewId: number): Observable<void> {
    return this.api.deleteProductReviewAsAdmin(reviewId);
  }

  uploadProductImage(file: File): Observable<string> {
    return this.api.uploadProductImage(file);
  }

  searchOrders(query: {
    q?: string;
    orderStatus?: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED';
    paymentStatus?: 'PENDING' | 'PAID';
    paymentMethod?: PaymentMethod;
    fromDate?: string;
    toDate?: string;
    minTotal?: number;
    maxTotal?: number;
    page?: number;
    size?: number;
    sort?: string | string[];
  }): Observable<AdminOrderSearchResponse> {
    return this.api.searchAdminOrders(query);
  }

  updateOrderStatus(id: number, status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'): Observable<unknown> {
    return this.api.updateOrderStatus(id, status);
  }

  getAdminOrderById(id: number): Observable<AdminOrderSummaryResponse> {
    return this.api.getAdminOrderById(id);
  }

  getOrderInvoice(orderId: number): Observable<Blob> {
    return this.api.getOrderInvoice(orderId, 'attachment');
  }

  getInvoiceSettings(): Observable<InvoicePdfSettings> {
    return this.api.getInvoicePdfSettings();
  }

  updateInvoiceSettings(payload: InvoicePdfSettings): Observable<InvoicePdfSettings> {
    return this.api.updateInvoicePdfSettings(payload);
  }

  previewInvoiceSettings(payload: InvoicePdfSettings): Observable<Blob> {
    return this.api.previewInvoicePdfSettings(payload);
  }

  uploadInvoiceLogo(file: File): Observable<InvoicePdfSettings> {
    return this.api.uploadInvoiceLogo(file);
  }

  removeInvoiceLogo(): Observable<InvoicePdfSettings> {
    return this.api.removeInvoiceLogo();
  }

  importExternalProducts(file: File, source: string): Observable<{ importedCount: number; source: string; message: string }> {
    return this.api.importExternalProducts(file, source);
  }

  analyzeExternalProducts(): Observable<{ analyzedCount: number; message: string }> {
    return this.api.analyzeExternalProducts();
  }

  searchExternalProducts(query: {
    status?: ExternalImportStatus;
    source?: string;
    q?: string;
    minScore?: number;
    maxScore?: number;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<SpringPage<ExternalProductResponse>> {
    return this.api.searchAdminExternalProducts(query);
  }

  getExternalStats(): Observable<ExternalProductStatsResponse> {
    return this.api.getExternalProductStats();
  }

  approveExternalProduct(id: number): Observable<ExternalProductResponse> {
    return this.api.approveExternalProduct(id);
  }

  rejectExternalProduct(id: number): Observable<ExternalProductResponse> {
    return this.api.rejectExternalProduct(id);
  }

  bulkExternalStatus(payload: { ids: number[]; action: 'APPROVE' | 'REJECT' }): Observable<{ requested: number; processed: number; skipped: number }> {
    return this.api.bulkUpdateExternalStatus(payload);
  }

  publishExternalProduct(id: number, initialStock: number, imageUrl?: string): Observable<ExternalProductResponse> {
    return this.api.publishExternalProduct(id, initialStock, imageUrl);
  }
}
