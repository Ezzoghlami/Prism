import { Component, OnInit } from '@angular/core';
import {
  PrismApiService,
  TrainingProposalRequest,
  TrainingProposalResponse,
} from '../../../services/prism-api.service';

@Component({
  selector: 'app-prof-trainings',
  templateUrl: './prof-trainings.component.html',
  styleUrl: './prof-trainings.component.css',
})
export class ProfTrainingsComponent implements OnInit {
  trainings: TrainingProposalResponse[] = [];
  loading = false;
  saving = false;
  uploadingImage = false;
  error = '';
  success = '';
  toast = '';
  selectedImagePreview: string | null = null;

  editingId: number | null = null;
  form: TrainingProposalRequest = {
    title: '',
    description: '',
    imageName: '',
    price: 0,
    formatLabel: '',
    packLabel: '',
  };

  constructor(private prismApi: PrismApiService) {}

  ngOnInit(): void {
    this.loadTrainings();
  }

  loadTrainings(): void {
    this.loading = true;
    this.error = '';
    this.prismApi.getMyTrainingProposals().subscribe({
      next: (rows) => {
        this.trainings = rows ?? [];
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Unable to load your trainings.';
        this.loading = false;
      },
    });
  }

  editTraining(item: TrainingProposalResponse): void {
    this.editingId = item.id;
    this.form = {
      title: item.title,
      description: item.description,
      imageName: item.imageName ?? '',
      price: item.price,
      formatLabel: item.formatLabel ?? '',
      packLabel: item.packLabel ?? '',
    };
    this.success = '';
    this.error = '';
    this.selectedImagePreview = this.resolveImage(item.imageName);
  }

  cancelEdit(): void {
    this.editingId = null;
    this.resetForm();
  }

  saveTraining(): void {
    this.saving = true;
    this.error = '';
    this.success = '';
    const payload: TrainingProposalRequest = {
      ...this.form,
      title: this.form.title?.trim(),
      description: this.form.description?.trim(),
      imageName: this.form.imageName?.trim() || null,
      formatLabel: this.form.formatLabel?.trim() || null,
      packLabel: this.form.packLabel?.trim() || null,
      price: Number(this.form.price ?? 0),
    };

    const req$ = this.editingId
      ? this.prismApi.updateTrainingProposal(this.editingId, payload)
      : this.prismApi.createTrainingProposal(payload);

    req$.subscribe({
      next: () => {
        this.saving = false;
        this.success = this.editingId
          ? 'Training proposal updated and submitted for review.'
          : 'Training proposal submitted successfully.';
        this.toast = this.success;
        this.editingId = null;
        this.resetForm();
        this.loadTrainings();
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.error?.message ?? 'Unable to save training proposal.';
      },
    });
  }

  deleteTraining(id: number): void {
    if (!confirm('Delete this training proposal?')) {
      return;
    }
    this.prismApi.deleteTrainingProposal(id).subscribe({
      next: () => {
        this.success = 'Training proposal deleted.';
        this.toast = this.success;
        this.loadTrainings();
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Unable to delete training proposal.';
      },
    });
  }

  canEdit(item: TrainingProposalResponse): boolean {
    return item.status === 'PENDING' || item.status === 'REJECTED';
  }

  trackById(_: number, row: TrainingProposalResponse): number {
    return row.id;
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || !input.files.length) {
      return;
    }
    const file = input.files[0];
    const validMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validMime.includes(file.type)) {
      this.error = 'Invalid image type. Use PNG, JPG, or WEBP.';
      return;
    }
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      this.error = 'Image too large. Max size is 5MB.';
      return;
    }
    this.uploadingImage = true;
    this.prismApi.uploadProductImage(file).subscribe({
      next: (imageName) => {
        this.form.imageName = imageName;
        this.uploadingImage = false;
        this.toast = 'Image uploaded successfully.';
      },
      error: (err) => {
        this.uploadingImage = false;
        this.error = err?.error?.message ?? 'Image upload failed.';
      },
    });
    const reader = new FileReader();
    reader.onload = () => (this.selectedImagePreview = String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  private resolveImage(imageName?: string): string | null {
    if (!imageName) {
      return null;
    }
    if (/^https?:\/\//i.test(imageName)) {
      return imageName;
    }
    return `https://tableful-musky-severity.ngrok-free.dev/uploads/${imageName.replace(/^\/+/, '')}`;
  }

  private resetForm(): void {
    this.form = {
      title: '',
      description: '',
      imageName: '',
      price: 0,
      formatLabel: '',
      packLabel: '',
    };
    this.selectedImagePreview = null;
  }
}
