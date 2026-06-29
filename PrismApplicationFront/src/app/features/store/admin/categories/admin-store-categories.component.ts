import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CategoryResponse, ProductResponse } from '../../../../services/prism-api.service';
import { AdminStoreApiService } from '../admin-store-api.service';

@Component({
  selector: 'app-admin-store-categories',
  templateUrl: './admin-store-categories.component.html',
  styleUrls: ['./admin-store-categories.component.css'],
})
export class AdminStoreCategoriesComponent implements OnInit {
  loading = true;
  saving = false;
  message = '';
  error = '';
  search = '';
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';

  categories: CategoryResponse[] = [];
  products: ProductResponse[] = [];
  filteredCategories: Array<CategoryResponse & { productsCount: number }> = [];
  private productsCountByCategory: Record<number, number> = {};

  showModal = false;
  editingId: number | null = null;
  formName = '';

  constructor(
    private adminApi: AdminStoreApiService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.message = '';
    this.adminApi.getCategories(true).subscribe({
      next: (cats) => {
        this.categories = cats ?? [];
        this.recomputeFilteredCategories();
        this.loading = false;
        this.loadProductsCountSafe();
      },
      error: () => {
        this.error = 'Unable to load categories.';
        this.loading = false;
      },
    });
  }

  private buildFilteredCategories(): Array<CategoryResponse & { productsCount: number }> {
    const s = this.search.trim().toLowerCase();
    return this.categories
      .map((c) => ({
        ...c,
        productsCount: this.productsCountByCategory[c.id] ?? 0,
      }))
      .filter((c) => {
        const bySearch = !s || (c.nom ?? '').toLowerCase().includes(s);
        const byStatus = this.statusFilter === 'ALL' || (this.statusFilter === 'ACTIVE' ? c.active : !c.active);
        return bySearch && byStatus;
      });
  }

  onFiltersChanged(): void {
    this.recomputeFilteredCategories();
  }

  get activeCategoriesCount(): number {
    return this.categories.filter((c) => c.active).length;
  }

  get inactiveCategoriesCount(): number {
    return this.categories.filter((c) => !c.active).length;
  }

  openCreate(): void {
    this.editingId = null;
    this.formName = '';
    this.showModal = true;
  }

  openEdit(category: CategoryResponse): void {
    this.editingId = category.id;
    this.formName = category.nom;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveCategory(): void {
    const name = this.formName.trim();
    if (!name) {
      this.error = 'Category name is required.';
      return;
    }
    this.saving = true;
    this.error = '';
    const req = this.editingId
      ? this.adminApi.updateCategory(this.editingId, { nom: name })
      : this.adminApi.createCategory({ nom: name });
    req.subscribe({
      next: () => {
        this.message = this.editingId ? 'Category updated.' : 'Category created.';
        this.saving = false;
        this.showModal = false;
        this.load();
      },
      error: () => {
        this.error = this.editingId ? 'Category update failed.' : 'Category creation failed.';
        this.saving = false;
      },
    });
  }

  toggleStatus(categoryId: number): void {
    this.adminApi.toggleCategoryStatus(categoryId).subscribe({
      next: () => {
        this.message = 'Category status updated.';
        this.load();
      },
      error: () => {
        this.error = 'Unable to update category status.';
      },
    });
  }

  deleteCategory(categoryId: number): void {
    this.adminApi.deleteCategory(categoryId).subscribe({
      next: () => {
        this.message = 'Category deleted.';
        this.load();
      },
      error: () => {
        this.error = 'Category deletion failed.';
      },
    });
  }

  private loadProductsCountSafe(): void {
    this.adminApi.searchProducts({ page: 0, size: 500, onlyActiveCategory: false }).subscribe({
      next: (page) => {
        this.products = page.content ?? [];
        this.productsCountByCategory = this.products.reduce<Record<number, number>>((acc, p) => {
          const categoryId = p.categorieId;
          if (typeof categoryId === 'number') {
            acc[categoryId] = (acc[categoryId] ?? 0) + 1;
          }
          return acc;
        }, {});
        this.recomputeFilteredCategories();
      },
      error: () => {
        this.products = [];
        this.productsCountByCategory = {};
        this.recomputeFilteredCategories();
      },
    });
  }

  private recomputeFilteredCategories(): void {
    this.filteredCategories = this.buildFilteredCategories();
  }
}
