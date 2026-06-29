import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService, Room } from '../../../../../services/room.service';

@Component({
  selector: 'app-room-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-rose-300/30 dark:bg-rose-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-amber-300/30 dark:bg-amber-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-2xl mx-auto space-y-6">
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div class="flex items-center gap-5">
            <button (click)="goBack()" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all">
              <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Back
            </button>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-900 to-amber-900 dark:from-rose-100 dark:to-amber-200 font-outfit">
                {{ isEdit ? 'Edit Room' : 'Create New Room' }}
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                {{ isEdit ? 'Modify facilities' : 'Register new facility' }}
              </p>
            </div>
          </div>
        </div>

        <!-- Form Card -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div class="p-8 space-y-6">
            <form (ngSubmit)="save()" class="space-y-6">
              <!-- Room Name -->
              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Room Name *</label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" 
                       [(ngModel)]="form.name" name="name" required placeholder="ex: Salle A1" />
              </div>

              <!-- Type and Capacity -->
              <div class="grid grid-cols-2 gap-6">
                <div class="group">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Type *</label>
                  <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white appearance-none" 
                          [(ngModel)]="form.type" name="type">
                    <option value="CLASSROOM">Classroom</option>
                    <option value="LAB">Lab</option>
                    <option value="AMPHITHEATER">Amphitheater</option>
                    <option value="CONFERENCE">Conference</option>
                  </select>
                </div>
                <div class="group">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Capacity *</label>
                  <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" 
                         type="number" [(ngModel)]="form.capacity" name="capacity" required />
                </div>
              </div>

              <!-- Building and Floor -->
              <div class="grid grid-cols-2 gap-6">
                <div class="group">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Building</label>
                  <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" 
                         [(ngModel)]="form.building" name="building" placeholder="ex: Bloc A" />
                </div>
                <div class="group">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Floor</label>
                  <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" 
                         type="number" [(ngModel)]="form.floor" name="floor" />
                </div>
              </div>

              <!-- Equipment Checkboxes -->
              <div class="space-y-3">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">Equipment</label>
                <div class="flex items-center gap-3 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 transition-all cursor-pointer">
                  <input type="checkbox" [(ngModel)]="form.hasProjector" name="hasProjector" id="projector" class="w-5 h-5 rounded border-slate-300 text-rose-600 focus:ring-rose-500" />
                  <label for="projector" class="text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex-1">Has Projector</label>
                </div>
                <div class="flex items-center gap-3 p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 transition-all cursor-pointer">
                  <input type="checkbox" [(ngModel)]="form.hasComputers" name="hasComputers" id="computers" class="w-5 h-5 rounded border-slate-300 text-rose-600 focus:ring-rose-500" />
                  <label for="computers" class="text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer flex-1">Has Computers (Lab)</label>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="flex gap-4 pt-4">
                <button type="submit" class="flex-1 relative group inline-flex items-center justify-center py-3 px-6 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 focus:outline-none rounded-xl overflow-hidden">
                  <div class="absolute inset-0 bg-gradient-to-r from-rose-500 to-amber-500 shadow-lg shadow-rose-500/30 transition-all duration-300 group-hover:shadow-rose-500/50 z-0"></div>
                  <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
                  <span class="relative z-10 flex items-center">
                    <span class="material-icons text-xl mr-2">{{ isEdit ? 'edit' : 'add' }}</span>
                    {{ isEdit ? 'Update Room' : 'Create Room' }}
                  </span>
                </button>
                <button type="button" (click)="goBack()" class="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  Cancel
                </button>
              </div>

              <!-- Error Message -->
              <div *ngIf="error" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 shadow-lg shadow-rose-500/5 text-rose-700 dark:text-rose-400 flex items-center gap-3 animate-in fade-in slide-in-from-top-5">
                <span class="material-icons text-xl">error</span>
                <span class="font-bold text-sm">{{ error }}</span>
              </div>
            </form>
          </div>
      </div>
    </div>
  `
})
export class RoomFormComponent implements OnInit {
  isEdit = false;
  roomId!: number;
  establishmentId!: number;
  error = '';

  form: Room = {
    name: '', type: 'CLASSROOM', capacity: 30,
    hasProjector: false, hasComputers: false
  };

  constructor(
    private service: RoomService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    const path = this.route.snapshot.routeConfig?.path || '';

    if (path.includes('edit')) {
      this.isEdit = true;
      this.roomId = Number(this.route.snapshot.params['id']);
      this.service.getById(this.roomId).subscribe({
        next: r => {
          this.form = { ...r };
          this.establishmentId = r.establishment?.id;
        },
        error: () => this.error = 'Could not load room'
      });
    } else {
      this.isEdit = false;
      this.establishmentId = Number(this.route.snapshot.params['id']);
    }
  }

  save() {
    if (this.isEdit) {
      this.service.update(this.roomId, this.form).subscribe({
        next: () => this.router.navigate(
          ['/admin', 'establishments', this.establishmentId, 'rooms']
        ),
        error: err => this.error = err.error?.message || 'Update failed'
      });
    } else {
      this.service.create(this.establishmentId, this.form).subscribe({
        next: () => this.router.navigate(
          ['/admin', 'establishments', this.establishmentId, 'rooms']
        ),
        error: err => this.error = err.error?.message || 'Create failed'
      });
    }
  }

  goBack() { window.history.back(); }
}