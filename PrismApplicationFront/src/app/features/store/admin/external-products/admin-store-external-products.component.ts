import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ExternalImportStatus, ExternalProductResponse, ExternalProductStatsResponse } from '../../../../services/prism-api.service';
import { resolveStoreImageUrl } from '../../store-image.util';
import { AdminStoreApiService } from '../admin-store-api.service';

@Component({
  selector: 'app-admin-store-external-products',
  templateUrl: './admin-store-external-products.component.html',
  styleUrls: ['./admin-store-external-products.component.css'],
})
export class AdminStoreExternalProductsComponent implements OnInit {
  loading = true;
  message = '';
  error = '';
  stats: ExternalProductStatsResponse | null = null;
  products: ExternalProductResponse[] = [];
  selectedIds = new Set<number>();

  source = 'manual-import';
  selectedFile: File | null = null;
  status: '' | ExternalImportStatus = '';
  sourceFilter = '';
  q = '';
  minScore: number | null = null;
  maxScore: number | null = null;
  page = 0;
  size = 12;
  totalPages = 1;
  totalElements = 0;
  previewProduct: ExternalProductResponse | null = null;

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
    this.adminApi.getExternalStats().subscribe({
      next: (stats) => (this.stats = stats),
      error: () => (this.stats = null),
    });

    this.adminApi
      .searchExternalProducts({
        status: this.status || undefined,
        source: this.sourceFilter || undefined,
        q: this.q || undefined,
        minScore: this.minScore ?? undefined,
        maxScore: this.maxScore ?? undefined,
        page: this.page,
        size: this.size,
        sort: 'createdAt,desc',
      })
      .subscribe({
        next: (res) => {
          this.products = res.content ?? [];
          this.totalPages = Math.max(1, res.totalPages ?? 1);
          this.totalElements = res.totalElements ?? this.products.length;
          this.loading = false;
        },
        error: () => {
          this.error = 'Unable to load external moderation queue.';
          this.loading = false;
        },
      });
  }

  setPage(page: number): void {
    const next = Math.max(0, Math.min(page, this.totalPages - 1));
    if (next === this.page) {
      return;
    }
    this.page = next;
    this.load();
  }

  onFilterChanged(): void {
    this.page = 0;
    this.load();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  import(): void {
    if (!this.selectedFile) {
      this.error = 'Please select an import file.';
      return;
    }
    this.adminApi.importExternalProducts(this.selectedFile, this.source).subscribe({
      next: (res) => {
        this.message = `${res.importedCount} products imported from ${res.source}.`;
        this.selectedFile = null;
        this.load();
      },
      error: () => {
        this.error = 'Import failed.';
      },
    });
  }

  analyze(): void {
    this.adminApi.analyzeExternalProducts().subscribe({
      next: (res) => {
        this.message = res.message;
        this.load();
      },
      error: () => {
        this.error = 'AI analyze failed.';
      },
    });
  }

  approve(id: number): void {
    this.adminApi.approveExternalProduct(id).subscribe({
      next: () => {
        this.message = `Product #${id} approved.`;
        this.load();
      },
      error: () => (this.error = 'Approve failed.'),
    });
  }

  reject(id: number): void {
    this.adminApi.rejectExternalProduct(id).subscribe({
      next: () => {
        this.message = `Product #${id} rejected.`;
        this.load();
      },
      error: () => (this.error = 'Reject failed.'),
    });
  }

  publish(row: ExternalProductResponse): void {
    this.adminApi.publishExternalProduct(row.id, 10, row.externalImageUrl).subscribe({
      next: () => {
        this.message = `Product #${row.id} published to internal catalog.`;
        this.load();
      },
      error: () => (this.error = 'Publish failed.'),
    });
  }

  toggleSelection(id: number, checked: boolean): void {
    if (checked) {
      this.selectedIds.add(id);
    } else {
      this.selectedIds.delete(id);
    }
  }

  bulkAction(action: 'APPROVE' | 'REJECT'): void {
    const ids = Array.from(this.selectedIds);
    if (!ids.length) {
      this.error = 'Select at least one row first.';
      return;
    }
    this.adminApi.bulkExternalStatus({ ids, action }).subscribe({
      next: (res) => {
        this.message = `${res.processed} / ${res.requested} rows processed.`;
        this.selectedIds.clear();
        this.load();
      },
      error: () => {
        this.error = 'Bulk operation failed.';
      },
    });
  }

  openPreview(row: ExternalProductResponse): void {
    this.previewProduct = row;
  }

  closePreview(): void {
    this.previewProduct = null;
  }

  resolveImage(imageName?: string | null): string | null {
    return resolveStoreImageUrl(imageName);
  }
}
