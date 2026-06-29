import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { MockStudentService, MockStudent } from '../../../../../services/mock-student.service';


@Component({
  selector: 'app-class-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
template: `
  <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
    <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-rose-300/30 dark:bg-rose-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
    <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-amber-300/30 dark:bg-amber-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
    <div class="relative z-10 space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div class="flex items-center gap-5">
          <button (click)="goBack()" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all"><svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>Back</button>
          <div><h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-900 to-amber-900 dark:from-rose-100 dark:to-amber-200">Classes</h2><p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">Manage capacity</p></div>
        </div>
        <a [routerLink]="['/admin', 'departments', departmentId, 'classes', 'new']" class="relative group inline-flex items-center justify-center py-3 px-6 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 rounded-xl overflow-hidden"><div class="absolute inset-0 bg-gradient-to-r from-rose-500 to-amber-500 shadow-lg shadow-rose-500/30 z-0"></div><span class="relative z-10 flex items-center"><span class="material-icons text-xl mr-2">add</span>New</span></a>
      </div>
      <div *ngIf="successMsg" class="p-4 rounded-2xl bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center gap-3"><span class="material-icons">check_circle</span><span class="font-bold text-sm">{{ successMsg }}</span><button (click)="successMsg=''" class="ml-auto"><span class="material-icons text-lg">close</span></button></div>
      <div *ngIf="errorMsg" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center gap-3"><span class="material-icons">error</span><span class="font-bold text-sm">{{ errorMsg }}</span><button (click)="errorMsg=''" class="ml-auto"><span class="material-icons text-lg">close</span></button></div>
      <div *ngIf="loading" class="flex flex-col items-center justify-center py-16"><div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div><p class="text-slate-600 dark:text-slate-400 font-semibold">Loading...</p></div>
      <div *ngIf="!loading && classes.length === 0" class="text-center py-12 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50"><div class="text-5xl mb-4">🎓</div><h5 class="text-xl font-bold text-slate-900 dark:text-white mb-2">No classes</h5><a [routerLink]="['/admin', 'departments', departmentId, 'classes', 'new']" class="inline-block px-6 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-rose-500 to-amber-500 hover:-translate-y-0.5 transition-all">Create</a></div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" *ngIf="!loading && classes.length > 0">
        <div *ngFor="let c of classes" class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden hover:shadow-[0_8px_50px_rgb(0,0,0,0.08)] transition-all">
          <div class="p-6 border-b border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center">
            <h3 class="font-bold text-lg text-slate-900 dark:text-white">{{ c.name }}</h3>
            <span [class]="'px-3 py-1 rounded-full text-xs font-bold ' + (c.active ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-slate-500/20 text-slate-700 dark:text-slate-400')">{{ c.active ? 'Active' : 'Archived' }}</span>
          </div>
          <div class="p-6 space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div><p class="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">Level</p><p class="font-bold text-slate-900 dark:text-white">{{ c.level }}</p></div>
              <div><p class="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">Year</p><p class="font-bold text-slate-900 dark:text-white">{{ c.academicYear }}</p></div>
            </div>
            <div>
              <div class="flex justify-between items-center mb-2"><span class="text-xs font-bold text-slate-600 dark:text-slate-300">Capacity</span><span [class]="'text-sm font-bold ' + (fillRate(c) >= 100 ? 'text-rose-600 dark:text-rose-400' : fillRate(c) >= 80 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')">{{ c.currentStudents }} / {{ c.maxStudents }}</span></div>
              <div class="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                <div [class]="'h-full transition-all ' + (fillRate(c) >= 100 ? 'bg-rose-500' : fillRate(c) >= 80 ? 'bg-amber-500' : 'bg-emerald-500')" [style.width.%]="fillRate(c)"></div>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-2">{{ fillRate(c) }}% <span *ngIf="fillRate(c) >= 100" class="text-rose-600 dark:text-rose-400 font-bold">full</span></p>
            </div>
          </div>
          <div class="px-6 py-4 border-t border-slate-200/50 dark:border-slate-700/50 space-y-2">
            <a [routerLink]="['/admin', 'classes', c.id, 'assign-students']" class="w-full block text-center py-2 px-4 rounded-lg font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:shadow-lg transition-all text-sm"><span class="material-icons text-sm align-middle mr-1">group</span>Assign</a>
            <div class="grid grid-cols-3 gap-2">
              <button (click)="viewStudents(c.id!)" class="py-2 px-3 rounded-lg font-bold text-sm text-indigo-700 dark:text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 transition-all"><span class="material-icons text-sm align-middle">{{ selectedClassId === c.id ? 'unfold_less' : 'unfold_more' }}</span></button>
              <a [routerLink]="['/admin', 'classes', c.id, 'edit']" class="py-2 px-3 rounded-lg font-bold text-sm text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 transition-all text-center"><span class="material-icons text-sm align-middle">edit</span></a>
              <button (click)="delete(c)" class="py-2 px-3 rounded-lg font-bold text-sm text-rose-700 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all"><span class="material-icons text-sm align-middle">delete</span></button>
            </div>
          </div>
          <div *ngIf="selectedClassId === c.id" class="px-6 py-4 border-t border-slate-200/50 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/50">
            <div *ngIf="loadingStudents" class="flex justify-center py-4"><div class="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div></div>
            <div *ngIf="!loadingStudents" class="space-y-3">
              <p class="font-bold text-sm text-slate-900 dark:text-white">Students ({{ classStudents.length }})</p>
              <div *ngIf="classStudents.length === 0" class="text-sm text-slate-500 dark:text-slate-400 italic">No students assigned</div>
              <div class="overflow-x-auto" *ngIf="classStudents.length > 0">
                <table class="w-full text-sm"><thead class="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest border-b border-slate-200 dark:border-slate-700"><tr><th class="text-left py-2 px-2">#</th><th class="text-left py-2 px-2">Name</th><th class="text-left py-2 px-2">Email</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-700"><tr *ngFor="let s of classStudents; let i = index" class="hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><td class="py-2 px-2 text-slate-500 dark:text-slate-400">{{ i + 1 }}</td><td class="py-2 px-2 font-bold text-slate-900 dark:text-white">{{ s.prenom }} {{ s.nom }}</td><td class="py-2 px-2 text-slate-500 dark:text-slate-400 text-xs">{{ s.email }}</td></tr></tbody></table>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div *ngIf="confirmDelete" class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div class="rounded-3xl bg-white dark:bg-slate-800 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 fade-in">
          <div class="p-6 border-b border-slate-200 dark:border-slate-700"><h3 class="text-xl font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2"><span class="material-icons">delete</span>Delete</h3></div>
          <div class="p-6"><p class="text-slate-700 dark:text-slate-300">Delete <strong>{{ confirmDelete.name }}</strong>?</p></div>
          <div class="p-6 border-t border-slate-200 dark:border-slate-700 flex gap-3">
            <button (click)="confirmDelete=null" class="flex-1 py-2 px-4 rounded-lg font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 transition-all">Cancel</button>
            <button (click)="confirmDeleteAction()" class="flex-1 py-2 px-4 rounded-lg font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all">Delete</button>
          </div>
        </div>
      </div>
    </div>
  </div>
`
})
export class ClassListComponent implements OnInit {
  classes: SchoolClass[] = [];
  departmentId!: number;
  loading = true;
  successMsg = '';
  errorMsg = '';
  confirmDelete: SchoolClass | null = null;
  selectedClassId: number | null = null;
classStudents: MockStudent[] = [];
loadingStudents = false;

