import { Component, OnInit } from '@angular/core';
import { EstablishmentService, Establishment } from '../../../../services/establishment.service';

@Component({
  selector: 'app-establishment-list',
  templateUrl: './establishment-list.component.html',
  styleUrl: './establishment-list.component.css'
})
export class EstablishmentListComponent implements OnInit {
  establishments: Establishment[] = [];
  loading = true;
  successMsg = '';
  confirmDelete: Establishment | null = null;

  constructor(private service: EstablishmentService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.service.getAll().subscribe({
      next: data => {
        this.establishments = data;
        this.loading = false;
      },
      error: () => (this.loading = false)
    });
  }

  delete(e: Establishment) {
    this.confirmDelete = e;
  }

  confirmDeleteAction() {
    if (!this.confirmDelete) return;
    this.service.delete(this.confirmDelete.id!).subscribe({
      next: () => {
        this.successMsg = `"${this.confirmDelete!.name}" deleted successfully.`;
        this.confirmDelete = null;
        this.load();
      },
      error: () => (this.confirmDelete = null)
    });
  }
}
