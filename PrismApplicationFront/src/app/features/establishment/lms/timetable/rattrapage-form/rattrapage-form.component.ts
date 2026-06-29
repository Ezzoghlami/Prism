import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TimetableService, Course } from '../../../../../services/timetable.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { RoomService, Room } from '../../../../../services/room.service';
import { TeacherEstablishmentSearchComponent } from '../../shared/teacher-establishment-search/teacher-establishment-search.component';
import { CourseSearchComponent } from '../../shared/course-search/course-search.component';

@Component({
  selector: 'app-rattrapage-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TeacherEstablishmentSearchComponent, CourseSearchComponent],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
        <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-amber-300/30 dark:bg-amber-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
        <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-rose-300/30 dark:bg-rose-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
        <div class="absolute -bottom-32 left-1/2 w-[600px] h-[600px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/30 -rotate-3">
              <span class="material-icons text-3xl rotate-3">more_time</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-900 to-orange-900 dark:from-amber-100 dark:to-orange-200 font-outfit">
                Make-up Session Configurator
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                RATTRAPAGE SCHEDULING MODULE
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'calendar']" 
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Back to Timetable</span>
            </a>
          </div>
        </div>

        <!-- Global Notifications -->
        <div *ngIf="successMsg" class="p-4 rounded-2xl bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 shadow-lg shadow-emerald-500/5 text-emerald-700 dark:text-emerald-400 flex items-center justify-between animate-in fade-in slide-in-from-top-5">
          <div class="flex items-center gap-3">
            <div class="p-2 bg-emerald-500/20 rounded-xl"><span class="material-icons text-xl">check_circle</span></div>
            <span class="font-bold text-sm tracking-wide">Session added! <span class="font-medium">{{ successMsg }}</span></span>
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

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Configuration Form -->
          <div class="lg:col-span-7 space-y-6 relative z-30">
            <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
              
              <!-- Form Header -->
              <div class="rounded-t-3xl px-8 py-6 border-b border-amber-200/50 dark:border-amber-900/30 bg-gradient-to-r from-amber-50 to-transparent dark:from-amber-900/10">
                <div class="flex items-center justify-between">
                  <div>
                    <h3 class="text-lg font-bold text-slate-900 dark:text-white font-outfit flex items-center gap-2">
                       <span class="material-icons text-amber-500">warning_amber</span>
                       Emergency / Make-up Allocation
                    </h3>
                    <p class="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">Fill in session parameters</p>
                  </div>
                </div>
              </div>

              <!-- Form Body -->
              <div class="p-8 space-y-6">
                
                <div class="group relative">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Target Class *</label>
                  <select class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner appearance-none custom-select-arrow"
                          [(ngModel)]="form.classId"
                          (ngModelChange)="onClassChange()"
                          [class.border-rose-300]="submitted && !form.classId"
                          [class.focus:ring-rose-500]="submitted && !form.classId">
                    <option [ngValue]="null">-- Select an active class --</option>
                    <option *ngFor="let c of classes" [ngValue]="c.id">{{ c.name }} — Level {{ c.level }}</option>
                  </select>
                  <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.classId">Target class is mandatory.</div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                  <div class="group relative">
                    <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Course *</label>
                    <div class="relative z-50">
                      <app-course-search
                        inputId="rattrapage-course"
                        [selectedCourseId]="form.courseId"
                        (selectedCourseIdChange)="form.courseId = $event"
                        [invalid]="submitted && !form.courseId"
                      />
                    </div>
                    <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.courseId">Course payload missing.</div>
                  </div>
                  
                  <div class="group relative">
                    <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Instructor *</label>
                    <div class="relative z-40">
                      <app-teacher-establishment-search
                        inputId="rattrapage-teacher"
                        [establishmentId]="establishmentId"
                        [selectedTeacherId]="form.teacherId"
                        (selectedTeacherIdChange)="form.teacherId = $event"
                        [invalid]="submitted && !form.teacherId"
                      />
                    </div>
                    <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.teacherId">Instructor allocation required.</div>
                  </div>
                </div>

                <div class="group relative mt-6 border-t border-slate-100 dark:border-slate-800 pt-6">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Spatial Allocation (Room) *</label>
                  <select class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner appearance-none custom-select-arrow"
                          [(ngModel)]="form.roomId"
                          [class.border-rose-300]="submitted && !form.roomId"
                          [class.focus:ring-rose-500]="submitted && !form.roomId">
                    <option [ngValue]="null">-- Designate physical room --</option>
                    <option *ngFor="let r of rooms" [ngValue]="r.id">{{ r.name }} ({{ r.type }} · Max {{ r.capacity }})</option>
                  </select>
                  <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.roomId">Room designation missing.</div>
                </div>

                <div class="group relative mt-6">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Execution Date *</label>
                  <input type="date" class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner"
                         [(ngModel)]="form.date"
                         [class.border-rose-300]="submitted && !form.date"
                         [class.focus:ring-rose-500]="submitted && !form.date"/>
                  <div class="text-xs font-bold text-amber-600 dark:text-amber-500 mt-1.5 ml-1 flex items-center gap-1">
                    <span class="material-icons text-[14px]">info</span> Bypasses standard weekday restrictions.
                  </div>
                  <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.date">Valid date required.</div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                  <div class="group relative">
                    <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">T-Minus (Start) *</label>
                    <input type="time" class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold font-mono focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner"
                           [(ngModel)]="form.startTime"
                           [class.border-rose-300]="submitted && !form.startTime"
                           [class.focus:ring-rose-500]="submitted && !form.startTime"/>
                    <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.startTime">Start time critical.</div>
                  </div>
                  
                  <div class="group relative">
                    <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">T-Zero (End) *</label>
                    <input type="time" class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold font-mono focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner"
                           [(ngModel)]="form.endTime"
                           [class.border-rose-300]="submitted && !form.endTime"
                           [class.focus:ring-rose-500]="submitted && !form.endTime"/>
                    <div class="text-xs font-bold text-rose-500 mt-1.5 ml-1 absolute -bottom-5" *ngIf="submitted && !form.endTime">End time critical.</div>
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 border-t border-slate-100 dark:border-slate-800 pt-6">
                  <div class="group">
                    <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Format</label>
                    <div class="relative">
                      <select class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner appearance-none custom-select-arrow"
                              [(ngModel)]="form.sessionType">
                        <option value="LECTURE">Theory (LECTURE)</option>
                        <option value="TD">Directed Work (TD)</option>
                        <option value="TP">Practical Work (TP)</option>
                        <option value="EXAM">Evaluation (EXAM)</option>
                      </select>
                    </div>
                  </div>
                  <div class="group">
                    <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Academic Phase</label>
                    <div class="relative">
                      <select class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner appearance-none custom-select-arrow"
                              [(ngModel)]="form.semester">
                        <option value="S1">S1 (Fall)</option>
                        <option value="S2">S2 (Spring)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div class="group mt-6">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Academic Cycle Identifier</label>
                  <input type="text" class="w-full px-4 py-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner"
                         [(ngModel)]="form.academicYear"
                         placeholder="e.g. 2025-2026"/>
                </div>

                <div class="pt-6 mt-8 border-t border-slate-100 dark:border-slate-800">
                  <button class="w-full relative group inline-flex items-center justify-center py-4 px-6 text-sm font-black text-white uppercase tracking-widest transition-all duration-300 hover:-translate-y-1 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none" 
                          (click)="save()"
                          [disabled]="saving">
                    <div class="absolute inset-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 shadow-xl shadow-amber-500/30 transition-all duration-300 group-hover:shadow-amber-500/50 z-0"></div>
                    <div class="absolute inset-0 rounded-xl bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
                    <span class="relative z-10 flex items-center">
                      <svg *ngIf="saving" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      <span class="material-icons text-xl mr-2" *ngIf="!saving">bolt</span>
                      {{ saving ? 'INITIALIZING DIRECTIVE...' : 'AUTHORIZE RATTRAPAGE' }}
                    </span>
                  </button>
                </div>
                
              </div>
            </div>
          </div>

          <!-- Documentation Sidebar -->
          <div class="lg:col-span-5 space-y-6 relative z-10">
            
            <div class="rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl relative overflow-hidden">
               <div class="absolute top-0 right-0 p-8 opacity-5">
                 <span class="material-icons text-[150px] text-white">menu_book</span>
               </div>
               <div class="px-8 py-6 border-b border-slate-800 bg-gradient-to-r from-slate-800/80 to-transparent relative z-10">
                 <h3 class="text-xl font-bold text-white font-outfit">SOP Manual</h3>
               </div>
               <div class="p-8 relative z-10 space-y-6 text-slate-300 text-sm leading-relaxed">
                 <p class="font-medium">
                   A <strong class="text-white font-bold px-1 rounded bg-amber-500/20 text-amber-300">RATTRAPAGE</strong> routine bypasses conventional matrix parameters to inject a supplementary educational instance into the active timeline.
                 </p>
                 <div class="space-y-4">
                   <div class="flex items-start gap-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                     <div class="mt-0.5"><span class="material-icons text-indigo-400">calendar_month</span></div>
                     <div><strong class="text-white block font-bold mb-1">Temporal Independence</strong> Can be executed on any temporal coordinate, including localized weekends.</div>
                   </div>
                   <div class="flex items-start gap-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                     <div class="mt-0.5"><span class="material-icons text-rose-400">api</span></div>
                     <div><strong class="text-white block font-bold mb-1">Matrix Override</strong> Evades generative constraints. It exists alongside standard generative loops without conflict.</div>
                   </div>
                   <div class="flex items-start gap-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50">
                     <div class="mt-0.5"><span class="material-icons text-emerald-400">visibility</span></div>
                     <div><strong class="text-white block font-bold mb-1">Global Visibility</strong> Instantly propagates to interconnected nodes (Instructor Dashboard, Student Arrays, Admin Core) with priority labeling.</div>
                   </div>
                 </div>
                 <hr class="border-slate-800 my-6">
                 <p class="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest text-center">
                   VERIFY CONSTANTS BEFORE AUTHORIZATION
                 </p>
               </div>
            </div>

            <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] overflow-hidden" *ngIf="recentSessions.length > 0">
              <div class="px-8 py-6 border-b border-white/40 dark:border-slate-700/40 bg-gradient-to-r from-emerald-50 to-transparent dark:from-emerald-900/10">
                 <h3 class="text-lg font-bold text-slate-900 dark:text-white font-outfit flex items-center gap-2">
                   <span class="material-icons text-emerald-500">history</span> Subroutine History
                 </h3>
              </div>
              <ul class="divide-y divide-slate-100 dark:divide-slate-800 p-2">
                 <li *ngFor="let s of recentSessions" class="p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors rounded-2xl m-2 border border-transparent hover:border-slate-100 dark:hover:border-slate-700 relative overflow-hidden group">
                   <div class="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                   <div class="flex justify-between items-start mb-2">
                     <span class="font-bold text-slate-900 dark:text-white">{{ s.className }}</span>
                     <span class="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black tracking-widest uppercase bg-amber-100 text-amber-800 border border-amber-200 shadow-sm shadow-amber-500/10">RATTRAPAGE</span>
                   </div>
                   <div class="text-xs font-bold text-slate-500 dark:text-slate-400 flex flex-col gap-1.5 mt-2">
                     <div class="flex items-center gap-2"><span class="material-icons text-[14px] text-indigo-400">auto_stories</span> {{ s.courseName || ('Course Payload ' + s.courseId) }}</div>
                     <div class="flex items-center gap-2"><span class="material-icons text-[14px] text-rose-400">event</span> {{ s.date }} • <span class="font-mono">{{ s.startTime }} — {{ s.endTime }}</span></div>
                   </div>
                 </li>
              </ul>
            </div>

          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .custom-select-arrow {
      background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23343a40' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e");
      background-repeat: no-repeat;
      background-position: right 1rem center;
      background-size: 16px 12px;
      padding-right: 2.5rem;
    }
    @media (prefers-color-scheme: dark) {
      .custom-select-arrow {
        background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%23cbd5e1' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e");
      }
    }
  `]
})
export class RattrapageFormComponent implements OnInit {
  establishmentId!: number;
  classes: SchoolClass[] = [];
  rooms: Room[] = [];
  courses: Course[] = [];
  saving = false;
  submitted = false;
  successMsg = '';
  errorMsg = '';
  recentSessions: any[] = [];

  form: any = {
    classId: null, courseId: null, teacherId: null,
    roomId: null, date: '', startTime: '', endTime: '',
    sessionType: 'LECTURE', semester: 'S1',
    academicYear: '2025-2026'
  };

  constructor(
    private timetableService: TimetableService,
    private classService: SchoolClassService,
    private roomService: RoomService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    this.classService.getActiveByEstablishment(this.establishmentId)
      .subscribe(data => this.classes = data);
    this.roomService.getByEstablishment(this.establishmentId)
      .subscribe(data => this.rooms = data);
    this.timetableService.getCourses().subscribe({
      next: list => this.courses = list || [],
      error: () => {}
    });
  }

  onClassChange() {
    this.form.teacherId = null;
  }

  save() {
    this.submitted = true;
    if (!this.form.classId || !this.form.courseId ||
        !this.form.teacherId || !this.form.roomId ||
        !this.form.date || !this.form.startTime || !this.form.endTime) {
      this.errorMsg = 'Please fill all required fields.';
      return;
    }

    if (this.form.startTime >= this.form.endTime) {
      this.errorMsg = 'End time must be after start time.';
      return;
    }

    this.saving = true;
    this.errorMsg = '';

    const selectedClass = this.classes.find(c => c.id === this.form.classId);
    const selectedRoom = this.rooms.find(r => r.id === this.form.roomId);

    const toLocalTime = (t: string) => {
      const s = (t || '').trim();
      if (!s) return s;
      if (s.length === 5) return `${s}:00`;
      if (s.length === 8) return s;
      return s;
    };

    const payload = {
      ...this.form,
      startTime: toLocalTime(this.form.startTime),
      endTime: toLocalTime(this.form.endTime)
    };

    this.timetableService.addRattrapage(payload).subscribe({
      next: () => {
        this.saving = false;
        this.submitted = false;
        this.successMsg = `Session for ${selectedClass?.name} on ${this.form.date} from ${this.form.startTime} to ${this.form.endTime} in ${selectedRoom?.name}.`;

        const selectedCourse = this.courses.find(c => c.id === this.form.courseId);

        this.recentSessions.unshift({
          className: selectedClass?.name,
          courseId: this.form.courseId,
          courseName: selectedCourse?.name,
          date: this.form.date,
          startTime: this.form.startTime,
          endTime: this.form.endTime
        });

        this.form = {
          classId: null, courseId: null, teacherId: null,
          roomId: null, date: '', startTime: '', endTime: '',
          sessionType: 'LECTURE', semester: 'S1',
          academicYear: '2025-2026'
        };
      },
      error: err => {
        this.saving = false;
        this.errorMsg = err.error?.message || 'Failed to add session.';
      }
    });
  }
}