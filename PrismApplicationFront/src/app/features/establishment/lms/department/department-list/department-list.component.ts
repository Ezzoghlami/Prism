import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { DepartmentService, Department } from '../../../../../services/department.service';
import { UserService, User } from '../../../../../services/user.service';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 rotate-3">
              <span class="material-icons text-3xl -rotate-3">account_tree</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-900 to-purple-900 dark:from-indigo-100 dark:to-purple-200 font-outfit">
                Academic Departments
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                STRUCTURAL ORGANIZATION & FILIÈRES
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'dashboard']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Back</span>
            </a>
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'departments', 'new']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
               <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
               <span class="material-icons text-[18px] mr-2 relative z-10">add_business</span>
               <span class="relative z-10 text-white">New Department</span>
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
        <div *ngIf="errorMsg" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 shadow-lg shadow-rose-500/5 text-rose-700 dark:text-rose-400 flex items-center justify-between animate-in fade-in slide-in-from-top-5">
           <div class="flex items-center gap-3">
            <div class="p-2 bg-rose-500/20 rounded-xl"><span class="material-icons text-xl">error_outline</span></div>
            <span class="font-bold text-sm tracking-wide">{{ errorMsg }}</span>
          </div>
          <button (click)="errorMsg=''" class="text-rose-500 hover:text-rose-800 p-2"><span class="material-icons text-lg">close</span></button>
        </div>

        <!-- Loading State -->
        <div *ngIf="loading" class="flex flex-col items-center justify-center py-20 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl border border-white/50 dark:border-slate-700/50">
          <div class="relative w-16 h-16">
            <div class="absolute inset-0 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <div class="absolute inset-2 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin-reverse"></div>
          </div>
          <p class="text-indigo-900/60 dark:text-indigo-200/60 font-bold text-xs mt-6 tracking-widest uppercase animate-pulse">Fetching Hierarchy...</p>
        </div>

        <!-- Empty State -->
        <div *ngIf="!loading && departments.length === 0" class="flex flex-col justify-center items-center py-20 px-8 text-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 rounded-[3rem] shadow-sm">
           <div class="w-24 h-24 mb-6 rounded-[2rem] bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400 border border-white dark:border-slate-700 shadow-inner rotate-3">
             <span class="material-icons text-[48px] -rotate-3 text-indigo-300">folder_open</span>
           </div>
           <h5 class="text-3xl font-black font-outfit text-slate-800 dark:text-white mb-4">No Framework Defined</h5>
           <p class="text-slate-500 font-medium max-w-md leading-relaxed mb-8">
             Create your first organizational department to begin managing academic classes, grades, and faculty structures.
           </p>
           <a [routerLink]="['/admin', 'establishments', establishmentId, 'departments', 'new']"
              class="group relative inline-flex items-center justify-center px-8 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-0.5 transition-all duration-300">
             <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
             <span class="material-icons mr-2 relative z-10 text-[20px]">add</span> <span class="relative z-10">Establish Core Framework</span>
           </a>
        </div>

        <!-- Department Grid Layout -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" *ngIf="!loading && departments.length > 0">
           
           <div *ngFor="let d of departments" class="group relative flex flex-col p-6 rounded-[2rem] bg-white/60 dark:bg-slate-800/60 backdrop-blur-md border border-white/50 dark:border-slate-700/50 shadow-sm hover:shadow-xl transition-all duration-500 hover:-translate-y-1">
             
             <!-- Glowing Gradient Edge -->
             <div class="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 rounded-b-[2rem]"></div>

             <div class="flex justify-between items-start mb-6 border-b border-slate-100 dark:border-slate-700 pb-4">
               <div>
                  <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white mb-1.5 leading-tight">{{ d.name }}</h4>
                  <span class="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                    CODE: {{ d.code }}
                  </span>
               </div>
               <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center text-indigo-500 shrink-0">
                 <span class="material-icons">architecture</span>
               </div>
             </div>

             <div class="flex-1">
               <p class="text-sm font-medium text-slate-600 dark:text-slate-400 mb-6 line-clamp-3 leading-relaxed">
                 {{ d.description || 'No operational description attached to this macro-structure.' }}
               </p>

               <div class="mb-6" *ngIf="d.grades && d.grades.length > 0">
                 <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Attached Grades</p>
                 <div class="flex flex-wrap gap-1.5">
                   <span *ngFor="let g of d.grades" class="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/50 rounded-lg text-xs font-bold transition-all hover:bg-indigo-100 dark:hover:bg-indigo-800/50">
                     {{ g.name }}
                   </span>
                 </div>
               </div>

               <div class="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                 <div class="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500">
                   <span class="material-icons text-[16px]">person</span>
                 </div>
                 <div class="flex flex-col">
                   <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Department Head</span>
                   <span class="text-xs font-bold text-slate-700 dark:text-slate-300">{{ getHeadName(d.headUserId) }}</span>
                 </div>
               </div>
             </div>

             <div class="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700 flex gap-2">
               <a [routerLink]="['/admin', 'departments', d.id, 'classes']" class="flex-1 flex items-center justify-center px-3 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-lg text-xs font-bold transition-colors">
                 Manage Classes
               </a>
               <a [routerLink]="['/admin', 'departments', d.id, 'edit']" class="flex items-center justify-center px-3 py-2 bg-slate-50 text-slate-600 hover:bg-amber-500 hover:text-white rounded-lg transition-colors border border-slate-200 hover:border-transparent">
                 <span class="material-icons text-[16px]">edit</span>
               </a>
               <button (click)="delete(d)" class="flex items-center justify-center px-3 py-2 bg-slate-50 text-slate-600 hover:bg-rose-500 hover:text-white rounded-lg transition-colors border border-slate-200 hover:border-transparent">
                 <span class="material-icons text-[16px]">delete</span>
               </button>
             </div>
             
           </div>
        </div>

        <!-- Delete Modal -->
        <div *ngIf="confirmDelete" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-8 max-w-md w-full shadow-2xl border border-rose-100 dark:border-rose-900/50 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2"></div>
            
            <div class="flex items-center gap-4 mb-6 relative z-10">
              <div class="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <span class="material-icons">warning</span>
              </div>
              <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white">Eliminate Department</h4>
            </div>
            
            <p class="text-slate-600 dark:text-slate-300 font-medium mb-8 relative z-10 leading-relaxed">
              Are you certain you want to purge <strong class="text-rose-600 dark:text-rose-400">{{ confirmDelete.name }} ({{ confirmDelete.code }})</strong> from the system schema? 
              This will permanently sever all connected class pipelines.
            </p>
            
            <div class="flex gap-3 relative z-10">
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" (click)="confirmDelete=null">
                Abort
              </button>
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/30 transition-all hover:-translate-y-0.5" (click)="confirmDeleteAction()">
                Acknowledge Purge
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class DepartmentListComponent implements OnInit {
  departments: Department[] = [];
  establishmentId!: number;
  loading = true;
  successMsg = '';
  errorMsg = '';
  confirmDelete: Department | null = null;
  userCache: Map<number, User> = new Map();

  constructor(
    private service: DepartmentService,
    private userService: UserService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    this.load();
  }

  load() {
    this.loading = true;
    this.service.getByEstablishment(this.establishmentId).subscribe({
      next: data => { 
        this.departments = data;
        // Load user data for all department heads
        this.departments.forEach(d => {
          if (d.headUserId && !this.userCache.has(d.headUserId)) {
            this.userService.getById(d.headUserId).subscribe({
              next: user => this.userCache.set(user.id!, user),
              error: () => {}
            });
          }
        });
        this.loading = false;
      },
      error: () => { this.loading = false; this.errorMsg = 'Failed to load departments.'; }
    });
  }

  getHeadName(headUserId: number | undefined): string {
    if (!headUserId) return 'UNASSIGNED';
    const user = this.userCache.get(headUserId);
    if (user) {
      return `${user.prenom} ${user.nom}`.trim();
    }
    return 'Loading...';
  }

  delete(d: Department) { this.confirmDelete = d; }

  confirmDeleteAction() {
    if (!this.confirmDelete) return;
    this.service.delete(this.confirmDelete.id!).subscribe({
      next: () => {
        this.successMsg = `Department "${this.confirmDelete!.name}" deleted successfully.`;
        this.confirmDelete = null;
        this.load();
      },
      error: () => {
        this.errorMsg = 'Failed to delete department.';
        this.confirmDelete = null;
      }
    });
  }
}