  constructor(
    private service: SchoolClassService,
    private route: ActivatedRoute,
    private studentService: MockStudentService
  ) {}

  ngOnInit() {
    this.departmentId = this.route.snapshot.params['departmentId'];
    this.load();
  }

  load() {
    this.loading = true;
    this.service.getByDepartment(this.departmentId).subscribe({
      next: data => { this.classes = data; this.loading = false; },
      error: () => { this.loading = false; this.errorMsg = 'Failed to load classes.'; }
    });
  }
viewStudents(classId: number) {
  if (this.selectedClassId === classId) {
    this.selectedClassId = null;
    this.classStudents = [];
    return;
  }
  this.selectedClassId = classId;
  this.loadingStudents = true;
  this.studentService.getByClass(classId).subscribe({
    next: data => { this.classStudents = data; this.loadingStudents = false; },
    error: () => this.loadingStudents = false
  });
}

  fillRate(c: SchoolClass): number {
    return Math.round((c.currentStudents || 0) / c.maxStudents * 100);
  }

  goBack() { window.history.back(); }

  delete(c: SchoolClass) { this.confirmDelete = c; }

  confirmDeleteAction() {
    if (!this.confirmDelete) return;
    this.service.delete(this.confirmDelete.id!).subscribe({
      next: () => {
        this.successMsg = `Class "${this.confirmDelete!.name}" deleted successfully.`;
        this.confirmDelete = null;
        this.load();
      },
      error: () => {
        this.errorMsg = 'Failed to delete class.';
        this.confirmDelete = null;
      }
    });
  }
}