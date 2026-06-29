import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../config/api.config';

export interface BackendUserRow {
  id: number;
  nom?: string;
  prenom?: string;
  email: string;
  role?: string;
  statut?: string;
  photo?: string;
  matricule?: string;
}

export interface UiUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  photo: string | null;
  initial: string;
}

export interface ProductResponse {
  id: number;
  libelle: string;
  prix: number;
  stock: number;
  featured?: boolean;
  categorieNom?: string;
  categorieId?: number;
  ref?: string;
  imageName?: string;
  categorieActive?: boolean;
  updatedAt?: string;
  sellerId?: number;
  sourceType?: string;
  sourceProposalId?: number;
  stockStatus?: ProductStockStatus;
  averageRating?: number;
  reviewCount?: number;
}

export type ProductStockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface ProductReviewResponse {
  id: number;
  authorId: number;
  authorName: string;
  rating: number;
  comment?: string;
  mine: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductReviewSummaryResponse {
  productId: number;
  averageRating: number;
  totalReviews: number;
  reviews: ProductReviewResponse[];
}

export interface ProductRecommendationResponse {
  productId: number;
  libelle: string;
  prix: number;
  stock: number;
  imageName?: string;
  categorieId?: number;
  categorieNom?: string;
  score: number;
  reason: string;
}

export type ExternalImportStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type TrainingProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ExternalProductResponse {
  id: number;
  externalName: string;
  externalCategory: string;
  externalPrice: number;
  externalImageUrl?: string;
  source: string;
  externalRating?: number;
  externalSalesCount?: number;
  aiScore?: number;
  reason?: string;
  status: ExternalImportStatus;
  createdAt: string;
  approvedAt?: string;
  publishedAt?: string;
  publishedProductId?: number;
}

export interface TrainingProposalRequest {
  title: string;
  description: string;
  imageName?: string | null;
  price: number;
  formatLabel?: string | null;
  packLabel?: string | null;
}

export interface TrainingProposalResponse {
  id: number;
  teacherId: number;
  teacherName: string;
  teacherEmail: string;
  title: string;
  description: string;
  imageName?: string;
  price: number;
  formatLabel?: string;
  packLabel?: string;
  status: TrainingProposalStatus;
  rejectionReason?: string;
  publishedProductId?: number;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
}

export interface TrainingBuyerResponse {
  buyerId: number;
  fullName: string;
  email: string;
  quantity: number;
  amount: number;
}

export interface TeacherTrainingDashboardItemResponse {
  proposalId: number;
  productId?: number;
  title: string;
  price: number;
  status: TrainingProposalStatus;
  rejectionReason?: string;
  salesCount: number;
  revenue: number;
  buyers: TrainingBuyerResponse[];
}

export interface TeacherTrainingDashboardResponse {
  totalProposals: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  onSaleCount: number;
  totalSales: number;
  totalRevenue: number;
  items: TeacherTrainingDashboardItemResponse[];
}

export interface StoreNotificationResponse {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  proposalId?: number;
  orderId?: number;
  createdAt: string;
}

export interface OrderResponse {
  id: number;
  total: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED';
  createdAt: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  tel?: string;
  city?: string;
  adresse?: string;
  paymentMethod?: PaymentMethod;
  invoiceFileName?: string;
  items?: Array<{ id: number; produitId: number; libelle: string; prix: number; quantite: number }>;
}

export type PaymentMethod = 'CASH' | 'STRIPE' | 'PAYPAL' | 'BANK_TRANSFER' | 'OFFLINE';

export interface CartItemResponse {
  id: number;
  produitId: number;
  libelle: string;
  prix: number;
  quantite: number;
}

export interface CartResponse {
  id: number;
  total: number;
  items: CartItemResponse[];
}

/** Spring Data `Page<T>` JSON shape */
export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first?: boolean;
  last?: boolean;
}

export interface CategoryResponse {
  id: number;
  nom: string;
  active: boolean;
}

export interface AnalyticsLabelValue {
  label: string;
  value: number;
}

export interface AnalyticsTopItem {
  label: string;
  amount: number;
  quantity: number;
}

export interface AnalyticsRecentOrder {
  id: number;
  customerName: string;
  status: string;
  total: number;
  createdAt: string;
}

export interface AnalyticsOnlineClient {
  userId: number;
  userName: string;
  userEmail: string;
  userRole: string;
  currentPath: string;
  lastSeenAt: string;
}

