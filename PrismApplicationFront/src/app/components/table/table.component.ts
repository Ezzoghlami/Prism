import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-table',
  templateUrl: './table.component.html',
  styles: []
})
export class TableComponent {

  // ================= DATA =================
  @Input() data: any[] = [];
  @Input() roleLabel: string = 'Role';
  @Input() showView: boolean = true;
  @Input() showEdit: boolean = true;
  @Input() showDelete: boolean = true;
  @Input() showApprove: boolean = false;
  @Input() showReject: boolean = false;

  // ================= EVENTS =================
  @Output() view = new EventEmitter<any>();
  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() approve = new EventEmitter<any>();
  @Output() reject = new EventEmitter<any>();

  // ================= PAGINATION =================
  pageSize: number = 5;
  pageIndex: number = 0;
  Math: any;

  // ================= PAGINATED DATA =================
  get paginatedData(): any[] {
    const start = this.pageIndex * this.pageSize;
    return this.data.slice(start, start + this.pageSize);
  }

  // ================= RANGE DISPLAY =================
  get startIndex(): number {
    return this.pageIndex * this.pageSize;
  }

  get endIndex(): number {
    return Math.min(
      (this.pageIndex + 1) * this.pageSize,
      this.data.length
    );
  }

  // ================= PAGINATION ACTIONS =================
  nextPage(): void {
    if ((this.pageIndex + 1) * this.pageSize < this.data.length) {
      this.pageIndex++;
    }
  }

  prevPage(): void {
    if (this.pageIndex > 0) {
      this.pageIndex--;
    }
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.pageIndex = 0; // reset
  }

  // ================= UTILS =================
 getInitials(row: any): string {
  const name = row.name || (row.prenom + ' ' + row.nom);
  if (!name || typeof name !== 'string') return '';
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}
}