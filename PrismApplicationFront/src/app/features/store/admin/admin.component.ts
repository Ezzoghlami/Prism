import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import {
  ExternalImportStatus,
  ExternalProductResponse,
  OrderResponse,
  PrismApiService,
  ProductResponse
} from '../../../services/prism-api.service';
import { isPlatformBrowser } from '@angular/common';
import { Subscription } from 'rxjs';
import { resolveStoreImageUrl } from '../store-image.util';

@Component({
  selector: 'app-store-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class StoreAdminComponent implements OnInit, OnDestroy {
  categories: Array<{ id: number; nom: string; active: boolean }> = [];
  products: ProductResponse[] = [];
  orders: OrderResponse[] = [];
  externalProducts: ExternalProductResponse[] = [];
  invoiceSettings: any = null;

  newCategoryName = '';
  newProduct = {
    libelle: '',
    prix: 0,
    stock: 0,
    ref: '',
    imageName: '',
    categorieId: 0,
  };
  selectedImageFile: File | null = null;
  loading = false;
  message = '';
  error = '';
  productStockDraft: Record<number, number> = {};
  productSearch = '';
  productCategoryFilter = 0;
  productStockFilter: 'all' | 'low' | 'out' = 'all';
  productPageSize = 6;
  productPage = 1;
  orderSearch = '';
  orderStatusFilter: 'all' | 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED' = 'all';
  orderPageSize = 8;
  orderPage = 1;
  externalStatusFilter: ExternalImportStatus | 'ALL' = 'ALL';
  externalImportSource = 'manual-import';
  selectedExternalImportFile: File | null = null;
  externalPublishStockDraft: Record<number, number> = {};
  externalPublishImageDraft: Record<number, string> = {};
  pendingExternalPublish: { id: number; name: string; stock: number; imageUrl: string } | null = null;
  selectedOrderDetails: OrderResponse | null = null;

  showEditProductModal = false;
  editingProductId: number | null = null;
  editProduct = {
    libelle: '',
    prix: 0,
    stock: 0,
    ref: '',
    imageName: '',
    categorieId: 0,
  };
  editImageFile: File | null = null;
  pendingProductDelete: { productId: number; productLabel: string } | null = null;
  pendingOrderStatusChange: { orderId: number; status: 'CANCELLED' | 'REFUNDED' } | null = null;
  activeSection: 'dashboard' | 'categories' | 'products' | 'orders' | 'invoice' | 'external' = 'dashboard';
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private navSub?: Subscription;

  constructor(
    private prismApi: PrismApiService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.syncSectionFromUrl(this.router.url);
    this.navSub = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.syncSectionFromUrl(event.urlAfterRedirects);
      }
    });
    this.refreshAll();
    this.refreshTimer = setInterval(() => {
      this.refreshAll();
    }, 12000);
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
  }

  private syncSectionFromUrl(url: string): void {
    if (url.includes('/admin/store/categories')) {
      this.activeSection = 'categories';
      return;
    }
    if (url.includes('/admin/store/products')) {
      this.activeSection = 'products';
      return;
    }
    if (url.includes('/admin/store/orders-admin')) {
      this.activeSection = 'orders';
      return;
    }
    if (url.includes('/admin/store/invoice-settings')) {
      this.activeSection = 'invoice';
      return;
    }
    if (url.includes('/admin/store/external-products')) {
      this.activeSection = 'external';
      return;
    }
    this.activeSection = 'dashboard';
  }

  isSectionActive(section: 'dashboard' | 'categories' | 'products' | 'orders' | 'invoice' | 'external'): boolean {
    return this.activeSection === section;
  }

  refreshAll(): void {
    this.loading = true;
    this.error = '';
    this.message = '';

    this.prismApi.getAllOrders().subscribe({
      next: (rows) => {
        this.orders = (rows ?? []).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        this.normalizeOrderPagination();
        this.loading = false;
      },
      error: () => {
        this.orders = [];
        this.loading = false;
      }
    });

    this.prismApi.getCategories(true).subscribe({
      next: (rows: any) => {
        this.categories = (rows ?? []) as Array<{ id: number; nom: string; active: boolean }>;
      }
    });
    this.prismApi.getProducts(0, 50).subscribe({
      next: (page) => {
        this.products = page.content ?? [];
        this.productStockDraft = {};
        this.products.forEach((p) => {
          this.productStockDraft[p.id] = p.stock;
        });
        this.normalizeProductPagination();
      }
    });
    this.loadExternalProducts();
    this.prismApi.getInvoicePdfSettings().subscribe({
      next: (settings) => {
        this.invoiceSettings = settings;
      },
      error: () => {}
    });
  }

  loadExternalProducts(): void {
    const status = this.externalStatusFilter === 'ALL' ? undefined : this.externalStatusFilter;
    this.prismApi.getAdminExternalProducts(status).subscribe({
      next: (rows) => {
        this.externalProducts = rows ?? [];
        this.externalPublishStockDraft = {};
        this.externalPublishImageDraft = {};
        this.externalProducts.forEach((item) => {
          this.externalPublishStockDraft[item.id] = 10;
          this.externalPublishImageDraft[item.id] = item.externalImageUrl ?? '';
        });
      },
      error: () => {
        this.externalProducts = [];
      }
    });
  }

  onExternalStatusFilterChanged(): void {
    this.loadExternalProducts();
  }

  onExternalImportFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedExternalImportFile = input.files?.[0] ?? null;
  }

  importExternalProducts(): void {
    if (!this.selectedExternalImportFile) {
      this.error = 'Please select a JSON or CSV file first.';
      return;
    }
    this.prismApi.importExternalProducts(this.selectedExternalImportFile, this.externalImportSource).subscribe({
      next: (res) => {
        this.message = `${res.importedCount} external products imported.`;
        this.selectedExternalImportFile = null;
        this.loadExternalProducts();
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'External product import failed.';
      }
    });
  }

  analyzeExternalProducts(): void {
    this.prismApi.analyzeExternalProducts().subscribe({
      next: (res) => {
        this.message = res.message ?? `${res.analyzedCount} products analyzed.`;
        this.loadExternalProducts();
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'External product analyze failed.';
      }
    });
  }

  approveExternalProduct(id: number): void {
    this.prismApi.approveExternalProduct(id).subscribe({
      next: () => {
        this.message = `External product #${id} approved.`;
        this.loadExternalProducts();
      },
      error: () => {
        this.error = 'Approve failed.';
      }
    });
  }

  rejectExternalProduct(id: number): void {
    this.prismApi.rejectExternalProduct(id).subscribe({
      next: () => {
        this.message = `External product #${id} rejected.`;
        this.loadExternalProducts();
      },
      error: () => {
        this.error = 'Reject failed.';
      }
    });
  }

  requestPublishExternalProduct(item: ExternalProductResponse): void {
    const initialStock = Number(this.externalPublishStockDraft[item.id] ?? 10);
    if (Number.isNaN(initialStock) || initialStock < 0) {
      this.error = 'Initial stock must be a positive number.';
      return;
    }
    const imageUrl = (this.externalPublishImageDraft[item.id] ?? '').trim();
    this.pendingExternalPublish = {
      id: item.id,
      name: item.externalName,
      stock: initialStock,
      imageUrl,
    };
  }

  cancelExternalPublish(): void {
    this.pendingExternalPublish = null;
  }

  confirmExternalPublish(): void {
    if (!this.pendingExternalPublish) {
      return;
    }
    const { id, stock, imageUrl } = this.pendingExternalPublish;
    this.pendingExternalPublish = null;
    this.prismApi.publishExternalProduct(id, stock, imageUrl).subscribe({
      next: (res) => {
        this.message = `External product #${id} published with stock ${stock} as internal product #${res.publishedProductId}.`;
        this.refreshAll();
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Publish to internal catalog failed.';
      }
    });
  }

  onExternalPublishImageFileSelected(itemId: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.prismApi.uploadProductImage(file).subscribe({
      next: (imageName) => {
        this.externalPublishImageDraft[itemId] = imageName;
        this.message = `Image uploaded for external product #${itemId}.`;
      },
      error: () => {
        this.error = 'Image upload failed.';
      }
    });
  }

  createCategory(): void {
    if (!this.newCategoryName.trim()) {
      this.error = 'Category name is required.';
      return;
    }
    this.prismApi.createCategory({ nom: this.newCategoryName.trim() }).subscribe({
      next: () => {
        this.newCategoryName = '';
        this.message = 'Category created.';
        this.refreshAll();
      },
      error: () => {
        this.error = 'Category creation failed.';
      }
    });
  }

  toggleCategory(categoryId: number): void {
    this.prismApi.toggleCategoryStatus(categoryId).subscribe({
      next: () => {
        this.message = 'Category status updated.';
        this.refreshAll();
      },
      error: () => {
        this.error = 'Category toggle failed.';
      }
    });
  }

  deleteCategory(categoryId: number): void {
    this.prismApi.deleteCategory(categoryId).subscribe({
      next: () => {
        this.message = 'Category deleted.';
        this.refreshAll();
      },
      error: () => {
        this.error = 'Category deletion failed.';
      }
    });
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedImageFile = input.files?.[0] ?? null;
  }

  createProduct(): void {
    const submitProduct = () => {
      this.prismApi.createProduct({
        libelle: this.newProduct.libelle,
        prix: Number(this.newProduct.prix),
        stock: Number(this.newProduct.stock),
        ref: this.newProduct.ref,
        imageName: this.newProduct.imageName || null,
        categorieId: Number(this.newProduct.categorieId),
      }).subscribe({
        next: () => {
          this.message = 'Product created.';
          this.newProduct = { libelle: '', prix: 0, stock: 0, ref: '', imageName: '', categorieId: 0 };
          this.selectedImageFile = null;
          this.productPage = 1;
          this.refreshAll();
        },
        error: () => {
          this.error = 'Product creation failed.';
        }
      });
    };

    if (this.selectedImageFile) {
      this.prismApi.uploadProductImage(this.selectedImageFile).subscribe({
        next: (imageName) => {
          this.newProduct.imageName = imageName;
          submitProduct();
        },
        error: () => {
          this.error = 'Image upload failed.';
        }
      });
      return;
    }
    submitProduct();
  }

  deleteProduct(productId: number): void {
    this.prismApi.deleteProduct(productId).subscribe({
      next: () => {
        this.message = 'Product deleted.';
        this.refreshAll();
      },
      error: () => {
        this.error = 'Product deletion failed.';
      }
    });
  }

  requestProductDelete(product: ProductResponse): void {
    this.pendingProductDelete = {
      productId: product.id,
      productLabel: product.libelle,
    };
  }

  cancelProductDelete(): void {
    this.pendingProductDelete = null;
  }

  confirmProductDelete(): void {
    if (!this.pendingProductDelete) {
      return;
    }
    const productId = this.pendingProductDelete.productId;
    this.pendingProductDelete = null;
    this.deleteProduct(productId);
  }

  get filteredProducts(): ProductResponse[] {
    const search = this.productSearch.trim().toLowerCase();
    return this.products.filter((p) => {
      const bySearch =
        !search ||
        p.libelle.toLowerCase().includes(search) ||
        (p.ref ?? '').toLowerCase().includes(search) ||
        (p.categorieNom ?? '').toLowerCase().includes(search);
      const selectedCategoryName = this.categories.find((c) => c.id === this.productCategoryFilter)?.nom ?? '';
      const byCategory =
        this.productCategoryFilter === 0 ||
        p.categorieId === this.productCategoryFilter ||
        (selectedCategoryName && (p.categorieNom ?? '').toLowerCase() === selectedCategoryName.toLowerCase());
      const byStock =
        this.productStockFilter === 'all' ||
        (this.productStockFilter === 'out' && p.stock <= 0) ||
        (this.productStockFilter === 'low' && p.stock > 0 && p.stock < 10);
      return bySearch && byCategory && byStock;
    });
  }

  get totalProductPages(): number {
    return Math.max(1, Math.ceil(this.filteredProducts.length / this.productPageSize));
  }

  get pagedProducts(): ProductResponse[] {
    const start = (this.productPage - 1) * this.productPageSize;
    return this.filteredProducts.slice(start, start + this.productPageSize);
  }

  onProductFiltersChanged(): void {
    this.productPage = 1;
    this.normalizeProductPagination();
  }

  setProductPage(nextPage: number): void {
    this.productPage = Math.min(this.totalProductPages, Math.max(1, nextPage));
  }

  private normalizeProductPagination(): void {
    if (this.productPage > this.totalProductPages) {
      this.productPage = this.totalProductPages;
    }
    if (this.productPage < 1) {
      this.productPage = 1;
    }
  }

  openEditProductModal(product: ProductResponse): void {
    this.editingProductId = product.id;
    this.editProduct = {
      libelle: product.libelle,
      prix: Number(product.prix),
      stock: Number(product.stock),
      ref: product.ref ?? '',
      imageName: product.imageName ?? '',
      categorieId: product.categorieId ?? this.resolveCategoryIdFromName(product.categorieNom),
    };
    this.editImageFile = null;
    this.showEditProductModal = true;
  }

  closeEditProductModal(): void {
    this.showEditProductModal = false;
    this.editingProductId = null;
    this.editImageFile = null;
  }

  onEditImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.editImageFile = input.files?.[0] ?? null;
  }

  saveEditedProduct(): void {
    if (!this.editingProductId) {
      return;
    }

    const submit = () => {
      this.prismApi.updateProduct(this.editingProductId as number, {
        libelle: this.editProduct.libelle,
        prix: Number(this.editProduct.prix),
        stock: Number(this.editProduct.stock),
        ref: this.editProduct.ref,
        imageName: this.editProduct.imageName || null,
        categorieId: Number(this.editProduct.categorieId),
      }).subscribe({
        next: () => {
          this.message = 'Product updated.';
          this.closeEditProductModal();
          this.refreshAll();
        },
        error: () => {
          this.error = 'Product update failed.';
        }
      });
    };

    if (this.editImageFile) {
      this.prismApi.uploadProductImage(this.editImageFile).subscribe({
        next: (imageName) => {
          this.editProduct.imageName = imageName;
          submit();
        },
        error: () => {
          this.error = 'Image upload failed.';
        }
      });
      return;
    }

    submit();
  }

  updateStock(productId: number): void {
    const stock = Number(this.productStockDraft[productId]);
    if (Number.isNaN(stock) || stock < 0) {
      this.error = 'Stock must be a positive number.';
      return;
    }

    this.prismApi.updateProductStock(productId, stock).subscribe({
      next: () => {
        this.message = `Stock updated for product #${productId}.`;
        this.refreshAll();
      },
      error: () => {
        this.error = 'Stock update failed.';
      }
    });
  }

  addStock(productId: number, delta: number): void {
    const current = Number(this.productStockDraft[productId] ?? 0);
    this.productStockDraft[productId] = Math.max(0, current + delta);
  }

  get filteredOrders(): OrderResponse[] {
    const search = this.orderSearch.trim().toLowerCase();
    return this.orders.filter((o) => {
      const byStatus = this.orderStatusFilter === 'all' || o.status === this.orderStatusFilter;
      const bySearch =
        !search ||
        String(o.id).includes(search) ||
        (o.firstname ?? '').toLowerCase().includes(search) ||
        (o.lastname ?? '').toLowerCase().includes(search) ||
        (o.email ?? '').toLowerCase().includes(search) ||
        (o.tel ?? '').toLowerCase().includes(search) ||
        (o.city ?? '').toLowerCase().includes(search);
      return byStatus && bySearch;
    });
  }

  get totalOrderPages(): number {
    return Math.max(1, Math.ceil(this.filteredOrders.length / this.orderPageSize));
  }

  get pagedOrders(): OrderResponse[] {
    const start = (this.orderPage - 1) * this.orderPageSize;
    return this.filteredOrders.slice(start, start + this.orderPageSize);
  }

  onOrderFiltersChanged(): void {
    this.orderPage = 1;
    this.normalizeOrderPagination();
  }

  setOrderPage(nextPage: number): void {
    this.orderPage = Math.min(this.totalOrderPages, Math.max(1, nextPage));
  }

  private normalizeOrderPagination(): void {
    if (this.orderPage > this.totalOrderPages) {
      this.orderPage = this.totalOrderPages;
    }
    if (this.orderPage < 1) {
      this.orderPage = 1;
    }
  }

  setOrderStatus(orderId: number, status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'): void {
    this.prismApi.updateOrderStatus(orderId, status).subscribe({
      next: () => {
        this.message = `Order #${orderId} updated to ${status}.`;
        this.refreshAll();
      },
      error: () => {
        this.error = 'Order status update failed.';
      }
    });
  }

  requestSensitiveOrderStatusChange(orderId: number, status: 'CANCELLED' | 'REFUNDED'): void {
    this.pendingOrderStatusChange = { orderId, status };
  }

  cancelSensitiveOrderStatusChange(): void {
    this.pendingOrderStatusChange = null;
  }

  confirmSensitiveOrderStatusChange(): void {
    if (!this.pendingOrderStatusChange) {
      return;
    }
    const { orderId, status } = this.pendingOrderStatusChange;
    this.pendingOrderStatusChange = null;
    this.setOrderStatus(orderId, status);
  }

  downloadInvoice(orderId: number): void {
    this.prismApi.getOrderInvoice(orderId, 'attachment').subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-order-${orderId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.error = 'Invoice download failed.';
      }
    });
  }

  openOrderDetails(order: OrderResponse): void {
    this.selectedOrderDetails = order;
  }

  closeOrderDetails(): void {
    this.selectedOrderDetails = null;
  }

  saveInvoiceSettings(): void {
    if (!this.invoiceSettings) {
      return;
    }
    this.prismApi.updateInvoicePdfSettings(this.invoiceSettings).subscribe({
      next: () => {
        this.message = 'Invoice settings saved.';
      },
      error: () => {
        this.error = 'Failed to save invoice settings.';
      }
    });
  }

  previewInvoiceSettings(): void {
    if (!this.invoiceSettings) {
      return;
    }
    this.prismApi.previewInvoicePdfSettings(this.invoiceSettings).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.error = 'Invoice preview failed.';
      }
    });
  }

  resolveProductImageUrl(imageName?: string | null): string | null {
    return resolveStoreImageUrl(imageName);
  }

  getCategoryName(categorieId?: number | null): string {
    if (!categorieId) {
      return 'Uncategorized';
    }
    return this.categories.find((c) => c.id === categorieId)?.nom ?? 'Uncategorized';
  }

  getProductCategoryLabel(product: ProductResponse): string {
    if (product.categorieNom) {
      return product.categorieNom;
    }
    return this.getCategoryName(product.categorieId);
  }

  getOrderCustomerLabel(order: OrderResponse): string {
    const fullName = `${order.firstname ?? ''} ${order.lastname ?? ''}`.trim();
    if (fullName) {
      return fullName;
    }
    if (order.email) {
      return order.email;
    }
    return 'Unknown customer';
  }

  private resolveCategoryIdFromName(categoryName?: string | null): number {
    if (!categoryName) {
      return 0;
    }
    return this.categories.find((c) => c.nom.toLowerCase() === categoryName.toLowerCase())?.id ?? 0;
  }
}
