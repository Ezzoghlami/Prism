import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DepartmentService, Department, EstablishmentGrade } from '../../../../../services/department.service';
import { GradeService } from '../../../../../services/grade.service';
import { TeacherEstablishmentSearchComponent } from '../../shared/teacher-establishment-search/teacher-establishment-search.component';

@Component({
  selector: 'app-department-form',
  standalone: true,
  imports: [CommonModule, FormsModule, TeacherEstablishmentSearchComponent],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      <div class="relative z-10 max-w-2xl mx-auto space-y-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div class="flex items-center gap-5">
            <button (click)="goBack()" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all">
              <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Back
            </button>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-900 to-indigo-900 dark:from-purple-100 dark:to-indigo-200">{{ isEdit ? 'Edit Department' : 'Create Department' }}</h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">{{ isEdit ? 'Modify unit' : 'Register new' }}</p>
            </div>
          </div>
        </div>
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div class="p-8 space-y-6">
            <form (ngSubmit)="save()" class="space-y-6">
              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Name *</label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="form.name" name="name" required placeholder="ex: Informatique" />
              </div>
              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Code *</label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="form.code" name="code" required placeholder="ex: INFO" />
              </div>
              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Description</label>
                <textarea class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-purple-500 focus:ring-2 focus:ring-purple-500 transition-all font-medium text-slate-900 dark:text-white resize-none" [(ngModel)]="form.description" name="description" rows="3" placeholder="Describe..."></textarea>
              </div>
              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Grades *</label>
                <div class="border border-slate-200 dark:border-slate-700 rounded-xl p-4 max-h-48 overflow-y-auto bg-slate-50 dark:bg-slate-900/50 space-y-3">
                  <div *ngFor="let g of availableGrades" class="flex items-center gap-3 p-2 rounded hover:bg-white dark:hover:bg-slate-800 transition-colors">
                    <input type="checkbox" [id]="'grade-' + g.id" [checked]="isGradeSelected(g.id)" (change)="toggleGrade(g.id)" class="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500" />
                    <label [for]="'grade-' + g.id" class="text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex-1">{{ g.name }}</label>
                  </div>
                </div>
              </div>
              <div *ngIf="establishmentIdForTeacherSearch" class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Head Teacher</label>
                <app-teacher-establishment-search inputId="dept-head-teacher" [establishmentId]="establishmentIdForTeacherSearch" [selectedTeacherId]="form.headUserId ?? null" (selectedTeacherIdChange)="onHeadTeacherIdChange($event)" />
              </div>
              <div class="flex gap-4 pt-4">
                <button type="submit" class="flex-1 relative group inline-flex items-center justify-center py-3 px-6 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 rounded-xl overflow-hidden">
                  <div class="absolute inset-0 bg-gradient-to-r from-purple-500 to-indigo-500 shadow-lg shadow-purple-500/30 z-0"></div>
                  <span class="relative z-10 flex items-center"><span class="material-icons text-xl mr-2">{{ isEdit ? 'edit' : 'add' }}</span>{{ isEdit ? 'Update' : 'Create' }}</span>
                </button>
                <button type="button" (click)="goBack()" class="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">Cancel</button>
              </div>
              <div *ngIf="error" class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center gap-3"><span class="material-icons text-xl">error</span><span class="font-bold text-sm">{{ error }}</span></div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DepartmentFormComponent implements OnInit {
  isEdit = false;
  departmentId!: number;
  establishmentId!: number;
  error = '';
  availableGrades: EstablishmentGrade[] = [];
  selectedGradeIds: number[] = [];

  form: Department = { name: '', code: '', gradeIds: [] };

  constructor(
    private service: DepartmentService,
    private gradeService: GradeService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    const path = this.route.snapshot.routeConfig?.path || '';

    if (path.includes('edit')) {
      this.isEdit = true;
      this.departmentId = Number(this.route.snapshot.params['id']);
      this.service.getById(this.departmentId).subscribe({
        next: d => {
          this.form = { ...d };
          this.selectedGradeIds = d.grades?.map(g => g.id) || [];
          this.establishmentId = Number(d.establishment?.id);
          this.loadGrades();
        },
        error: () => this.error = 'Could not load department'
      });
    } else {
      this.isEdit = false;
      this.establishmentId = Number(this.route.snapshot.params['id']);
      this.loadGrades();
    }
  }

  loadGrades() {
    this.gradeService.getByEstablishment(this.establishmentId).subscribe({
      next: (grades: any) => this.availableGrades = grades.map((g: any) => ({ id: g.id, name: g.name, gradeOrder: g.gradeOrder })),
      error: () => {}
    });
  }

  isGradeSelected(gradeId: number): boolean {
    return this.selectedGradeIds.includes(gradeId);
  }

  toggleGrade(gradeId: number) {
    const idx = this.selectedGradeIds.indexOf(gradeId);
    if (idx >= 0) {
      this.selectedGradeIds.splice(idx, 1);
    } else {
      this.selectedGradeIds.push(gradeId);
    }
    this.form.gradeIds = [...this.selectedGradeIds];
  }

  save() {
    this.form.gradeIds = this.selectedGradeIds;
    
    if (this.isEdit) {
      this.service.update(this.departmentId, this.form).subscribe({
        next: () => this.router.navigate(
          ['/admin', 'establishments', this.establishmentId, 'departments']
        ),
        error: err => this.error = err.error?.message || 'Update failed'
      });
    } else {
      this.service.create(this.establishmentId, this.form).subscribe({
        next: () => this.router.navigate(
          ['/admin', 'establishments', this.establishmentId, 'departments']
        ),
        error: err => this.error = err.error?.message || 'Create failed'
      });
    }
  }

  goBack() { window.history.back(); }

  onHeadTeacherIdChange(id: number | null) {
    this.form.headUserId = id === null ? undefined : id;
  }

  /** Valid numeric establishment id for the teacher search API. */
  get establishmentIdForTeacherSearch(): number {
    const n = Number(this.establishmentId);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
}