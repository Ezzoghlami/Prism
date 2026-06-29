import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CategoryResponse, ProductResponse } from '../../../../services/prism-api.service';
import { resolveStoreImageUrl } from '../../store-image.util';
import { AdminStoreApiService } from '../admin-store-api.service';

@Component({
  selector: 'app-admin-store-products',
  templateUrl: './admin-store-products.component.html',
  styleUrls: ['./admin-store-products.component.css'],
})
export class AdminStoreProductsComponent implements OnInit {
  loading = true;
  message = '';
  error = '';
  categories: CategoryResponse[] = [];
  products: ProductResponse[] = [];

  viewMode: 'table' | 'grid' = 'table';
  search = '';
  categoryId = 0;
  sort = 'updatedAt,desc';
  page = 0;
  size = 12;
  totalPages = 1;
  totalElements = 0;

  showForm = false;
  editing: ProductResponse | null = null;
  imageFile: File | null = null;
  form = {
    libelle: '',
    prix: 0,
    stock: 0,
    featured: false,
    ref: '',
    imageName: '',
    categorieId: 0,
  };
  reviewPanelOpen = false;
  reviewPanelProduct: ProductResponse | null = null;
  reviewPanelLoading = false;
  reviewPanelError = '';
  reviewRows: Array<{ id: number; authorName: string; rating: number; comment?: string; updatedAt: string }> = [];

  constructor(
    private adminApi: AdminStoreApiService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.loadCategories();
    this.loadProducts();
  }

  loadCategories(): void {
    this.adminApi.getCategories(true).subscribe({
      next: (rows) => (this.categories = rows ?? []),
      error: () => (this.categories = []),
    });
  }

  loadProducts(): void {
    this.loading = true;
    this.adminApi.searchProducts({
      q: this.search || undefined,
      categorieId: this.categoryId || undefined,
      onlyActiveCategory: false,
      page: this.page,
      size: this.size,
      sort: this.sort,
    }).subscribe({
      next: (page) => {
        this.products = page.content ?? [];
        this.totalPages = Math.max(1, page.totalPages ?? 1);
        this.totalElements = page.totalElements ?? this.products.length;
        this.loading = false;
      },
      error: () => {
        this.error = 'Unable to load products.';
        this.loading = false;
      },
    });
  }

  get featuredCount(): number {
    return this.products.filter((p) => p.featured).length;
  }

  get lowStockCount(): number {
    return this.products.filter((p) => p.stock > 0 && p.stock < 5).length;
  }

  get outOfStockCount(): number {
    return this.products.filter((p) => p.stock <= 0).length;
  }

  resolveProductImageUrl(imageName?: string | null): string | null {
    return resolveStoreImageUrl(imageName);
  }

  onFiltersChanged(): void {
    this.page = 0;
    this.loadProducts();
  }

  setPage(page: number): void {
    const next = Math.max(0, Math.min(page, this.totalPages - 1));
    if (next === this.page) {
      return;
    }
    this.page = next;
    this.loadProducts();
  }

  openCreate(): void {
    this.editing = null;
    this.form = { libelle: '', prix: 0, stock: 0, featured: false, ref: '', imageName: '', categorieId: 0 };
    this.imageFile = null;
    this.showForm = true;
  }

  openEdit(product: ProductResponse): void {
    this.editing = product;
    this.form = {
      libelle: product.libelle,
      prix: product.prix,
      stock: product.stock,
      featured: !!product.featured,
      ref: product.ref ?? '',
      imageName: product.imageName ?? '',
      categorieId: product.categorieId ?? 0,
    };
    this.imageFile = null;
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.imageFile = input.files?.[0] ?? null;
  }

