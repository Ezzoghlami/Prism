import { Component, Output, EventEmitter, ElementRef, ViewChild, HostListener, Input } from '@angular/core';



@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html'
})
export class SearchBarComponent {

  @Output() search = new EventEmitter<any>();
  @Input() allowedFilters: string[] = ['name', 'email', 'role', 'status'];

  showFilterMenu = false;
  selectedFilter = 'name';
  showExportMenu = false;

  @ViewChild('filterDropdown') filterDropdown!: ElementRef;
  @ViewChild('exportDropdown') exportDropdown!: ElementRef;


  toggleFilterMenu() {
    this.showFilterMenu = !this.showFilterMenu;
  }

  setFilter(filter: string) {
    this.selectedFilter = filter;
    this.showFilterMenu = false;
  }

  @HostListener('document:click', ['$event'])
onDocumentClick(event: MouseEvent): void {
  const target = event.target as HTMLElement;

  // export dropdown (si tu en as un)
  if (this.exportDropdown?.nativeElement.contains(target)) return;

  // filter dropdown
  if (this.filterDropdown?.nativeElement.contains(target)) return;

  this.showFilterMenu = false;
  this.showExportMenu = false;
}

  onSearch(event: Event) {
    const value = (event.target as HTMLInputElement).value;

    this.search.emit({
      term: value,
      filter: this.selectedFilter
    });
  }
}