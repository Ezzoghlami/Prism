import { Component, OnInit } from '@angular/core';
import {
  PrismApiService,
  TeacherTrainingDashboardItemResponse,
  TeacherTrainingDashboardResponse,
} from '../../../services/prism-api.service';

@Component({
  selector: 'app-prof-training-dashboard',
  templateUrl: './prof-training-dashboard.component.html',
  styleUrl: './prof-training-dashboard.component.css',
})
export class ProfTrainingDashboardComponent implements OnInit {
  data: TeacherTrainingDashboardResponse | null = null;
  loading = false;
  error = '';

  constructor(private prismApi: PrismApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.prismApi.getTeacherTrainingDashboard().subscribe({
      next: (res) => {
        this.data = res;
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Unable to load dashboard.';
        this.loading = false;
      },
    });
  }

  trackByProposal(_: number, row: TeacherTrainingDashboardItemResponse): number {
    return row.proposalId;
  }
}
