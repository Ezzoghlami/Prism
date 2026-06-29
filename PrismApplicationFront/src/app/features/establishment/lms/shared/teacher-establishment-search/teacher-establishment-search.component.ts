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
import { UserService, AppUser } from '../../../../../services/user.service';

/**
 * Search teachers of an establishment (same rules as timetable calendar):
 * one token → nom or prénom prefix; two+ tokens → nom prefix + prénom prefix.
 */
@Component({
  selector: 'app-teacher-establishment-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="position-relative">
      <p *ngIf="hint" class="text-muted mb-1" style="font-size:11px;line-height:1.35;">{{ hint }}</p>
      <div class="input-group input-group-sm">
        <input
          class="form-control"
          type="text"
          [id]="inputId"
          [(ngModel)]="teacherQuery"
          [class.is-invalid]="invalid"
          [disabled]="disabled || loading || !establishmentId"
          [placeholder]="loading ? 'Chargement…' : placeholder"
          (focus)="onFocus()"
          (input)="onInput()"
          (blur)="onBlur()"
          autocomplete="off"
        />
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          *ngIf="selectedTeacherId != null || teacherQuery"
          [disabled]="disabled"
          (click)="clear()"
          title="Effacer"
        >
          ×
        </button>
      </div>
      <div
        *ngIf="suggestionsOpen && filteredTeachers.length > 0"
        class="list-group position-absolute w-100 shadow-sm mt-1"
        style="z-index: 1050; max-height: 220px; overflow-y: auto; font-size: 13px;"
        (mousedown)="$event.preventDefault()"
      >
        <button
          type="button"
          class="list-group-item list-group-item-action py-2 d-flex justify-content-between align-items-center"
          *ngFor="let t of filteredTeachers"
          (click)="pick(t)"
        >
          <span>{{ t.prenom }} {{ t.nom }}</span>
        </button>
      </div>
      <div
        *ngIf="suggestionsOpen && teacherQuery.trim() && filteredTeachers.length === 0 && !loading"
        class="small text-muted mt-1"
      >
        Aucun enseignant ne correspond.
      </div>
    </div>
  `,
  styles: [`:host { display: block; }`]
})
export class TeacherEstablishmentSearchComponent implements OnInit, OnChanges {
  @Input({ required: true }) establishmentId!: number;
  @Input() selectedTeacherId: number | null = null;
  @Output() selectedTeacherIdChange = new EventEmitter<number | null>();
  /** Fired only when the user clicks the clear (×) button (not when typing). */
  @Output() cleared = new EventEmitter<void>();

  @Input() inputId = 'teacher-establishment-search';
  @Input() placeholder = 'Rechercher un enseignant…';
  @Input() hint = '';
  @Input() disabled = false;
  /** Show Bootstrap invalid state on the text field (e.g. after submit). */
  @Input() invalid = false;

  teachers: AppUser[] = [];
  loading = false;
  teacherQuery = '';
  suggestionsOpen = false;
  dropdownStyles: Record<string, string> = {};
  private blurTimer: ReturnType<typeof setTimeout> | null = null;
  @ViewChild('searchInput', { static: true }) private searchInput?: ElementRef<HTMLInputElement>;

  constructor(private userService: UserService) {}

  ngOnInit() {
    this.loadTeachers();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['establishmentId'] && !changes['establishmentId'].firstChange) {
      this.loadTeachers();
    }
    if (changes['selectedTeacherId']) {
      const cur = this.selectedTeacherId;
      const prev = changes['selectedTeacherId'].previousValue;
      if (cur != null) {
        this.syncDisplayFromId();
      } else if (prev != null && this.teachers.length) {
        const oldT = this.teachers.find(x => x.id === prev);
        const oldLabel = oldT ? this.formatLabel(oldT) : '';
        if (oldLabel && this.teacherQuery === oldLabel) {
          this.teacherQuery = '';
        }
      }
    }
  }

  get filteredTeachers(): AppUser[] {
    return this.filterTeachers(this.teacherQuery, this.teachers);
  }

  private loadTeachers() {
    if (!this.establishmentId) return;
    this.loading = true;
    this.userService.getTeachersByEstablishment(this.establishmentId).subscribe({
      next: (list: AppUser[]) => {
        this.teachers = (list || [])
          .slice()
          .sort((a: AppUser, b: AppUser) => {
            const an = (a.nom || '').localeCompare(b.nom || '', undefined, { sensitivity: 'base' });
            if (an !== 0) return an;
            return (a.prenom || '').localeCompare(b.prenom || '', undefined, { sensitivity: 'base' });
          });
        this.loading = false;
        this.syncDisplayFromId();
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  private filterTeachers(raw: string, teachers: AppUser[]): AppUser[] {
    const norm = (s: string) =>
      (s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '');
    const q = raw.trim();
    if (!q) return teachers.slice(0, 50);
    const parts = q.split(/\s+/).map(p => norm(p)).filter(Boolean);
    const matched = teachers.filter(u => {
      const nom = norm(u.nom || '');
      const prenom = norm(u.prenom || '');
      if (parts.length === 1) {
        const p = parts[0];
        return nom.startsWith(p) || prenom.startsWith(p);
      }
      return nom.startsWith(parts[0]) && prenom.startsWith(parts[parts.length - 1]);
    });
    return matched.slice(0, 40);
  }

  private formatLabel(t: AppUser): string {
    return `${t.prenom || ''} ${t.nom || ''}`.trim();
  }

  private syncDisplayFromId() {
    if (this.selectedTeacherId == null) return;
    const t = this.teachers.find(x => x.id === this.selectedTeacherId);
    this.teacherQuery = t ? this.formatLabel(t) : '';
  }

  onFocus() {
    if (this.blurTimer) {
      clearTimeout(this.blurTimer);
      this.blurTimer = null;
    }
    this.suggestionsOpen = true;
    this.updateDropdownPosition();
  }

  onInput() {
    this.suggestionsOpen = true;
    this.updateDropdownPosition();
    const label = this.findLabelForSelectedId();
    if (
      this.selectedTeacherId != null &&
      label &&
      this.teacherQuery.trim() !== label
    ) {
      this.emitId(null);
    }
  }

  onBlur() {
    this.blurTimer = setTimeout(() => {
      this.suggestionsOpen = false;
      this.blurTimer = null;
    }, 200);
  }

  private findLabelForSelectedId(): string | null {
    if (this.selectedTeacherId == null) return null;
    const t = this.teachers.find(x => x.id === this.selectedTeacherId);
    return t ? this.formatLabel(t) : null;
  }

  pick(t: AppUser) {
    if (!t.id) return;
    this.emitId(t.id);
    this.teacherQuery = this.formatLabel(t);
    this.suggestionsOpen = false;
  }

  clear() {
    this.emitId(null);
    this.teacherQuery = '';
    this.suggestionsOpen = false;
    this.cleared.emit();
  }

  private emitId(id: number | null) {
    this.selectedTeacherIdChange.emit(id);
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
    if (!this.suggestionsOpen || !this.searchInput?.nativeElement) return;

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
