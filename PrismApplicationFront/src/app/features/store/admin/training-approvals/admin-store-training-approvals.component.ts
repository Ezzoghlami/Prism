import { Component, OnInit } from '@angular/core';
import {
  PrismApiService,
  TrainingProposalResponse,
  TrainingProposalStatus,
} from '../../../../services/prism-api.service';

@Component({
  selector: 'app-admin-store-training-approvals',
  templateUrl: './admin-store-training-approvals.component.html',
  styleUrl: './admin-store-training-approvals.component.css',
})
export class AdminStoreTrainingApprovalsComponent implements OnInit {
  rows: TrainingProposalResponse[] = [];
  loading = false;
  error = '';
  filterStatus: '' | TrainingProposalStatus = 'PENDING';
  toast = '';
  rejectTargetId: number | null = null;
  rejectReason = '';
  customRejectReason = '';
  readonly reasonOptions = [
    'Price not justified',
    'Description insufficient',
    'Image not professional',
    'Content not compliant',
  ];

  constructor(private prismApi: PrismApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.prismApi.getAdminTrainingProposals(this.filterStatus || undefined).subscribe({
      next: (res) => {
        this.rows = res ?? [];
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Unable to load training proposals.';
        this.loading = false;
      },
    });
  }

  approve(id: number): void {
    this.prismApi.approveTrainingProposal(id).subscribe({
      next: () => {
        this.toast = 'Proposal approved successfully.';
        this.rows = this.rows.filter((row) => row.id !== id);
      },
      error: (err) => (this.error = err?.error?.message ?? 'Approval failed.'),
    });
  }

  openReject(id: number): void {
    this.rejectTargetId = id;
    this.rejectReason = this.reasonOptions[0];
    this.customRejectReason = '';
  }

  cancelReject(): void {
    this.rejectTargetId = null;
    this.rejectReason = '';
    this.customRejectReason = '';
  }

  submitReject(): void {
    if (!this.rejectTargetId) {
      return;
    }
    const reason =
      this.rejectReason === 'Other'
        ? this.customRejectReason.trim()
        : this.rejectReason.trim();
    if (!reason) {
      this.error = 'Rejection reason is required.';
      return;
    }
    this.prismApi.rejectTrainingProposal(this.rejectTargetId, reason).subscribe({
      next: () => {
        this.toast = 'Proposal rejected.';
        this.rows = this.rows.filter((row) => row.id !== this.rejectTargetId);
        this.cancelReject();
      },
      error: (err) => (this.error = err?.error?.message ?? 'Reject failed.'),
    });
  }

  trackById(_: number, row: TrainingProposalResponse): number {
    return row.id;
  }

}
