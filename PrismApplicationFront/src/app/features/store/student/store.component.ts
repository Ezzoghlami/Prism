import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { CartService } from '../../../services/cart.service';
import {
  CategoryResponse,
  ExternalProductResponse,
  PrismApiService,
  ProductRecommendationResponse,
  ProductReviewSummaryResponse,
  ProductResponse,
  SpringPage,
} from '../../../services/prism-api.service';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { resolveStoreImageUrl } from '../store-image.util';
import { StoreActivityTrackerService } from '../store-activity-tracker.service';

export type StoreProductRow = {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string | null;
  sourceType?: string;
  stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  averageRating?: number;
  reviewCount?: number;
};

@Component({
  selector: 'app-store-student',
  templateUrl: './store.component.html',
  styleUrls: ['./store.component.css'],
})
export class StoreStudentComponent implements OnInit, OnDestroy {
  overviewStats = [
    { label: 'Products', value: '0', icon: 'trending-up' },
    { label: 'Available stock (this page)', value: '0', icon: 'package' },
  ];

  products: StoreProductRow[] = [];
  recommendedProducts: Array<{
    id: number;
    name: string;
    category: string;
    price: number;
    stock: number;
    imageUrl: string | null;
    score: number;
    reason: string;
  }> = [];
  approvedExternalProducts: Array<{
    id: number;
    name: string;
    category: string;
    price: number;
    imageUrl: string | null;
    aiScore: number;
    reason: string;
  }> = [];

  categoryOptions: CategoryResponse[] = [];
  marketSearch = '';
  marketCategoryId: number | 'ALL' = 'ALL';
  marketSort: 'featured' | 'price_asc' | 'price_desc' | 'stock_desc' = 'featured';
  marketPage = 1;
  readonly pageSize = 6;
  totalMarketPages = 1;
  totalCatalogProducts = 0;
  brokenProductImages: Record<number, true> = {};
  detailModalOpen = false;
  detailLoading = false;
  detailError = '';
  detailProduct: ProductResponse | null = null;
  detailImageBroken = false;
  detailReviewsLoading = false;
  detailReviewsError = '';
  detailReviewSummary: ProductReviewSummaryResponse | null = null;
  reviewFormRating = 5;
  reviewFormComment = '';
  reviewSubmitting = false;

  isLoading = false;
  cartItemsCount = 0;
  postCheckoutNotice = '';
  private cartSub?: Subscription;

