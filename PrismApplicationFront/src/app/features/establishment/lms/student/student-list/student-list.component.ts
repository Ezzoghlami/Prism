import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MockStudentService, MockStudent } from '../../../../../services/mock-student.service';
import { GradeService, Grade } from '../../../../../services/grade.service';
import { DepartmentService, Department } from '../../../../../services/department.service';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-teal-300/30 dark:bg-teal-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-emerald-300/30 dark:bg-emerald-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-teal-500/30 rotate-3">
              <span class="material-icons text-3xl -rotate-3">people_alt</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-teal-900 to-emerald-900 dark:from-teal-100 dark:to-emerald-200 font-outfit">
                Student Directory
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                MASTER CORE DATABASE
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'dashboard']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Back</span>
            </a>
          </div>
        </div>

        <!-- Global Notifications -->
        <div *ngIf="successMsg" class="p-4 rounded-2xl bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 shadow-lg shadow-emerald-500/5 text-emerald-700 dark:text-emerald-400 flex items-center justify-between animate-in fade-in slide-in-from-top-5">
          <div class="flex items-center gap-3">
            <div class="p-2 bg-emerald-500/20 rounded-xl"><span class="material-icons text-xl">check_circle</span></div>
            <span class="font-bold text-sm tracking-wide">{{ successMsg }}</span>
          </div>
          <button (click)="successMsg=''" class="text-emerald-500 hover:text-emerald-800 p-2"><span class="material-icons text-lg">close</span></button>
        </div>

        <!-- Advanced Filters -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] p-6">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
            <div class="group col-span-1">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">school</span> Filter Level</label>
              <select class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all appearance-none"
                      [(ngModel)]="filterGradeId"
                      (change)="applyFilter()">
                <option [ngValue]="null">Universal Grade Array</option>
                <option *ngFor="let g of grades" [ngValue]="g.id">{{ g.name }}</option>
              </select>
            </div>
            <div class="group col-span-1">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">architecture</span> Filter Pathway</label>
              <select class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all appearance-none"
                      [(ngModel)]="filterDeptId"
                      (change)="applyFilter()">
                <option [ngValue]="null">Universal Department Array</option>
                <option *ngFor="let d of departments" [ngValue]="d.id">{{ d.name }}</option>
              </select>
            </div>
            <div class="group col-span-1">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">how_to_reg</span> Assignment State</label>
              <select class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all appearance-none"
                      [(ngModel)]="filterAssigned"
                      (change)="applyFilter()">
                <option [ngValue]="null">All Enrollments</option>
                <option [ngValue]="false">Pending Placement (Unassigned)</option>
                <option [ngValue]="true">Active Placement (Assigned)</option>
              </select>
            </div>
             <div class="group col-span-1">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">search</span> Real-time Search</label>
              <input type="text" class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all appearance-none"
                      [(ngModel)]="searchQuery"
                      (keyup)="applyFilter()"
                      placeholder="Search name or email...">
            </div>
          </div>
        </div>

        <!-- Loading State -->
        <div *ngIf="loading" class="flex flex-col items-center justify-center py-20 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl border border-white/50 dark:border-slate-700/50">
          <div class="relative w-16 h-16">
            <div class="absolute inset-0 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin"></div>
            <div class="absolute inset-2 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin-reverse"></div>
          </div>
          <p class="text-teal-900/60 dark:text-teal-200/60 font-bold text-xs mt-6 tracking-widest uppercase animate-pulse">Syncing User Matrix...</p>
        </div>

        <!-- Empty State -->
        <div *ngIf="!loading && filtered.length === 0" class="flex flex-col justify-center items-center py-20 px-8 text-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 rounded-[3rem] shadow-sm">
           <div class="w-24 h-24 mb-6 rounded-[2rem] bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400 border border-white dark:border-slate-700 shadow-inner rotate-3">
             <span class="material-icons text-[48px] -rotate-3 text-teal-300">person_off</span>
           </div>
           <h5 class="text-3xl font-black font-outfit text-slate-800 dark:text-white mb-4">No Matrix Results</h5>
           <p class="text-slate-500 font-medium max-w-md leading-relaxed mb-8">
             Adjust your filter parameters or enroll new users into the core directory to populate the database.
           </p>
        </div>

        <div *ngIf="!loading && filtered.length > 0" class="flex items-center justify-between px-2">
           <span class="inline-flex items-center px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 font-bold text-[10px] tracking-widest border border-amber-500/20 uppercase">
             <span class="w-2 h-2 rounded-full bg-amber-500 mr-2 animate-pulse"></span> {{ unassignedCount }} Unassigned Nodes Detected
           </span>
           <div class="flex items-center gap-3">
             <span class="text-xs font-bold text-slate-500 tracking-wide uppercase">Total Records: <span class="text-teal-600 dark:text-teal-400">{{ filtered.length }}</span></span>
             <div class="px-3 py-1 bg-white/60 dark:bg-slate-800/60 rounded-lg border border-white/50 dark:border-slate-700/50 text-xs font-bold shadow-sm">
                Page {{ currentPage }} of {{ totalPages() }}
             </div>
           </div>
        </div>

        <!-- Table Layout for Students -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm overflow-hidden" *ngIf="!loading && filtered.length > 0">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
               <thead>
                  <tr class="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700/50">
                     <th class="py-4 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400 w-12">#</th>
                     <th class="py-4 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Name & Email</th>
                     <th class="py-4 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Level & Dept</th>
                     <th class="py-4 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Placement</th>
                     <th class="py-4 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
                  </tr>
               </thead>
               <tbody>
                  <tr *ngFor="let s of paginatedStudents; let i = index" 
                      class="border-b border-slate-50 dark:border-slate-800/50 hover:bg-white dark:hover:bg-slate-800 transition-colors group relative"
                      [ngClass]="s.classId ? 'border-l-4 border-l-teal-400' : 'border-l-4 border-l-amber-400'">
                    
                    <td class="py-4 px-6">
                      <div class="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-inner border"
                           [ngClass]="s.classId ? 'bg-teal-50 text-teal-600 border-teal-100 dark:bg-teal-900/30 dark:border-teal-800' : 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/30 dark:border-amber-800'">
                         {{ (currentPage - 1) * pageSize + i + 1 }}
                      </div>
                    </td>
                    <td class="py-4 px-6">
                      <div class="flex items-center gap-3">
                         <div class="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 shrink-0 border border-slate-200 dark:border-slate-600 shadow-sm relative overflow-hidden">
                           <span class="material-icons text-[18px] z-10">{{ s.classId ? 'person' : 'engineering' }}</span>
                           <div class="absolute inset-0 opacity-10 bg-[url('data:image/svg+xml;base64,...')]"></div>
                         </div>
                         <div>
                            <span class="block text-sm font-bold text-slate-900 dark:text-white">{{ s.prenom }} {{ s.nom }}</span>
                            <span class="text-xs font-mono font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50 px-2 py-1 rounded border border-slate-100 dark:border-slate-800 mt-1">{{ s.email }}</span>
                         </div>
                      </div>
                    </td>
                    <td class="py-4 px-6">
                      <div class="flex flex-col gap-1.5">
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black border bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800 dark:text-indigo-400 w-fit">
                          L: {{ s.grade?.name || gradeName(s.gradeId) }}
                        </span>
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black border bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 w-fit">
                          D: {{ s.department?.name || deptName(s.departmentId) | slice:0:15 }}{{ (s.department?.name || deptName(s.departmentId)).length > 15 ? '...' : '' }}
                        </span>
                      </div>
                    </td>
                    <td class="py-4 px-6 text-center">
                       <div class="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest shadow-sm"
                            [ngClass]="s.classId ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800' : 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800'">
                         <span class="w-1.5 h-1.5 rounded-full" [ngClass]="s.classId ? 'bg-emerald-500' : 'bg-amber-500 animate-ping'"></span>
                         {{ s.classId ? 'Allocated' : 'Pending Placement' }}
                       </div>
                    </td>
                    <td class="py-4 px-6 text-right">
                       <div class="flex items-center justify-end gap-2 opacity-100 group-hover:opacity-100 transition-opacity">
                         <button (click)="delete(s)" class="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-900 text-rose-500 dark:text-rose-400 border border-slate-200 dark:border-slate-700 hover:bg-rose-500 hover:border-rose-500 hover:text-white transition-all shadow-sm focus:outline-none" title="Demolish Node">
                           <span class="material-icons text-[16px]">delete</span>
                         </button>
                       </div>
                    </td>
                  </tr>
               </tbody>
            </table>
          </div>
          
          <!-- Pagination Controls -->
          <div class="px-6 py-4 border-t border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row gap-4 items-center justify-between">
             <div class="flex items-center gap-3">
               <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Rows per page:</span>
               <select class="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
                       [(ngModel)]="pageSize"
                       (change)="currentPage = 1">
                 <option [value]="5">5</option>
                 <option [value]="10">10</option>
                 <option [value]="25">25</option>
                 <option [value]="50">50</option>
               </select>
             </div>

             <div class="flex gap-1.5">
               <button class="w-8 h-8 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
                       (click)="currentPage = currentPage - 1"
                       [disabled]="currentPage === 1">
                 <span class="material-icons text-[16px]">chevron_left</span>
               </button>
               
               <ng-container *ngFor="let page of getPageNumbers()">
                 <button *ngIf="page !== -1" 
                         class="w-8 h-8 flex items-center justify-center rounded-lg border text-xs font-bold transition-all focus:outline-none"
                         [ngClass]="page === currentPage ? 'bg-teal-500 text-white border-teal-500 shadow-lg shadow-teal-500/30' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'"
                         (click)="currentPage = page">
                   {{ page }}
                 </button>
                 <span *ngIf="page === -1" class="w-8 h-8 flex items-center justify-center text-slate-400 text-xs font-bold">...</span>
               </ng-container>

               <button class="w-8 h-8 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
                       (click)="currentPage = currentPage + 1"
                       [disabled]="currentPage >= totalPages()">
                 <span class="material-icons text-[16px]">chevron_right</span>
               </button>
             </div>
          </div>

        </div>

        <!-- Delete Modal -->
        <div *ngIf="confirmDelete" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-8 max-w-md w-full shadow-2xl border border-rose-100 dark:border-rose-900/50 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
            
            <div class="flex items-center gap-4 mb-6 relative z-10">
              <div class="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-800 shadow-inner">
                <span class="material-icons">no_accounts</span>
              </div>
              <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white">Expel Node</h4>
            </div>
            
            <p class="text-slate-600 dark:text-slate-300 font-medium mb-8 relative z-10 leading-relaxed text-sm">
              Are you certain you want to purge <strong class="text-rose-600 dark:text-rose-400">{{ confirmDelete.prenom }} {{ confirmDelete.nom }}</strong> from the central directory? 
              This action cannot be undone.
            </p>
            
            <div class="flex gap-3 relative z-10">
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors focus:outline-none" (click)="confirmDelete=null">
                Abort
              </button>
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-white bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/30 transition-all hover:-translate-y-0.5 focus:outline-none" (click)="confirmDeleteAction()">
                Acknowledge
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class StudentListComponent implements OnInit {
  establishmentId!: number;
  students: MockStudent[] = [];
  filtered: MockStudent[] = [];
  grades: Grade[] = [];
  departments: Department[] = [];
  loading = true;
  successMsg = '';
  
  filterGradeId: number | null = null;
  filterDeptId: number | null = null;
  filterAssigned: boolean | null = null;
  searchQuery: string = '';
  
  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  confirmDelete: MockStudent | null = null;

  constructor(
    private studentService: MockStudentService,
    private gradeService: GradeService,
    private deptService: DepartmentService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    // Load grades and departments first, then load students
    this.gradeService.getByEstablishment(this.establishmentId).subscribe({
      next: data => {
        this.grades = data;
        this.deptService.getByEstablishment(this.establishmentId).subscribe({
          next: deptData => {
            this.departments = deptData;
            this.load();
          },
          error: () => this.load()
        });
      },
      error: () => this.load()
    });
  }

  load() {
    this.loading = true;
    this.studentService.getByEstablishment(this.establishmentId).subscribe({
      next: data => {
        this.students = data;
        this.applyFilter();
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  applyFilter() {
    let temp = this.students;

    if (this.filterGradeId) {
      temp = temp.filter(s => s.gradeId === this.filterGradeId || s.grade?.id === this.filterGradeId);
    }
    if (this.filterDeptId) {
      temp = temp.filter(s => s.departmentId === this.filterDeptId || s.department?.id === this.filterDeptId);
    }
    if (this.filterAssigned !== null) {
      if (this.filterAssigned) {
        temp = temp.filter(s => !!s.classId);
      } else {
        temp = temp.filter(s => !s.classId);
      }
    }
    
    if (this.searchQuery && this.searchQuery.trim() !== '') {
      const q = this.searchQuery.toLowerCase().trim();
      temp = temp.filter(s => 
        (s.nom?.toLowerCase() || '').includes(q) ||
        (s.prenom?.toLowerCase() || '').includes(q) ||
        (s.email?.toLowerCase() || '').includes(q)
      );
    }

    this.filtered = temp;
    this.currentPage = 1; // reset to first page on filter change
  }

  get paginatedStudents(): MockStudent[] {
    const start = (this.currentPage - 1) * this.pageSize;
    const size = typeof this.pageSize === 'string' ? parseInt(this.pageSize, 10) : this.pageSize;
    return this.filtered.slice(start, start + size);
  }

  totalPages(): number {
    const size = typeof this.pageSize === 'string' ? parseInt(this.pageSize, 10) : this.pageSize;
    return Math.ceil(this.filtered.length / size) || 1;
  }

  getPageNumbers(): number[] {
    const total = this.totalPages();
    if (total <= 1) return [];
    
    const current = this.currentPage;
    const maxPagesToShow = 5;
    
    if (total <= maxPagesToShow) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    let start = Math.max(current - 2, 1);
    let end = Math.min(start + maxPagesToShow - 1, total);

    if (end - start < maxPagesToShow - 1) {
      start = Math.max(end - maxPagesToShow + 1, 1);
    }

    const pages: number[] = [];
    if (start > 1) {
      pages.push(1);
      if (start > 2) pages.push(-1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < total) {
      if (end < total - 1) pages.push(-1);
      pages.push(total);
    }

    return pages;
  }

  get unassignedCount(): number {
    return this.students.filter(s => !s.classId).length;
  }

  gradeName(gradeId: number | undefined): string {
    if (!gradeId) return '-';
    return this.grades.find(g => g.id === gradeId)?.name || 'Unknown';
  }

  deptName(deptId: number | undefined): string {
    if (!deptId) return '-';
    return this.departments.find(d => d.id === deptId)?.name || 'Unknown';
  }

  delete(s: MockStudent) { this.confirmDelete = s; }

  confirmDeleteAction() {
    if (!this.confirmDelete) return;
    this.studentService.delete(this.confirmDelete.id!).subscribe({
      next: () => {
        this.successMsg = 'Student deleted.';
        this.confirmDelete = null;
        this.load();
      },
      error: () => this.confirmDelete = null
    });
  }
}