export interface AnalyticsTopViewedProduct {
  productId: number;
  productName: string;
  views: number;
}

export interface StoreAnalyticsSnapshot {
  onlineVisitors: number;
  totalSessionsToday: number;
  pageViewsToday: number;
  productViewsToday: number;
  ordersToday: number;
  revenueToday: number;
  conversionRate: number;
  liveVisitorsTimeline: AnalyticsLabelValue[];
  salesTimeline: AnalyticsLabelValue[];
  topViewedProducts: AnalyticsTopViewedProduct[];
}

export interface AdminStoreAnalyticsResponse {
  totalRevenue: number;
  revenueThisMonth: number;
  totalOrders: number;
  paidOrders: number;
  pendingOrders: number;
  cancelledOrRefundedOrders: number;
  averageOrderValue: number;
  totalProducts: number;
  featuredProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalCategories: number;
  externalPendingApproval: number;
  activeCarts: number;
  customersOnlineNow: number;
  activeMarketplaceVisitors: number;
  onlineClientsNow: number;
  ordersToday: number;
  newCustomersThisWeek: number;
  onlineClientsList: AnalyticsOnlineClient[];
  dailyVisitorsTrend: AnalyticsLabelValue[];
  ordersByStatus: AnalyticsLabelValue[];
  revenueTrend: AnalyticsLabelValue[];
  topSellingProducts: AnalyticsTopItem[];
  topCategoriesBySales: AnalyticsTopItem[];
  recentOrders: AnalyticsRecentOrder[];
  recentPayments: AnalyticsRecentOrder[];
  activePaths: AnalyticsLabelValue[];
  onlineVisitors: number;
  totalSessionsToday: number;
  pageViewsToday: number;
  productViewsToday: number;
  revenueToday: number;
  conversionRate: number;
  liveVisitorsTimeline: AnalyticsLabelValue[];
  salesTimeline: AnalyticsLabelValue[];
  topViewedProducts: AnalyticsTopViewedProduct[];
}

export interface AdminOrderLineResponse {
  id: number;
  produitId: number;
  libelle: string;
  unitPriceHt: number;
  unitPriceTva: number;
  unitPriceTtc: number;
  quantite: number;
  lineTotalTtc: number;
  vatRatePercent: number;
}

export interface AdminOrderSummaryResponse {
  id: number;
  customerName: string;
  email: string;
  tel: string;
  city: string;
  adresse: string;
  createdAt: string;
  orderStatus: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED';
  paymentStatus: 'PENDING' | 'PAID';
  paymentMethod: PaymentMethod;
  totalTtc: number;
  subtotalHt: number;
  totalTva: number;
  invoiceAvailable: boolean;
  invoiceFileName?: string;
  items: AdminOrderLineResponse[];
}

export interface AdminOrderListItemResponse {
  id: number;
  customerName: string;
  email: string;
  tel: string;
  city: string;
  adresse: string;
  createdAt: string;
  orderStatus: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED';
  paymentStatus: 'PENDING' | 'PAID';
  paymentMethod: PaymentMethod;
  totalTtc: number;
  invoiceAvailable: boolean;
  invoiceFileName?: string;
}

export interface AdminOrderSearchResponse extends SpringPage<AdminOrderListItemResponse> {}

export interface InvoicePaymentVatRule {
  paymentMethod: PaymentMethod;
  vatRatePercent: number;
  label: string;
  active: boolean;
}

export interface InvoiceCountryVatRule {
  countryCode: string;
  vatRatePercent: number;
  label: string;
  active: boolean;
}

export interface InvoicePdfSettings {
  vatRatePercent: number;
  mode: 'AUTOMATIC' | 'MANUAL';
  companyName: string;
  companyLine1: string;
  companyLine2: string;
  companyWebsite: string;
  matriculeFiscal: string;
  companyEmail: string;
  companyPhone: string;
  logoClasspath: string;
  signatureImageClasspath: string;
  stampImageClasspath: string;
  invoicePrefix: string;
  signatureText: string;
  signatureDataUrl: string;
  signatureSignedBy?: string;
  signatureSignedAt?: string;
  defaultPaymentLabel: string;
  showVatBreakdown: boolean;
  showCompanyLogo: boolean;
  showSignature: boolean;
  showLegalNote: boolean;
  showPaymentDetails: boolean;
  footerNotes: string;
  customLegalText: string;
  paymentVatRules: InvoicePaymentVatRule[];
  countryVatRules: InvoiceCountryVatRule[];
  paymentMethodVatRulesJson?: string;
  countryVatRulesJson?: string;
  currencyLabel: string;
  thankYouMessage: string;
}