  constructor(
    private cartService: CartService,
    private prismApi: PrismApiService,
    private storeActivityTrackerService: StoreActivityTrackerService,
    private route: ActivatedRoute,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const placed = this.route.snapshot.queryParamMap.get('orderPlaced');
    if (placed) {
      this.postCheckoutNotice = `Order #${placed} is registered. You can pay it any time from My Purchases.`;
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { orderPlaced: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }

    this.cartService.loadCart();
    this.storeActivityTrackerService.start(10000);
    this.loadCategories();
    this.loadMarketCatalog();
    this.loadRecommendations();
    this.loadApprovedExternalProducts();

    this.cartSub = this.cartService.cartItems$.subscribe((items) => {
      this.cartItemsCount = items.reduce((acc, item) => acc + item.quantity, 0);
    });
  }

  ngOnDestroy(): void {
    this.cartSub?.unsubscribe();
    this.storeActivityTrackerService.stop();
  }

  loadCategories(): void {
    this.prismApi.getCategories(false).subscribe({
      next: (rows: CategoryResponse[] | null) => {
        this.categoryOptions = (rows ?? []).filter((c: CategoryResponse) => c.active);
      },
      error: () => {
        this.categoryOptions = [];
      },
    });
  }

  onMarketFiltersChanged(): void {
    this.marketPage = 1;
    this.brokenProductImages = {};
    this.loadMarketCatalog();
  }

  goToMarketPage(page: number): void {
    const next = Math.min(this.totalMarketPages, Math.max(1, page));
    if (next === this.marketPage) {
      return;
    }
    this.marketPage = next;
    this.brokenProductImages = {};
    this.loadMarketCatalog();
  }

  get pageNumbers(): number[] {
    const total = this.totalMarketPages;
    const currentPage = this.marketPage;
    const windowSize = 5;
    let start = Math.max(1, currentPage - Math.floor(windowSize / 2));
    let end = Math.min(total, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }

  private buildSortParam(): string {
    switch (this.marketSort) {
      case 'price_asc':
        return 'prix,asc';
      case 'price_desc':
        return 'prix,desc';
      case 'stock_desc':
        return 'stock,desc';
      case 'featured':
      default:
        return 'id,desc';
    }
  }

  loadMarketCatalog(): void {
    this.isLoading = true;
    const pageIdx = Math.max(0, this.marketPage - 1);
    const sort = this.buildSortParam();
    const searchTerm = this.marketSearch.trim();
    const categorieId = this.marketCategoryId === 'ALL' ? undefined : this.marketCategoryId;

    this.prismApi
      .searchProducts({
        q: searchTerm || undefined,
        categorieId,
        onlyActiveCategory: true,
        page: pageIdx,
        size: this.pageSize,
        sort,
      })
      .subscribe({
        next: (page: SpringPage<ProductResponse>) => {
          const content = page.content ?? [];
          this.products = content.map((p: ProductResponse) => this.mapProduct(p));
          this.totalCatalogProducts = page.totalElements ?? content.length;
          this.totalMarketPages = Math.max(1, page.totalPages ?? 1);

          if (this.marketPage > this.totalMarketPages) {
            this.marketPage = this.totalMarketPages;
            this.loadMarketCatalog();
            return;
          }

          const stockSum = this.products.reduce((acc, p) => acc + p.stock, 0);
          this.overviewStats = [
            { label: 'Products', value: String(this.totalCatalogProducts), icon: 'trending-up' },
            { label: 'Available stock (this page)', value: String(stockSum), icon: 'package' },
          ];
          this.isLoading = false;
        },
        error: () => {
          this.products = [];
          this.isLoading = false;
        },
      });
  }

  onProductImageError(productId: number): void {
    this.brokenProductImages = { ...this.brokenProductImages, [productId]: true };
  }

  addToCart(product: { id: number; name: string; price: number }) {
    this.cartService.addToCart(product);
  }

  toggleCart() {
    this.cartService.toggleCart();
  }

  openProductDetail(productId: number): void {
    this.detailModalOpen = true;
    this.detailLoading = true;
    this.detailError = '';
    this.detailProduct = null;
    this.detailImageBroken = false;
    this.detailReviewsLoading = true;
    this.detailReviewsError = '';
    this.detailReviewSummary = null;
    this.prismApi.getProduct(productId).subscribe({
      next: (p: ProductResponse) => {
        this.detailProduct = p;
        this.detailLoading = false;
        this.loadProductReviews(productId);
      },
      error: () => {
        this.detailError = 'Unable to load product details.';
        this.detailLoading = false;
        this.detailReviewsLoading = false;
      },
    });
  }

  closeProductDetail(): void {
    this.detailModalOpen = false;
    this.detailProduct = null;
    this.detailError = '';
    this.detailImageBroken = false;
    this.detailReviewsLoading = false;
    this.detailReviewsError = '';
    this.detailReviewSummary = null;
    this.reviewFormRating = 5;
    this.reviewFormComment = '';
    this.reviewSubmitting = false;
  }

  get detailImageUrl(): string | null {
    return this.detailProduct ? resolveStoreImageUrl(this.detailProduct.imageName) : null;
  }

  onDetailImageError(): void {
    this.detailImageBroken = true;
  }

  addDetailToCart(): void {
    if (!this.detailProduct) {
      return;
    }
    this.addToCart({
      id: this.detailProduct.id,
      name: this.detailProduct.libelle,
      price: this.detailProduct.prix,
    });
  }

  submitMyReview(): void {
    if (!this.detailProduct || this.reviewSubmitting) {
      return;
    }
    this.reviewSubmitting = true;
    this.prismApi
      .upsertMyProductReview(this.detailProduct.id, {
        rating: this.reviewFormRating,
        comment: this.reviewFormComment.trim() || undefined,
      })
      .subscribe({
        next: (summary) => {
          this.detailReviewSummary = summary;
          this.reviewSubmitting = false;
        },
        error: () => {
          this.detailReviewsError = 'Unable to save your review.';
          this.reviewSubmitting = false;
        },
      });
  }

  deleteMyReview(): void {
    if (!this.detailProduct || this.reviewSubmitting) {
      return;
    }
    this.reviewSubmitting = true;
    this.prismApi.deleteMyProductReview(this.detailProduct.id).subscribe({
      next: (summary) => {
        this.detailReviewSummary = summary;
        this.reviewFormRating = 5;
        this.reviewFormComment = '';
        this.reviewSubmitting = false;
      },
      error: () => {
        this.detailReviewsError = 'Unable to delete your review.';
        this.reviewSubmitting = false;
      },
    });
  }

  get myReviewExists(): boolean {
    return !!this.detailReviewSummary?.reviews?.some((r) => r.mine);
  }

  get roundedAverageRating(): number {
    const avg = this.detailReviewSummary?.averageRating ?? 0;
    return Math.round(avg * 10) / 10;
  }

  starsArray(value: number): number[] {
    return Array.from({ length: value }, (_, i) => i);
  }

  loadRecommendations(): void {
    this.prismApi.getMyProductRecommendations(6).subscribe({
      next: (rows: ProductRecommendationResponse[]) => {
        this.recommendedProducts = (rows ?? []).map((p) => ({
          id: p.productId,
          name: p.libelle,
          category: p.categorieNom ?? 'Uncategorized',
          price: p.prix,
          stock: p.stock,
          imageUrl: resolveStoreImageUrl(p.imageName),
          score: Math.round((p.score ?? 0) * 100),
          reason: p.reason ?? 'Personalized recommendation',
        }));
      },
      error: () => {
        this.recommendedProducts = [];
      },
    });
  }

  loadApprovedExternalProducts(): void {
    this.prismApi.getApprovedExternalProducts().subscribe({
      next: (rows: ExternalProductResponse[]) => {
        this.approvedExternalProducts = (rows ?? []).slice(0, 6).map((p) => ({
          id: p.id,
          name: p.externalName,
          category: p.externalCategory,
          price: p.externalPrice,
          imageUrl: resolveStoreImageUrl(p.externalImageUrl),
          aiScore: Math.round((p.aiScore ?? 0) * 100),
          reason: p.reason ?? 'Approved imported product',
        }));
      },
      error: () => {
        this.approvedExternalProducts = [];
      },
    });
  }

  onRecoImageError(id: number): void {
    const row = this.recommendedProducts.find((r) => r.id === id);
    if (row) {
      row.imageUrl = null;
    }
  }

  onImportedImageError(id: number): void {
    const row = this.approvedExternalProducts.find((r) => r.id === id);
    if (row) {
      row.imageUrl = null;
    }
  }

  private mapProduct(p: ProductResponse): StoreProductRow {
    return {
      id: p.id,
      name: p.libelle,
      category: p.categorieNom ?? 'Uncategorized',
      price: p.prix,
      stock: p.stock,
      imageUrl: resolveStoreImageUrl(p.imageName),
      sourceType: p.sourceType,
      stockStatus: p.stockStatus,
      averageRating: p.averageRating,
      reviewCount: p.reviewCount,
    };
  }

  private loadProductReviews(productId: number): void {
    this.detailReviewsLoading = true;
    this.detailReviewsError = '';
    this.prismApi.getProductReviews(productId).subscribe({
      next: (summary) => {
        this.detailReviewSummary = summary;
        const mine = (summary.reviews ?? []).find((r) => r.mine);
        if (mine) {
          this.reviewFormRating = mine.rating;
          this.reviewFormComment = mine.comment ?? '';
        } else {
          this.reviewFormRating = 5;
          this.reviewFormComment = '';
        }
        this.detailReviewsLoading = false;
      },
      error: () => {
        this.detailReviewsError = 'Unable to load reviews.';
        this.detailReviewsLoading = false;
      },
    });
  }
}
