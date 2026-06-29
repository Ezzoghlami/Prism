import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MockStudentService, MockStudent } from '../../../../../services/mock-student.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { GradeService, Grade } from '../../../../../services/grade.service';
import { RouterLink } from '@angular/router';
@Component({
  selector: 'app-student-assign',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      <div class="relative z-10 space-y-6">
        <div class="flex items-center gap-5 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <button (click)="goBack()" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all"><svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>Back</button>
          <div>
            <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-900 to-indigo-900 dark:from-purple-100 dark:to-indigo-200">Assign Students</h2>
            <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest" *ngIf="classInfo">{{ classInfo.name }} · {{ classInfo.currentStudents }}/{{ classInfo.maxStudents }} · {{ classInfo.level }}</p>
          </div>
        </div>
        <div *ngIf="successMsg" class="p-4 rounded-2xl bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center gap-3"><span class="material-icons">check_circle</span><span class="font-bold text-sm">{{ successMsg }}</span><button (click)="successMsg=''" class="ml-auto"><span class="material-icons text-lg">close</span></button></div>
        <div *ngIf="errorMsg" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center gap-3"><span class="material-icons">error</span><span class="font-bold text-sm">{{ errorMsg }}</span><button (click)="errorMsg=''" class="ml-auto"><span class="material-icons text-lg">close</span></button></div>
        <div *ngIf="classInfo?.currentStudents! >= classInfo?.maxStudents!" class="p-4 rounded-2xl bg-amber-500/10 backdrop-blur-md border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-start gap-3"><span class="material-icons mt-0.5">warning</span><div><p class="font-bold text-sm">Class is full</p><p class="text-xs mt-1">{{ classInfo?.maxStudents }} students max</p></div></div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div class="p-6 border-b border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center">
              <h3 class="font-bold text-slate-900 dark:text-white">Available <span class="text-indigo-600 dark:text-indigo-400">{{ filteredUnassigned.length }}</span></h3>
              <span class="text-xs text-slate-500 dark:text-slate-400 font-bold">Unassigned</span>
            </div>
            <div class="p-6 space-y-4">
              <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="searchUnassigned" (input)="filterUnassigned()" placeholder="Search..." />
              <div *ngIf="loadingUnassigned" class="flex justify-center py-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
              <div *ngIf="!loadingUnassigned && filteredUnassigned.length === 0" class="text-center py-8 text-slate-500 dark:text-slate-400">No students</div>
              <div class="space-y-2 max-h-96 overflow-y-auto" *ngIf="!loadingUnassigned && filteredUnassigned.length > 0">
                <div *ngFor="let s of filteredUnassigned" class="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div class="flex-1 min-w-0">
                    <p class="font-bold text-sm text-slate-900 dark:text-white truncate">{{ s.prenom }} {{ s.nom }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ s.email }}</p>
                  </div>
                  <button class="ml-2 px-3 py-1.5 rounded-lg font-bold text-xs text-white bg-emerald-500 hover:bg-emerald-600 transition-all disabled:opacity-50" (click)="assign(s)" [disabled]="assigning === s.id || (classInfo?.currentStudents! >= classInfo?.maxStudents!)">
                    <span *ngIf="assigning === s.id" class="animate-spin material-icons text-sm align-middle">progress_activity</span>
                    <span *ngIf="assigning !== s.id">Add</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div class="p-6 border-b border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center">
              <h3 class="font-bold text-slate-900 dark:text-white">Assigned <span class="text-indigo-600 dark:text-indigo-400">{{ assignedStudents.length }}</span></h3>
              <span class="text-xs text-slate-500 dark:text-slate-400 font-bold">{{ classInfo?.maxStudents ? classInfo!.maxStudents - assignedStudents.length : '?' }} left</span>
            </div>
            <div class="p-6 space-y-4">
              <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="searchAssigned" (input)="filterAssigned()" placeholder="Search..." />
              <div *ngIf="classInfo" class="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                <div class="flex justify-between items-center mb-2 text-xs text-slate-600 dark:text-slate-300"><span>Fill rate</span><span [class]="fillRate >= 100 ? 'text-rose-600 dark:text-rose-400' : fillRate >= 80 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'">{{ fillRate }}%</span></div>
                <div class="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden"><div [class]="'h-full transition-all ' + (fillRate >= 100 ? 'bg-rose-500' : fillRate >= 80 ? 'bg-amber-500' : 'bg-emerald-500')" [style.width.%]="fillRate"></div></div>
              </div>
              <div *ngIf="loadingAssigned" class="flex justify-center py-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
              <div *ngIf="!loadingAssigned && filteredAssigned.length === 0" class="text-center py-8 text-slate-500 dark:text-slate-400">No students</div>
              <div class="space-y-2 max-h-96 overflow-y-auto" *ngIf="!loadingAssigned && filteredAssigned.length > 0">
                <div *ngFor="let s of filteredAssigned; let i = index" class="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div class="flex-1 min-w-0">
                    <p class="font-bold text-sm text-slate-900 dark:text-white truncate">{{ s.prenom }} {{ s.nom }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ s.email }}</p>
                  </div>
                  <button class="ml-2 px-3 py-1.5 rounded-lg font-bold text-xs text-rose-700 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all disabled:opacity-50" (click)="unassign(s)" [disabled]="unassigning === s.id">
                    <span *ngIf="unassigning === s.id" class="animate-spin material-icons text-sm align-middle">progress_activity</span>
                    <span *ngIf="unassigning !== s.id">Remove</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class StudentAssignComponent implements OnInit {
  classId!: number;
  classInfo: SchoolClass | null = null;
classLevel: string | null = null;
  establishmentId: number | null = null;

  unassignedStudents: MockStudent[] = [];
  assignedStudents: MockStudent[] = [];
  filteredUnassigned: MockStudent[] = [];
  filteredAssigned: MockStudent[] = [];

  searchUnassigned = '';
  searchAssigned = '';
  loadingUnassigned = true;
  loadingAssigned = true;
  assigning: number | null = null;
  unassigning: number | null = null;
  successMsg = '';
  errorMsg = '';

  constructor(
    private studentService: MockStudentService,
    private classService: SchoolClassService,
    private gradeService: GradeService,
    private route: ActivatedRoute
  ) {}

ngOnInit() {
  this.classId = this.route.snapshot.params['classId'];
  this.classService.getDetail(this.classId).subscribe({
    next: sc => {
      this.classInfo = sc;
      this.classLevel = sc.level || null;
      this.establishmentId = sc.department?.establishment?.id || null;

      console.log('Class level:', this.classLevel);
      console.log('Establishment ID:', this.establishmentId);

      if (!this.classLevel || !this.establishmentId) {
        this.errorMsg = 'Could not determine class level or establishment.';
        this.loadingUnassigned = false;
      } else {
        this.loadUnassigned();
      }
      this.loadAssigned();
    },
    error: () => {
      this.errorMsg = 'Failed to load class information.';
    }
  });
}

loadUnassigned() {
  if (!this.establishmentId || !this.classLevel) return;
  this.loadingUnassigned = true;
  this.studentService.getUnassignedByLevel(
    this.establishmentId, this.classLevel
  ).subscribe({
    next: data => {
      this.unassignedStudents = data;
      this.filteredUnassigned = [...data];
      this.loadingUnassigned = false;
    },
    error: () => this.loadingUnassigned = false
  });
}

  loadAssigned() {
    this.loadingAssigned = true;
    this.studentService.getByClass(this.classId).subscribe({
      next: data => {
        this.assignedStudents = data;
        this.filteredAssigned = [...data];
        this.loadingAssigned = false;
        if (this.classInfo) {
          this.classInfo.currentStudents = data.length;
        }
      },
      error: () => this.loadingAssigned = false
    });
  }

  filterUnassigned() {
    const q = this.searchUnassigned.toLowerCase();
    this.filteredUnassigned = this.unassignedStudents.filter(s =>
      `${s.prenom} ${s.nom}`.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  }

  filterAssigned() {
    const q = this.searchAssigned.toLowerCase();
    this.filteredAssigned = this.assignedStudents.filter(s =>
      `${s.prenom} ${s.nom}`.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  }

  get fillRate(): number {
    if (!this.classInfo?.maxStudents) return 0;
    return Math.round(
      this.assignedStudents.length / this.classInfo.maxStudents * 100);
  }

  assign(student: MockStudent) {
    this.assigning = student.id!;
    this.errorMsg = '';
    this.studentService.assignToClass(student.id!, this.classId).subscribe({
      next: () => {
        this.assigning = null;
        this.successMsg = `${student.prenom} ${student.nom} assigned successfully.`;
        this.loadUnassigned();
        this.loadAssigned();
      },
      error: err => {
        this.assigning = null;
        const msg = err.error?.message || '';
        if (msg.includes('CLASS_FULL')) {
          this.errorMsg = msg.split('CLASS_FULL|')[1] ||
            'This class is full.';
        } else {
          this.errorMsg = 'Failed to assign student.';
        }
      }
    });
  }

  unassign(student: MockStudent) {
    this.unassigning = student.id!;
    this.errorMsg = '';
    this.studentService.unassignFromClass(student.id!).subscribe({
      next: () => {
        this.unassigning = null;
        this.successMsg = `${student.prenom} ${student.nom} removed from class.`;
        this.loadUnassigned();
        this.loadAssigned();
      },
      error: () => {
        this.unassigning = null;
        this.errorMsg = 'Failed to remove student.';
      }
    });
  }

  goBack() { window.history.back(); }
}