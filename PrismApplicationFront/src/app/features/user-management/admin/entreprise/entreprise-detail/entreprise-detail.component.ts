import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Entreprise, EntrepriseService } from '../../../../../services/Entreprise.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { rewriteLocalAssetUrl } from '../../../../../utils/media-url';

@Component({
  selector: 'app-entreprise-detail',
  templateUrl: './entreprise-detail.component.html',
  styleUrls: ['../../user-detail/user-detail.component.css'] // Reusing the same refined CV style
})
export class EntrepriseDetailComponent implements OnInit {

  entreprise: Entreprise | null = null;
  loading = false;
  errorMsg = '';

  // Preview
  showPreviewModal = false;
  previewUrl: SafeResourceUrl | string = '';
  previewType: 'image' | 'pdf' | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private entrepriseService: EntrepriseService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadEntreprise(+id);
    }
  }

  loadEntreprise(id: number): void {
    this.loading = true;
    this.entrepriseService.getById(id).subscribe({
      next: (data) => {
        this.entreprise = data;
        this.loading = false;
      },
      error: () => {
        this.errorMsg = 'Failed to load company details.';
        this.loading = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/entreprises']);
  }

  onEdit(): void {
    if (this.entreprise?.idEntreprise) {
      this.router.navigate(['/admin/entreprises', this.entreprise.idEntreprise, 'edit']);
    }
  }

  onApprove(): void {
    if (!this.entreprise?.idEntreprise) return;
    this.loading = true;
    this.entrepriseService.approve(this.entreprise.idEntreprise).subscribe({
      next: () => {
        if (this.entreprise) this.entreprise.statut = 'ACTIVE';
        this.loading = false;
      },
      error: () => {
        this.errorMsg = 'Failed to approve enterprise.';
        this.loading = false;
      }
    });
  }

  onReject(): void {
    if (!this.entreprise?.idEntreprise) return;
    this.loading = true;
    this.entrepriseService.reject(this.entreprise.idEntreprise).subscribe({
      next: () => {
        if (this.entreprise) this.entreprise.statut = 'BLOCKED';
        this.loading = false;
      },
      error: () => {
        this.errorMsg = 'Failed to reject enterprise.';
        this.loading = false;
      }
    });
  }

  // Preview Logic
  openPreview(url: string): void {
    if (!url) return;
    const resolved = rewriteLocalAssetUrl(url) ?? url;
    this.previewUrl = resolved;
    this.previewType = resolved.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image';

    if (this.previewType === 'pdf') {
      this.previewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(resolved);
    }

    this.showPreviewModal = true;
  }

  closePreview(): void {
    this.showPreviewModal = false;
    this.previewUrl = '';
    this.previewType = null;
  }

  downloadFile(url: string): void {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = url.split('/').pop() || 'document';
    a.click();
  }
}