export interface ExternalProductSourceCount {
  source: string;
  count: number;
}

export interface ExternalProductStatsResponse {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  published: number;
  averageScore: number;
  sources: ExternalProductSourceCount[];
}

@Injectable({
  providedIn: 'root',
})
export class PrismApiService {
  private readonly base = API_CONFIG.baseUrl;

  constructor(private http: HttpClient) {}

  // Users / auth-adjacent data
  getUsers(): Observable<BackendUserRow[]> {
    return this.http.get<BackendUserRow[]>(`${this.base}${API_CONFIG.endpoints.users}`);
  }

  getPendingUsers(): Observable<BackendUserRow[]> {
    return this.http.get<BackendUserRow[]>(`${this.base}${API_CONFIG.endpoints.users}/pending`);
  }

  getUserStats(): Observable<Record<string, number>> {
    return this.http.get<Record<string, number>>(`${this.base}${API_CONFIG.endpoints.users}/stats`);
  }

  getRegistrationsPerDay(): Observable<Array<{ date: string; count: number }>> {
    return this.http.get<Array<{ date: string; count: number }>>(
      `${this.base}${API_CONFIG.endpoints.users}/registrations-per-day`
    );
  }

  getUserById(id: number): Observable<unknown> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.users}/${id}`);
  }

  approveUser(id: number): Observable<unknown> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.users}/${id}/approve`, {});
  }

  rejectUser(id: number): Observable<unknown> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.users}/${id}/reject`, {});
  }

  updateUser(id: number, payload: unknown): Observable<unknown> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.users}/${id}`, payload);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.users}/${id}`);
  }

  // Store
  getProducts(page = 0, size = 12, sort?: string): Observable<SpringPage<ProductResponse>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (sort?.trim()) {
      params = params.set('sort', sort.trim());
    }
    return this.http.get<SpringPage<ProductResponse>>(`${this.base}${API_CONFIG.endpoints.products}`, { params });
  }

  getProduct(id: number): Observable<ProductResponse> {
    return this.http.get<ProductResponse>(`${this.base}${API_CONFIG.endpoints.products}/${id}`);
  }

  getMyProductRecommendations(limit = 6): Observable<ProductRecommendationResponse[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<ProductRecommendationResponse[]>(
      `${this.base}${API_CONFIG.endpoints.products}/recommendations/me`,
      { params }
    );
  }

  importExternalProducts(file: File, source = 'manual-import'): Observable<{ importedCount: number; source: string; message: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('source', source);
    return this.http.post<{ importedCount: number; source: string; message: string }>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/import`,
      formData
    );
  }

  analyzeExternalProducts(): Observable<{ analyzedCount: number; message: string }> {
    return this.http.post<{ analyzedCount: number; message: string }>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/analyze`,
      {}
    );
  }

  getAdminExternalProducts(status?: ExternalImportStatus): Observable<ExternalProductResponse[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<ExternalProductResponse[]>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}`,
      { params }
    );
  }

  approveExternalProduct(id: number): Observable<ExternalProductResponse> {
    return this.http.put<ExternalProductResponse>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/${id}/approve`,
      {}
    );
  }

  rejectExternalProduct(id: number): Observable<ExternalProductResponse> {
    return this.http.put<ExternalProductResponse>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/${id}/reject`,
      {}
    );
  }

  publishExternalProduct(id: number, initialStock = 10, imageUrl?: string): Observable<ExternalProductResponse> {
    let params = new HttpParams().set('initialStock', initialStock);
    if (imageUrl && imageUrl.trim()) {
      params = params.set('imageUrl', imageUrl.trim());
    }
    return this.http.put<ExternalProductResponse>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/${id}/publish`,
      {},
      { params }
    );
  }

  getApprovedExternalProducts(): Observable<ExternalProductResponse[]> {
    return this.http.get<ExternalProductResponse[]>(
      `${this.base}${API_CONFIG.endpoints.publicExternalProducts}/approved`
    );
  }

  createTrainingProposal(payload: TrainingProposalRequest): Observable<TrainingProposalResponse> {
    return this.http.post<TrainingProposalResponse>(`${this.base}${API_CONFIG.endpoints.teacherTrainings}`, payload);
  }

  getMyTrainingProposals(): Observable<TrainingProposalResponse[]> {
    return this.http.get<TrainingProposalResponse[]>(`${this.base}${API_CONFIG.endpoints.teacherTrainings}/mine`);
  }

  updateTrainingProposal(id: number, payload: TrainingProposalRequest): Observable<TrainingProposalResponse> {
    return this.http.put<TrainingProposalResponse>(`${this.base}${API_CONFIG.endpoints.teacherTrainings}/${id}`, payload);
  }

  deleteTrainingProposal(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.teacherTrainings}/${id}`);
  }

  getTeacherTrainingDashboard(): Observable<TeacherTrainingDashboardResponse> {
    return this.http.get<TeacherTrainingDashboardResponse>(`${this.base}${API_CONFIG.endpoints.teacherTrainings}/dashboard`);
  }

  getAdminTrainingProposals(status?: TrainingProposalStatus): Observable<TrainingProposalResponse[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<TrainingProposalResponse[]>(
      `${this.base}${API_CONFIG.endpoints.adminTrainingProposals}`,
      { params }
    );
  }

  approveTrainingProposal(id: number): Observable<TrainingProposalResponse> {
    return this.http.put<TrainingProposalResponse>(
      `${this.base}${API_CONFIG.endpoints.adminTrainingProposals}/${id}/approve`,
      {}
    );
  }

  rejectTrainingProposal(id: number, reason: string): Observable<TrainingProposalResponse> {
    return this.http.put<TrainingProposalResponse>(
      `${this.base}${API_CONFIG.endpoints.adminTrainingProposals}/${id}/reject`,
      { reason }
    );
  }

  getMyStoreNotifications(): Observable<StoreNotificationResponse[]> {
    return this.http.get<StoreNotificationResponse[]>(`${this.base}${API_CONFIG.endpoints.storeNotifications}/me`);
  }

  getMyStoreUnreadCount(): Observable<{ unread: number }> {
    return this.http.get<{ unread: number }>(
      `${this.base}${API_CONFIG.endpoints.storeNotifications}/me/unread-count`
    );
  }

  markStoreNotificationRead(id: number): Observable<void> {
    return this.http.put<void>(`${this.base}${API_CONFIG.endpoints.storeNotifications}/me/${id}/read`, {});
  }

  markAllStoreNotificationsRead(): Observable<void> {
    return this.http.put<void>(`${this.base}${API_CONFIG.endpoints.storeNotifications}/me/read-all`, {});
  }

  getAdminStoreAnalytics(days = 30): Observable<AdminStoreAnalyticsResponse> {
    const params = new HttpParams().set('days', String(days));
    return this.http.get<AdminStoreAnalyticsResponse>(
      `${this.base}/api/admin/store/analytics/overview`,
      { params }
    );
  }

  getStoreAnalyticsToday(): Observable<StoreAnalyticsSnapshot> {
    return this.http.get<StoreAnalyticsSnapshot>(`${this.base}/api/admin/store/analytics/today`);
  }

  getStoreAnalyticsLive(): Observable<StoreAnalyticsSnapshot> {
    return this.http.get<StoreAnalyticsSnapshot>(`${this.base}/api/admin/store/analytics/live`);
  }

  getStoreAnalyticsRange(from?: string, to?: string): Observable<StoreAnalyticsSnapshot> {
    let params = new HttpParams();
    if (from?.trim()) {
      params = params.set('from', from.trim());
    }
    if (to?.trim()) {
      params = params.set('to', to.trim());
    }
    return this.http.get<StoreAnalyticsSnapshot>(`${this.base}/api/admin/store/analytics/range`, { params });
  }

  sendStoreHeartbeat(payload: { sessionId: string; path: string }): Observable<void> {
    return this.http.post<void>(`${this.base}/api/store/activity/heartbeat`, payload);
  }

  searchAdminOrders(query: {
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
    let params = new HttpParams();
    Object.entries(query).forEach(([k, rawValue]) => {
      if (rawValue === undefined || rawValue === null || rawValue === '') {
        return;
      }
      if (Array.isArray(rawValue)) {
        rawValue.forEach((v) => {
          if (v !== undefined && v !== null && v !== '') {
            params = params.append(k, String(v));
          }
        });
        return;
      }
      params = params.set(k, String(rawValue));
    });
    return this.http.get<AdminOrderSearchResponse>(`${this.base}${API_CONFIG.endpoints.orders}/admin/search`, { params });
  }

  searchAdminExternalProducts(query: {
    status?: ExternalImportStatus;
    source?: string;
    q?: string;
    minScore?: number;
    maxScore?: number;
    page?: number;
    size?: number;
    sort?: string;
  }): Observable<SpringPage<ExternalProductResponse>> {
    let params = new HttpParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return this.http.get<SpringPage<ExternalProductResponse>>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/search`,
      { params }
    );
  }

  getExternalProductStats(): Observable<ExternalProductStatsResponse> {
    return this.http.get<ExternalProductStatsResponse>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/stats`
    );
  }

  bulkUpdateExternalStatus(payload: { ids: number[]; action: 'APPROVE' | 'REJECT' }): Observable<{ requested: number; processed: number; skipped: number }> {
    return this.http.put<{ requested: number; processed: number; skipped: number }>(
      `${this.base}${API_CONFIG.endpoints.adminExternalProducts}/bulk-status`,
      payload
    );
  }

  toggleProductFeatured(id: number): Observable<ProductResponse> {
    return this.http.patch<ProductResponse>(`${this.base}${API_CONFIG.endpoints.products}/${id}/toggle-featured`, {});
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
    let params = new HttpParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return this.http.get<SpringPage<ProductResponse>>(`${this.base}${API_CONFIG.endpoints.products}/search`, { params });
  }

  createProduct(payload: unknown): Observable<unknown> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.products}`, payload);
  }

  updateProduct(id: number, payload: unknown): Observable<unknown> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.products}/${id}`, payload);
  }

  updateProductStock(id: number, stock: number): Observable<unknown> {
    return this.http.patch(`${this.base}${API_CONFIG.endpoints.products}/${id}/stock`, { stock });
  }

  getProductReviews(productId: number): Observable<ProductReviewSummaryResponse> {
    return this.http.get<ProductReviewSummaryResponse>(
      `${this.base}${API_CONFIG.endpoints.products}/${productId}/reviews`
    );
  }

  upsertMyProductReview(productId: number, payload: { rating: number; comment?: string }): Observable<ProductReviewSummaryResponse> {
    return this.http.put<ProductReviewSummaryResponse>(
      `${this.base}${API_CONFIG.endpoints.products}/${productId}/reviews/me`,
      payload
    );
  }

  deleteMyProductReview(productId: number): Observable<ProductReviewSummaryResponse> {
    return this.http.delete<ProductReviewSummaryResponse>(
      `${this.base}${API_CONFIG.endpoints.products}/${productId}/reviews/me`
    );
  }

  deleteProductReviewAsAdmin(reviewId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/api/admin/products/reviews/${reviewId}`);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.products}/${id}`);
  }

  getCategories(includeInactive = false): Observable<CategoryResponse[]> {
    const params = new HttpParams().set('includeInactive', includeInactive);
    return this.http.get<CategoryResponse[]>(`${this.base}${API_CONFIG.endpoints.categories}`, { params });
  }

  getMyCart(): Observable<CartResponse> {
    return this.http.get<CartResponse>(`${this.base}${API_CONFIG.endpoints.carts}/me`);
  }

  addToCart(produitId: number, quantite = 1): Observable<CartResponse> {
    return this.http.post<CartResponse>(`${this.base}${API_CONFIG.endpoints.carts}/items`, {
      produitId,
      quantite,
    });
  }

  updateCartItem(itemId: number, quantite: number): Observable<CartResponse> {
    return this.http.put<CartResponse>(`${this.base}${API_CONFIG.endpoints.carts}/items/${itemId}`, {
      quantite,
    });
  }

  removeCartItem(itemId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.carts}/items/${itemId}`);
  }

  clearCart(): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.carts}/clear`);
  }

  checkout(
    tel: string,
    city: string,
    adresse: string,
    paymentMethod: PaymentMethod = 'OFFLINE',
    countryCode?: string
  ): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(`${this.base}${API_CONFIG.endpoints.carts}/checkout`, {
      tel,
      city,
      adresse,
      countryCode: countryCode ?? null,
      paymentMethod,
    });
  }

  getMyOrders(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(`${this.base}${API_CONFIG.endpoints.orders}/me`);
  }

  getAllOrders(): Observable<OrderResponse[]> {
    return this.http.get<OrderResponse[]>(`${this.base}${API_CONFIG.endpoints.orders}`);
  }

  updateOrderStatus(id: number, status: string): Observable<OrderResponse> {
    const params = new HttpParams().set('status', status);
    return this.http.patch<OrderResponse>(`${this.base}${API_CONFIG.endpoints.orders}/${id}/status`, {}, { params });
  }

  getStripeStatus(): Observable<unknown> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.payments}/stripe/status`);
  }

  getTwilioStatus(): Observable<unknown> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.payments}/twilio/status`);
  }

  createStripeCheckoutSession(payload: { orderId: number }): Observable<{ sessionId: string; url: string }> {
    return this.http.post<{ sessionId: string; url: string }>(
      `${this.base}${API_CONFIG.endpoints.payments}/stripe/create-checkout-session`,
      payload
    );
  }

  confirmStripe(payload: { sessionId: string }): Observable<void> {
    return this.http.post<void>(`${this.base}${API_CONFIG.endpoints.payments}/stripe/confirm`, payload);
  }

  simulatePayment(payload: { orderId: number; success: boolean }): Observable<void> {
    return this.http.post<void>(`${this.base}${API_CONFIG.endpoints.payments}/simulate`, payload);
  }

  getOrderInvoice(orderId: number, disposition: 'inline' | 'attachment' = 'attachment'): Observable<Blob> {
    const params = new HttpParams().set('disposition', disposition);
    return this.http.get(`${this.base}${API_CONFIG.endpoints.orders}/${orderId}/invoice`, {
      params,
      responseType: 'blob',
    });
  }

  uploadProductImage(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.base}${API_CONFIG.endpoints.products}/upload-image`, formData, {
      responseType: 'text',
    });
  }

  // Establishment / scheduling
  getEstablishments(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.establishments}`);
  }

  getEstablishmentStats(id: number): Observable<unknown> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.establishments}/${id}/stats`);
  }

  getDepartmentsByEstablishment(establishmentId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.base}${API_CONFIG.endpoints.departments}/by-establishment/${establishmentId}`
    );
  }

  getGradesByEstablishment(establishmentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.grades}/establishment/${establishmentId}`);
  }

  getRoomsByEstablishment(establishmentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.rooms}/by-establishment/${establishmentId}`);
  }

  getClassesByEstablishment(establishmentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.classes}/establishment/${establishmentId}`);
  }

  getTeacherCourses(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.teacherCourses}`);
  }

  getTimeSlotsByEstablishment(establishmentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.timeSlots}/establishment/${establishmentId}`);
  }

  getAcademicCalendar(establishmentId: number, academicYear: string): Observable<any[]> {
    const params = new HttpParams().set('academicYear', academicYear);
    return this.http.get<any[]>(
      `${this.base}${API_CONFIG.endpoints.academicCalendar}/establishment/${establishmentId}`,
      { params }
    );
  }

  getClassTimetable(classId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.timetable}/class/${classId}`);
  }

  getTeacherTimetable(teacherId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.timetable}/teacher/${teacherId}`);
  }

  getLevelSlots(
    establishmentId: number,
    level: string,
    academicYear?: string,
    semester?: string,
    weekStart?: string
  ): Observable<any[]> {
    let params = new HttpParams().set('establishmentId', establishmentId).set('level', level);
    if (academicYear) params = params.set('academicYear', academicYear);
    if (semester) params = params.set('semester', semester);
    if (weekStart) params = params.set('weekStart', weekStart);
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.timetable}/level/slots`, { params });
  }

  getAttendanceSubmissions(date?: string): Observable<any[]> {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.attendance}/submissions`, { params });
  }

  getPublicHolidays(year: number, country: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.base}${API_CONFIG.endpoints.holidays}/${year}/${country}`);
  }

  askAi(question: string, context: Record<string, string | number> = {}): Observable<any> {
    return this.http.post<any>(`${this.base}${API_CONFIG.endpoints.ai}/ask`, { question, ...context });
  }

  getAiHealth(): Observable<any> {
    return this.http.get<any>(`${this.base}${API_CONFIG.endpoints.ai}/health`);
  }

  // Full backend surface helpers (remaining endpoints)
  getCategoryById(id: number): Observable<any> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.categories}/${id}`);
  }

  createCategory(payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.categories}`, payload);
  }

  updateCategory(id: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.categories}/${id}`, payload);
  }

  toggleCategoryStatus(id: number): Observable<any> {
    return this.http.patch(`${this.base}${API_CONFIG.endpoints.categories}/${id}/toggle-status`, {});
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.categories}/${id}`);
  }

  getOrderById(id: number): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`${this.base}${API_CONFIG.endpoints.orders}/${id}`);
  }

  getAdminOrderById(id: number): Observable<AdminOrderSummaryResponse> {
    return this.http.get<AdminOrderSummaryResponse>(`${this.base}${API_CONFIG.endpoints.orders}/admin/${id}`);
  }

  getInvoicePdfSettings(): Observable<InvoicePdfSettings> {
    return this.http.get<InvoicePdfSettings>(`${this.base}${API_CONFIG.endpoints.adminInvoicePdf}`);
  }

  updateInvoicePdfSettings(payload: InvoicePdfSettings): Observable<InvoicePdfSettings> {
    return this.http.put<InvoicePdfSettings>(`${this.base}${API_CONFIG.endpoints.adminInvoicePdf}`, payload);
  }

  previewInvoicePdfSettings(payload: InvoicePdfSettings): Observable<Blob> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.adminInvoicePdf}/preview`, payload, {
      responseType: 'blob',
    });
  }

  uploadInvoiceLogo(file: File): Observable<InvoicePdfSettings> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<InvoicePdfSettings>(
      `${this.base}${API_CONFIG.endpoints.adminInvoicePdf}/assets/logo`,
      formData
    );
  }

  removeInvoiceLogo(): Observable<InvoicePdfSettings> {
    return this.http.delete<InvoicePdfSettings>(
      `${this.base}${API_CONFIG.endpoints.adminInvoicePdf}/assets/logo`
    );
  }

  createEstablishment(payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.establishments}`, payload);
  }

  updateEstablishment(id: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.establishments}/${id}`, payload);
  }

  setEstablishmentStatus(id: number, status: string): Observable<void> {
    const params = new HttpParams().set('status', status);
    return this.http.patch<void>(`${this.base}${API_CONFIG.endpoints.establishments}/${id}/status`, {}, { params });
  }

  deleteEstablishment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.establishments}/${id}`);
  }

  createDepartment(establishmentId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.departments}/establishment/${establishmentId}`, payload);
  }

  updateDepartment(id: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.departments}/${id}`, payload);
  }

  deleteDepartment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.departments}/${id}`);
  }

  createGrades(establishmentId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.grades}/establishment/${establishmentId}`, payload);
  }

  deleteGrade(gradeId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.grades}/${gradeId}`);
  }

  createRoom(establishmentId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.rooms}/establishment/${establishmentId}`, payload);
  }

  updateRoom(id: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.rooms}/${id}`, payload);
  }

  setRoomAvailability(id: number, available: boolean): Observable<void> {
    const params = new HttpParams().set('available', available);
    return this.http.patch<void>(`${this.base}${API_CONFIG.endpoints.rooms}/${id}/availability`, {}, { params });
  }

  deleteRoom(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.rooms}/${id}`);
  }

  createClass(departmentId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.classes}/department/${departmentId}`, payload);
  }

  updateClass(id: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.classes}/${id}`, payload);
  }

  deleteClass(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.classes}/${id}`);
  }

  createTeacherCourse(payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.teacherCourses}`, payload);
  }

  deleteTeacherCourse(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.teacherCourses}/${id}`);
  }

  createTimeSlots(establishmentId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.timeSlots}/establishment/${establishmentId}`, payload);
  }

  deleteTimeSlot(slotId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.timeSlots}/${slotId}`);
  }

  generateTimetable(
    paramsInput: Record<string, string | number | boolean | undefined>,
    courseIds: number[]
  ): Observable<any> {
    let params = new HttpParams();
    Object.entries(paramsInput).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params = params.set(key, String(value));
      }
    });
    return this.http.post(`${this.base}${API_CONFIG.endpoints.timetable}/generate`, courseIds, { params });
  }

  updateTimetableSlot(slotId: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.timetable}/slot/${slotId}`, payload);
  }

  deleteTimetableSlot(slotId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.timetable}/slot/${slotId}`);
  }

  copyTimetableWeek(paramsInput: Record<string, string | number>): Observable<any> {
    let params = new HttpParams();
    Object.entries(paramsInput).forEach(([key, value]) => {
      params = params.set(key, String(value));
    });
    return this.http.post(`${this.base}${API_CONFIG.endpoints.timetable}/copy-week`, {}, { params });
  }

  getTimetableRiskReport(establishmentId: number, weekStart: string): Observable<any> {
    const params = new HttpParams().set('establishmentId', establishmentId).set('weekStart', weekStart);
    return this.http.get(`${this.base}${API_CONFIG.endpoints.timetable}/risk-report`, { params });
  }

  optimizeTimetable(payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.timetable}/optimize`, payload);
  }

  scoreOptimization(slotIds: number[]): Observable<any> {
    let params = new HttpParams();
    slotIds.forEach((id) => {
      params = params.append('slotIds', String(id));
    });
    return this.http.get(`${this.base}${API_CONFIG.endpoints.timetable}/optimize/score`, { params });
  }

  createAcademicCalendar(establishmentId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.academicCalendar}/establishment/${establishmentId}`, payload);
  }

  updateAcademicCalendar(periodId: number, payload: unknown): Observable<any> {
    return this.http.put(`${this.base}${API_CONFIG.endpoints.academicCalendar}/${periodId}`, payload);
  }

  deleteAcademicCalendar(periodId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}${API_CONFIG.endpoints.academicCalendar}/${periodId}`);
  }

  submitAttendance(teacherId: number, payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.attendance}/submit/${teacherId}`, payload);
  }

  getAttendanceBySlot(slotId: number, date?: string): Observable<any[]> {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.attendance}/slot/${slotId}`, { params });
  }

  exportClassToCsv(classId: number): Observable<Blob> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.export}/class/${classId}/csv`, {
      responseType: 'blob',
    });
  }

  exportDepartmentsExcel(establishmentId: number): Observable<Blob> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.export}/establishment/${establishmentId}/departments/excel`, {
      responseType: 'blob',
    });
  }

  exportDepartmentsPdf(establishmentId: number): Observable<Blob> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.export}/establishment/${establishmentId}/departments/pdf`, {
      responseType: 'blob',
    });
  }

  importClassCsv(classId: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.base}${API_CONFIG.endpoints.export}/class/${classId}/import`, formData);
  }

  getMockStudentsByEstablishment(establishmentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}${API_CONFIG.endpoints.mockStudents}/establishment/${establishmentId}`);
  }

  createMockStudent(payload: unknown): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.mockStudents}`, payload);
  }

  assignMockStudent(studentId: number, classId: number): Observable<any> {
    return this.http.patch(`${this.base}${API_CONFIG.endpoints.mockStudents}/${studentId}/assign/${classId}`, {});
  }

  unassignMockStudent(studentId: number): Observable<any> {
    return this.http.patch(`${this.base}${API_CONFIG.endpoints.mockStudents}/${studentId}/unassign`, {});
  }

  exportClassToGoogleCalendar(classId: number, weekStart: string, calendarId = 'primary'): Observable<any> {
    const params = new HttpParams().set('calendarId', calendarId).set('weekStart', weekStart);
    return this.http.post(`${this.base}${API_CONFIG.endpoints.calendar}/export/class/${classId}`, {}, { params });
  }

  checkHoliday(date: string, country: string): Observable<any> {
    const params = new HttpParams().set('date', date).set('country', country);
    return this.http.get(`${this.base}${API_CONFIG.endpoints.holidays}/check`, { params });
  }

  askAiReport(
    type:
      | 'full'
      | 'weekly'
      | 'monthly'
      | 'timetable'
      | 'students'
      | 'rooms'
      | 'department'
      | 'teacher',
    id: number,
    language = 'English',
    departmentName?: string
  ): Observable<any> {
    if (type === 'teacher') {
      const params = new HttpParams().set('language', language);
      return this.http.post(`${this.base}${API_CONFIG.endpoints.ai}/report/teacher/${id}`, {}, { params });
    }
    if (type === 'department') {
      const params = new HttpParams().set('language', language).set('departmentName', departmentName ?? '');
      return this.http.post(`${this.base}${API_CONFIG.endpoints.ai}/report/department/${id}`, {}, { params });
    }
    const params = new HttpParams().set('language', language);
    return this.http.post(`${this.base}${API_CONFIG.endpoints.ai}/report/${type}/${id}`, {}, { params });
  }

  getAiStats(): Observable<any> {
    return this.http.get(`${this.base}${API_CONFIG.endpoints.ai}/stats`);
  }

  reindexAi(): Observable<any> {
    return this.http.post(`${this.base}${API_CONFIG.endpoints.ai}/reindex`, {});
  }
}

