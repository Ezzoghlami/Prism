import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { RoomService, Room } from '../../../../../services/room.service';

@Component({
  selector: 'app-room-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-sky-300/30 dark:bg-sky-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-blue-300/30 dark:bg-blue-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-sky-500/30 -rotate-3">
              <span class="material-icons text-3xl rotate-3">meeting_room</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-sky-900 to-blue-900 dark:from-sky-100 dark:to-blue-200 font-outfit">
                Facility & Spatial Grid
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                CLASSROOMS, LABS & AMPHITHEATERS
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'dashboard']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Back</span>
            </a>
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'rooms', 'new']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 rounded-xl shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
               <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
               <span class="material-icons text-[18px] mr-2 relative z-10">domain_add</span>
               <span class="relative z-10 text-white">Allocate Facility</span>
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

        <!-- Filter Section -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] p-6">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
            <div class="group col-span-1">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">category</span> Room Type</label>
              <select class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all appearance-none"
                      [(ngModel)]="filterType"
                      (change)="applyFilter()">
                <option [ngValue]="null">All Room Types</option>
                <option value="CLASSROOM">Classroom</option>
                <option value="LAB">Lab</option>
                <option value="AMPHITHEATER">Amphitheater</option>
                <option value="CONFERENCE">Conference</option>
              </select>
            </div>
            <div class="group col-span-1">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">lock</span> Availability</label>
              <select class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all appearance-none"
                      [(ngModel)]="filterAvailability"
                      (change)="applyFilter()">
                <option [ngValue]="null">All Rooms</option>
                <option [ngValue]="true">Available Only</option>
                <option [ngValue]="false">Unavailable Only</option>
              </select>
            </div>
            <div class="group col-span-2">
              <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2"><span class="material-icons text-[14px]">search</span> Search by Name</label>
              <input type="text" class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all appearance-none"
                      [(ngModel)]="searchQuery"
                      (keyup)="applyFilter()"
                      placeholder="Search room name...">
            </div>
          </div>
        </div>

        <!-- Loading State -->
        <div *ngIf="loading" class="flex flex-col items-center justify-center py-20 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl border border-white/50 dark:border-slate-700/50">
          <div class="relative w-16 h-16">
            <div class="absolute inset-0 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin"></div>
            <div class="absolute inset-2 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin-reverse"></div>
          </div>
          <p class="text-sky-900/60 dark:text-sky-200/60 font-bold text-xs mt-6 tracking-widest uppercase animate-pulse">Scanning Blueprint...</p>
        </div>

        <!-- Empty State -->
        <div *ngIf="!loading && filtered.length === 0" class="flex flex-col justify-center items-center py-20 px-8 text-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 rounded-[3rem] shadow-sm">
           <div class="w-24 h-24 mb-6 rounded-[2rem] bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400 border border-white dark:border-slate-700 shadow-inner rotate-3">
             <span class="material-icons text-[48px] -rotate-3 text-sky-300">holiday_village</span>
           </div>
           <h5 class="text-3xl font-black font-outfit text-slate-800 dark:text-white mb-4">Unmapped Territory</h5>
           <p class="text-slate-500 font-medium max-w-md leading-relaxed mb-8">
             No facilities match your search criteria. Try adjusting your filters or allocate new rooms.
           </p>
           <a [routerLink]="['/admin', 'establishments', establishmentId, 'rooms', 'new']"
              class="group relative inline-flex items-center justify-center px-8 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 rounded-xl shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 hover:-translate-y-0.5 transition-all duration-300">
             <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
             <span class="material-icons mr-2 relative z-10 text-[20px]">add</span> <span class="relative z-10">Allocate Facility</span>
           </a>
        </div>

        <div *ngIf="!loading && filtered.length > 0" class="flex items-center justify-between px-2">
           <div class="flex items-center gap-3">
             <span class="text-xs font-bold text-slate-500 tracking-wide uppercase">Total Rooms: <span class="text-sky-600 dark:text-sky-400">{{ filtered.length }}</span></span>
             <div class="px-3 py-1 bg-white/60 dark:bg-slate-800/60 rounded-lg border border-white/50 dark:border-slate-700/50 text-xs font-bold shadow-sm">
                Page {{ currentPage }} of {{ totalPages() }}
             </div>
           </div>
        </div>

        <!-- Room Spatial Grid with Pagination -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" *ngIf="!loading && paginatedRooms.length > 0">
           
           <div *ngFor="let r of paginatedRooms" class="group relative flex flex-col rounded-[2rem] bg-white/60 dark:bg-slate-800/60 backdrop-blur-md border border-white/50 dark:border-slate-700/50 shadow-sm hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 overflow-hidden" [ngClass]="{'opacity-60': !r.isAvailable}">
             
             <!-- Glowing Gradient Edge based on Room Type -->
             <div class="absolute inset-x-0 top-0 h-1.5 transition-transform duration-500 origin-left"
                  [ngClass]="{
                    'bg-gradient-to-r from-sky-400 to-blue-500': r.type === 'CLASSROOM',
                    'bg-gradient-to-r from-amber-400 to-orange-500': r.type === 'LAB',
                    'bg-gradient-to-r from-emerald-400 to-teal-500': r.type === 'AMPHITHEATER',
                    'bg-gradient-to-r from-slate-400 to-slate-600': r.type === 'CONFERENCE'
                  }"></div>

             <div class="p-6 pb-0 flex-1">
               <div class="flex justify-between items-start mb-4">
                 <div class="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-inner"
                      [ngClass]="{
                        'bg-sky-100 text-sky-600 dark:bg-sky-900/30': r.type === 'CLASSROOM',
                        'bg-amber-100 text-amber-600 dark:bg-amber-900/30': r.type === 'LAB',
                        'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30': r.type === 'AMPHITHEATER',
                        'bg-slate-200 text-slate-600 dark:bg-slate-700': r.type === 'CONFERENCE'
                      }">
                    <span class="material-icons text-[24px]">
                      {{ r.type === 'CLASSROOM' ? 'class' : (r.type === 'LAB' ? 'science' : (r.type === 'AMPHITHEATER' ? 'account_balance' : 'meeting_room')) }}
                    </span>
                 </div>

                 <!-- Availability Switch -->
                 <label class="relative inline-flex items-center cursor-pointer" [title]="r.isAvailable ? 'Click to mark as unavailable' : 'Click to mark as available'">
                   <input type="checkbox" class="sr-only peer" [checked]="r.isAvailable" (change)="toggleAvailability(r)">
                   <div class="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                 </label>
               </div>

               <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white leading-tight mb-2">{{ r.name }}</h4>
               <div class="flex items-center gap-2 mb-4">
                 <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border"
                       [ngClass]="{
                          'bg-sky-50 text-sky-700 border-sky-200': r.type === 'CLASSROOM',
                          'bg-amber-50 text-amber-700 border-amber-200': r.type === 'LAB',
                          'bg-emerald-50 text-emerald-700 border-emerald-200': r.type === 'AMPHITHEATER',
                          'bg-slate-50 text-slate-700 border-slate-200': r.type === 'CONFERENCE'
                       }">
                   {{ r.type }}
                 </span>
                 <span *ngIf="!r.isAvailable" class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border bg-rose-50 border-rose-200 text-rose-700">LOCKED</span>
               </div>

               <div class="space-y-3.5 pt-4 border-t border-slate-100 dark:border-slate-700/50">
                 
                 <div class="flex items-center text-sm font-medium text-slate-600 dark:text-slate-300 group/item">
                   <div class="w-6 flex justify-center"><span class="material-icons text-[16px] text-slate-400 group-hover/item:text-indigo-500 transition-colors">groups</span></div>
                   <span><strong class="text-slate-900 dark:text-white">{{ r.capacity }}</strong> Max Occupancy</span>
                 </div>
                 
                 <div class="flex items-center text-sm font-medium text-slate-600 dark:text-slate-300 group/item">
                   <div class="w-6 flex justify-center"><span class="material-icons text-[16px] text-slate-400 group-hover/item:text-indigo-500 transition-colors">location_city</span></div>
                   <span>{{ r.building || 'Blueprint Unknown' }} <span *ngIf="r.floor != null" class="opacity-50">• F{{ r.floor }}</span></span>
                 </div>
                 
                 <div class="flex items-start text-sm font-medium text-slate-600 dark:text-slate-300 group/item pt-1">
                   <div class="w-6 flex justify-center mt-0.5"><span class="material-icons text-[16px] text-slate-400 group-hover/item:text-indigo-500 transition-colors">memory</span></div>
                   <div class="flex flex-wrap gap-1.5">
                     <span *ngIf="r.hasProjector" class="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-md text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Projector</span>
                     <span *ngIf="r.hasComputers" class="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-md text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Terminals</span>
                     <span *ngIf="!r.hasProjector && !r.hasComputers" class="text-slate-400 text-xs italic">No digital assets</span>
                   </div>
                 </div>

               </div>
               
             </div>

             <!-- Bottom Action Bar -->
             <div class="mt-6 p-2 bg-slate-50/80 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-700/50 flex gap-2">
               <a [routerLink]="['/admin', 'rooms', r.id, 'edit']" class="flex-1 flex items-center justify-center py-2.5 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400 rounded-xl text-xs font-bold transition-all shadow-sm">
                 <span class="material-icons text-[16px] mr-1.5">edit</span> Modify
               </a>
               <button (click)="delete(r)" class="flex items-center justify-center px-4 py-2.5 bg-white dark:bg-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500 dark:hover:text-white rounded-xl transition-all shadow-sm">
                 <span class="material-icons text-[18px]">delete_outline</span>
               </button>
             </div>
             
           </div>
        </div>

        <!-- Pagination Controls -->
        <div *ngIf="!loading && filtered.length > 0" class="px-6 py-4 border-t border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/50 rounded-b-3xl flex flex-col sm:flex-row gap-4 items-center justify-between">
           <div class="flex items-center gap-3">
             <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Rooms per page:</span>
             <select class="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
                     [(ngModel)]="pageSize"
                     (change)="currentPage = 1">
               <option [value]="6">6</option>
               <option [value]="12">12</option>
               <option [value]="24">24</option>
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
                       [ngClass]="page === currentPage ? 'bg-sky-500 text-white border-sky-500 shadow-lg shadow-sky-500/30' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'"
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
        <div *ngIf="confirmDelete" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-8 max-w-md w-full shadow-2xl border border-rose-100 dark:border-rose-900/50 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2"></div>
            
            <div class="flex items-center gap-4 mb-6 relative z-10">
              <div class="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <span class="material-icons">domain_disabled</span>
              </div>
              <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white">Demolish Room Array</h4>
            </div>
            
            <p class="text-slate-600 dark:text-slate-300 font-medium mb-8 relative z-10 leading-relaxed">
              You are about to unmap <strong class="text-rose-600 dark:text-rose-400">{{ confirmDelete.name }}</strong> from the physical grid framework. This action will disrupt any assigned schedules. Proceed?
            </p>
            
            <div class="flex gap-3 relative z-10">
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" (click)="confirmDelete=null">
                Abort
              </button>
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/30 transition-all hover:-translate-y-0.5" (click)="confirmDeleteAction()">
                Demolish
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class RoomListComponent implements OnInit {
  rooms: Room[] = [];
  filtered: Room[] = [];
  establishmentId!: number;
  loading = true;
  successMsg = '';
  errorMsg = '';
  confirmDelete: Room | null = null;

  // Filter
  filterType: string | null = null;
  filterAvailability: boolean | null = null;
  searchQuery: string = '';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 12;

  constructor(
    private service: RoomService,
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
        this.rooms = data;
        this.applyFilter();
        this.loading = false;
      },
      error: () => { this.loading = false; this.errorMsg = 'Failed to load rooms.'; }
    });
  }

  applyFilter() {
    let temp = this.rooms;

    if (this.filterType) {
      temp = temp.filter(r => r.type === this.filterType);
    }
    if (this.filterAvailability !== null) {
      temp = temp.filter(r => r.isAvailable === this.filterAvailability);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      temp = temp.filter(r => r.name.toLowerCase().includes(q));
    }

    this.filtered = temp;
    this.currentPage = 1; // Reset to first page when filter changes
  }

  get paginatedRooms(): Room[] {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    return this.filtered.slice(start, end);
  }

  totalPages(): number {
    return Math.ceil(this.filtered.length / this.pageSize);
  }

  getPageNumbers(): (number | number)[] {
    const total = this.totalPages();
    const current = this.currentPage;
    const pages: (number | number)[] = [];

    if (total <= 5) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push(-1);
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
        pages.push(i);
      }
      if (current < total - 2) pages.push(-1);
      pages.push(total);
    }
    return pages;
  }

  toggleAvailability(r: Room) {
    this.service.toggleAvailability(r.id!, !r.isAvailable).subscribe({
      next: () => {
        this.successMsg = `Room "${r.name}" marked as ${!r.isAvailable ? 'available' : 'unavailable'}.`;
        this.load();
      },
      error: () => this.errorMsg = 'Failed to update room availability.'
    });
  }

  delete(r: Room) { this.confirmDelete = r; }

  confirmDeleteAction() {
    if (!this.confirmDelete) return;
    this.service.delete(this.confirmDelete.id!).subscribe({
      next: () => {
        this.successMsg = `Room "${this.confirmDelete!.name}" deleted successfully.`;
        this.confirmDelete = null;
        this.load();
      },
      error: () => {
        this.errorMsg = 'Failed to delete room.';
        this.confirmDelete = null;
      }
    });
  }
}