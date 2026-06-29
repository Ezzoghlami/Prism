import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TimetableService, Course } from '../../../../../services/timetable.service';

/**
 * Searchable course combobox.
 * Type any part of a course name → matching suggestions appear.
 * Selecting a course emits its numeric `id`.
 */
@Component({
  selector: 'app-course-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="position-relative">
      <div class="input-group input-group-sm">
        <input
          class="form-control"
          type="text"
          [id]="inputId"
          [(ngModel)]="query"
          [class.is-invalid]="invalid"
          [disabled]="loading"
          [placeholder]="loading ? 'Loading courses…' : placeholder"
          (focus)="onFocus()"
          (input)="onInput()"
          (blur)="onBlur()"
          autocomplete="off"
        />
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          *ngIf="selectedCourseId != null || query"
          (click)="clear()"
          title="Clear"
        >×</button>
      </div>

      <!-- Dropdown list -->
      <div
        *ngIf="open && filtered.length > 0"
        class="list-group position-absolute w-100 shadow mt-1"
        style="z-index: 1050; max-height: 240px; overflow-y: auto; font-size: 13px;"
        (mousedown)="$event.preventDefault()"
      >
        <button
          type="button"
          class="list-group-item list-group-item-action py-2 d-flex justify-content-between align-items-center"
          *ngFor="let c of filtered"
          (click)="pick(c)"
        >
          <span>{{ c.name }}</span>
        </button>
      </div>

      <!-- No results -->
      <div
        *ngIf="open && query.trim() && filtered.length === 0 && !loading"
        class="small text-muted mt-1"
      >
        No course matches "{{ query.trim() }}".
      </div>
    </div>
  `,
  styles: [`:host { display: block; }`]
})
export class CourseSearchComponent implements OnInit, OnChanges {
  /** Currently selected course id (two-way binding via selectedCourseIdChange). */
  @Input() selectedCourseId: number | null = null;
  @Output() selectedCourseIdChange = new EventEmitter<number | null>();

  @Input() inputId = 'course-search';
  @Input() placeholder = 'Search a course…';
  /** Show Bootstrap invalid state. */
  @Input() invalid = false;
  /**
   * When true the field clears itself after each pick (multi-add mode).
   * The emitted ID is still delivered to the parent.
   */
  @Input() multiPick = false;

  courses: Course[] = [];
  loading = false;
  query = '';
  open = false;
  dropdownStyles: Record<string, string> = {};
  private blurTimer: ReturnType<typeof setTimeout> | null = null;
  @ViewChild('searchInput', { static: true }) private searchInput?: ElementRef<HTMLInputElement>;

  constructor(private timetableService: TimetableService) {}

  ngOnInit() {
    this.loadCourses();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['selectedCourseId']) {
      const cur = this.selectedCourseId;
      if (cur != null) {
        this.syncDisplay();
      } else {
        // was cleared externally
        const prev = changes['selectedCourseId'].previousValue;
        if (prev != null) this.query = '';
      }
    }
  }

  get filtered(): Course[] {
    return this.filterCourses(this.query);
  }

  private loadCourses() {
    this.loading = true;
    this.timetableService.getCourses().subscribe({
      next: list => {
        this.courses = (list || []).slice().sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
        );
        this.loading = false;
        this.syncDisplay();
      },
      error: () => { this.loading = false; }
    });
  }

  private filterCourses(raw: string): Course[] {
    const q = raw.trim().toLowerCase()
      .normalize('NFD').replace(/\p{Diacritic}/gu, '');
    if (!q) return this.courses.slice(0, 50);
    return this.courses
      .filter(c => {
        const name = (c.name || '').toLowerCase()
          .normalize('NFD').replace(/\p{Diacritic}/gu, '');
        const code = (c.courseId || '').toLowerCase();
        return name.includes(q) || code.includes(q);
      })
      .slice(0, 40);
  }

  private syncDisplay() {
    if (this.selectedCourseId == null) return;
    const found = this.courses.find(c => c.id === this.selectedCourseId);
    this.query = found ? found.name : '';
  }

  onFocus() {
    if (this.blurTimer) { clearTimeout(this.blurTimer); this.blurTimer = null; }
    this.open = true;
    this.updateDropdownPosition();
  }

  onInput() {
    this.open = true;
    this.updateDropdownPosition();
    // If user is typing and a course was already selected, deselect it
    if (this.selectedCourseId != null) {
      const sel = this.courses.find(c => c.id === this.selectedCourseId);
      if (!sel || sel.name !== this.query) {
        this.selectedCourseIdChange.emit(null);
      }
    }
  }

  onBlur() {
    this.blurTimer = setTimeout(() => {
      this.open = false;
      this.blurTimer = null;
    }, 200);
  }

  pick(c: Course) {
    this.selectedCourseIdChange.emit(c.id);
    if (this.multiPick) {
      // Multi-add mode: clear immediately so user can search the next course
      this.query = '';
      this.selectedCourseIdChange.emit(null);
    } else {
      this.query = c.name;
    }
    this.open = false;
  }

  clear() {
    this.query = '';
    this.selectedCourseIdChange.emit(null);
    this.open = false;
  }

  @HostListener('window:resize')
  onWindowResize() {
    this.updateDropdownPosition();
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    this.updateDropdownPosition();
  }

  private updateDropdownPosition() {
    if (!this.open || !this.searchInput?.nativeElement) return;

    const rect = this.searchInput.nativeElement.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 800;
    const availableHeight = Math.max(160, viewportHeight - rect.bottom - 16);

    this.dropdownStyles = {
      position: 'fixed',
      top: `${rect.bottom + 4}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      'z-index': '2000',
      'max-height': `${Math.min(280, availableHeight)}px`,
      'overflow-y': 'auto',
      'font-size': '13px'
    };
  }
}