  saveProduct(): void {
    if (!this.form.libelle.trim() || !this.form.ref.trim() || !this.form.categorieId) {
      this.error = 'Name, reference and category are required.';
      return;
    }

    const submit = () => {
      const payload = {
        libelle: this.form.libelle.trim(),
        prix: Number(this.form.prix),
        stock: Number(this.form.stock),
        featured: this.form.featured,
        ref: this.form.ref.trim(),
        imageName: this.form.imageName || null,
        categorieId: Number(this.form.categorieId),
      };
      const req = this.editing ? this.adminApi.updateProduct(this.editing.id, payload) : this.adminApi.createProduct(payload);
      req.subscribe({
        next: () => {
          this.message = this.editing ? 'Product updated.' : 'Product created.';
          this.showForm = false;
          this.loadProducts();
        },
        error: () => {
          this.error = this.editing ? 'Product update failed.' : 'Product creation failed.';
        },
      });
    };

    if (this.imageFile) {
      this.adminApi.uploadProductImage(this.imageFile).subscribe({
        next: (name) => {
          this.form.imageName = name;
          submit();
        },
        error: () => {
          this.error = 'Image upload failed.';
        },
      });
      return;
    }
    submit();
  }

  deleteProduct(id: number): void {
    this.adminApi.deleteProduct(id).subscribe({
      next: () => {
        this.message = 'Product deleted.';
        this.loadProducts();
      },
      error: () => {
        this.error = 'Product deletion failed.';
      },
    });
  }

  saveStock(product: ProductResponse, stock: number): void {
    this.adminApi.updateProductStock(product.id, Number(stock)).subscribe({
      next: () => {
        this.message = `Stock updated for #${product.id}.`;
        this.loadProducts();
      },
      error: () => {
        this.error = 'Stock update failed.';
      },
    });
  }

  toggleFeatured(product: ProductResponse): void {
    this.adminApi.toggleProductFeatured(product.id).subscribe({
      next: () => {
        this.message = `Featured state updated for #${product.id}.`;
        this.loadProducts();
      },
      error: () => {
        this.error = 'Unable to update featured state.';
      },
    });
  }

  stockBadgeClass(product: ProductResponse): string {
    if (product.stockStatus === 'OUT_OF_STOCK') {
      return 'bg-rose-100 text-rose-700';
    }
    if (product.stockStatus === 'LOW_STOCK') {
      return 'bg-amber-100 text-amber-700';
    }
    return 'bg-emerald-100 text-emerald-700';
  }

  stockBadgeLabel(product: ProductResponse): string {
    if (product.stockStatus === 'OUT_OF_STOCK') {
      return 'OUT_OF_STOCK';
    }
    if (product.stockStatus === 'LOW_STOCK') {
      return 'LOW_STOCK';
    }
    return 'IN_STOCK';
  }

  openReviews(product: ProductResponse): void {
    this.reviewPanelOpen = true;
    this.reviewPanelProduct = product;
    this.reviewPanelLoading = true;
    this.reviewPanelError = '';
    this.reviewRows = [];
    this.adminApi.getProductReviews(product.id).subscribe({
      next: (summary) => {
        this.reviewRows = summary.reviews ?? [];
        this.reviewPanelLoading = false;
      },
      error: () => {
        this.reviewPanelError = 'Unable to load product reviews.';
        this.reviewPanelLoading = false;
      },
    });
  }

  closeReviews(): void {
    this.reviewPanelOpen = false;
    this.reviewPanelProduct = null;
    this.reviewPanelError = '';
    this.reviewRows = [];
  }

  deleteReviewAsAdmin(reviewId: number): void {
    this.adminApi.deleteProductReviewAsAdmin(reviewId).subscribe({
      next: () => {
        this.reviewRows = this.reviewRows.filter((r) => r.id !== reviewId);
        this.message = 'Review removed.';
        this.loadProducts();
      },
      error: () => {
        this.reviewPanelError = 'Unable to delete review.';
      },
    });
  }

  starsArray(value: number): number[] {
    return Array.from({ length: value }, (_, i) => i);
  }
}
