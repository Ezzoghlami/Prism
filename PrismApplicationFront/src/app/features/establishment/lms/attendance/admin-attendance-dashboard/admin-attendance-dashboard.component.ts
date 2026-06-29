import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AttendanceService } from '../../../../../services/attendance.service';
import { UserService, AppUser } from '../../../../../services/user.service';
import {
  TimetableService,
  TeacherAttendanceSubmission,
  ClassInfo,
  AttendanceRecordDto,
  AttendanceStatus
} from '../../../../../services/timetable.service';

interface SlotAttendanceGroup {
  slotId: number;
  label: string;
  present: AttendanceRecordDto[];
  absent: AttendanceRecordDto[];
}

@Component({
  selector: 'app-admin-attendance-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-teal-300/30 dark:bg-teal-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-sky-300/30 dark:bg-sky-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-sky-500 flex items-center justify-center text-white shadow-lg shadow-teal-500/30 rotate-3">
              <span class="material-icons text-3xl -rotate-3">fact_check</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-teal-900 to-sky-900 dark:from-teal-100 dark:to-sky-200 font-outfit">
                Attendance Intelligence Center
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                AGGREGATE DIAGNOSTICS & PRESENCE TRACKING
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
              <span class="relative z-10">Back to Hub</span>
            </a>
          </div>
        </div>

        <!-- Global Dashboard KPI Overview -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6" *ngIf="!loading && submissions.length > 0">
           
           <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 p-6 flex items-center gap-6 relative overflow-hidden shadow-sm group">
             <div class="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
             <div class="w-16 h-16 rounded-[1.2rem] bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-800/50 shadow-inner relative z-10">
               <span class="material-icons text-[32px]">groups</span>
             </div>
             <div class="relative z-10">
               <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Global Population</span>
               <h3 class="text-4xl font-black font-mono text-slate-800 dark:text-white">{{ getTotalStudents() }}</h3>
             </div>
           </div>

           <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 p-6 flex items-center gap-6 relative overflow-hidden shadow-sm group">
             <div class="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
             <div class="w-16 h-16 rounded-[1.2rem] bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-800/50 shadow-inner relative z-10">
               <span class="material-icons text-[32px]">check_circle</span>
             </div>
             <div class="relative z-10">
               <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Active Nodes (Present)</span>
               <h3 class="text-4xl font-black font-mono text-emerald-600 dark:text-emerald-400">{{ getTotalPresent() }}</h3>
             </div>
           </div>

           <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 p-6 flex items-center gap-6 relative overflow-hidden shadow-sm group">
             <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 dark:bg-rose-500/20 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
             <div class="w-16 h-16 rounded-[1.2rem] bg-rose-50 dark:bg-rose-900/30 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-100 dark:border-rose-800/50 shadow-inner relative z-10">
               <span class="material-icons text-[32px]">cancel</span>
             </div>
             <div class="relative z-10">
               <span class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Missing Nodes (Absent)</span>
               <h3 class="text-4xl font-black font-mono text-rose-600 dark:text-rose-400">{{ getTotalAbsent() }}</h3>
             </div>
           </div>

        </div>

        <!-- Filter Array -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm p-6 relative z-30">
          <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
            
            <div class="md:col-span-4 group">
              <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><span class="material-icons text-[14px]">event</span> Temporal Parameter</label>
              <input class="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all appearance-none" type="date" [(ngModel)]="selectedDate" (change)="onFiltersChange()"/>
            </div>

            <div class="md:col-span-5 group">
              <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><span class="material-icons text-[14px]">my_location</span> Drilldown Vector (Class Detail)</label>
              <select class="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all appearance-none" [(ngModel)]="selectedClassId" (change)="onFiltersChange()">
                <option [ngValue]="null">Select Spatial Filter (Class)...</option>
                <option *ngFor="let c of classes" [ngValue]="c.id">{{ c.name }} [{{ c.level }}]</option>
              </select>
            </div>

            <div class="md:col-span-3">
              <button class="w-full relative group inline-flex items-center justify-center py-3.5 px-6 text-sm font-black text-white uppercase tracking-widest transition-all duration-300 hover:-translate-y-1 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none rounded-xl" (click)="loadAll()">
                 <div class="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-500 to-sky-500 shadow-xl shadow-teal-500/30 transition-all duration-300 group-hover:shadow-teal-500/50 z-0"></div>
                 <div class="absolute inset-0 rounded-xl bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
                 <span class="relative z-10 flex items-center">
                   <span class="material-icons text-[20px] mr-2">search</span> QUERY DATA
                 </span>
              </button>
            </div>

          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Left Column: Master Table -->
          <div class="lg:col-span-7">
             <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] h-full flex flex-col overflow-hidden">
                
                <div class="px-8 py-6 border-b border-white/40 dark:border-slate-700/40 bg-gradient-to-r from-transparent via-white/20 to-transparent">
                  <h3 class="text-xl font-bold font-outfit text-slate-900 dark:text-white flex items-center gap-2">
                    <span class="material-icons text-teal-500">list_alt</span> Aggregated Engine Logs
                  </h3>
                  <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">Submission Feed across all spatial zones</p>
                </div>

                <div class="flex-1 p-0 relative">
                  
                  <div *ngIf="loading" class="absolute inset-0 z-50 bg-white/50 dark:bg-slate-900/50 backdrop-blur flex flex-col items-center justify-center">
                    <div class="relative w-16 h-16">
                      <div class="absolute inset-0 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin"></div>
                      <div class="absolute inset-2 border-4 border-sky-200 border-t-sky-600 rounded-full animate-spin-reverse"></div>
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-teal-600/70 dark:text-teal-400/70 mt-4 animate-pulse">Running Diagnostic Query...</span>
                  </div>

                  <div *ngIf="!loading && submissions.length === 0" class="flex flex-col items-center justify-center py-20 text-center h-full px-8">
                    <div class="w-24 h-24 mb-6 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400 border border-white dark:border-slate-700 shadow-inner rotate-3">
                       <span class="material-icons text-[40px] -rotate-3">gavel</span>
                    </div>
                    <h5 class="text-xl font-black font-outfit text-slate-800 dark:text-white mb-2">No Active Submissions</h5>
                    <p class="text-slate-500 font-medium leading-relaxed max-w-sm text-sm">No instructors have executed an attendance query for the parameter date.</p>
                  </div>

                  <div class="table-responsive" *ngIf="!loading && submissions.length > 0">
                    <table class="w-full text-left border-collapse">
                      <thead>
                        <tr class="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700/50">
                          <th class="py-4 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Node</th>
                          <th class="py-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Sector</th>
                          <th class="py-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400">T-Zero</th>
                          <th class="py-4 px-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr *ngFor="let s of submissions" class="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                           <td class="py-4 px-6">
                             <div class="flex items-center gap-2">
                               <div class="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold text-xs uppercase">{{ s.teacherName.charAt(0) }}</div>
                               <span class="font-bold text-sm text-slate-900 dark:text-white">{{ s.teacherName }}</span>
                             </div>
                           </td>
                           <td class="py-4 px-4">
                             <span class="inline-flex items-center px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold font-mono text-slate-600 dark:text-slate-300">
                               {{ s.className }}
                             </span>
                           </td>
                           <td class="py-4 px-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                             {{ s.submittedAt | date:'HH:mm' }}
                           </td>
                           <td class="py-4 px-4">
                              <div class="flex flex-col items-center gap-1.5">
                                 <span class="inline-flex items-center px-2 py-1 rounded text-[10px] font-black"
                                       [ngClass]="{
                                         'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400': getAttendanceRate(s) >= 80,
                                         'bg-amber-50 text-amber-700 border border-amber-200 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400': getAttendanceRate(s) >= 50 && getAttendanceRate(s) < 80,
                                         'bg-rose-50 text-rose-700 border border-rose-200 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-400': getAttendanceRate(s) < 50
                                       }">
                                   {{ getAttendanceRate(s) }}% Yield
                                 </span>
                                 <div class="flex text-[10px] font-bold uppercase gap-2 text-slate-400">
                                   <span class="text-emerald-500" title="Present Nodes">{{ s.presentCount }}</span> / <span class="text-rose-500" title="Absent Nodes">{{ s.absentCount }}</span>
                                 </div>
                              </div>
                           </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                </div>
             </div>
          </div>

          <!-- Right Column: Drilldown Area -->
          <div class="lg:col-span-5">
             <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm h-full flex flex-col p-6 space-y-4">
                
                <h3 class="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest flex items-center justify-between mb-2">
                  <span>Sector Drilldown</span>
                  <span class="material-icons text-teal-400 text-[18px]">gps_fixed</span>
                </h3>

                <div *ngIf="classDetailLoading" class="flex flex-col items-center justify-center py-16">
                  <div class="spinner-border text-teal-500 spinner-border-sm mb-3"></div>
                  <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Targeting Sector...</span>
                </div>

                <div *ngIf="!classDetailLoading && !selectedClassId" class="flex-1 flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl">
                  <span class="material-icons text-[48px] text-slate-300 dark:text-slate-600 mb-4">search</span>
                  <p class="text-sm font-bold text-slate-400 max-w-[200px]">Awaiting sector selection to load telemetry.</p>
                </div>

                <div *ngIf="!classDetailLoading && selectedClassId && classAttendanceGroups.length === 0 && selectedDate" class="flex-1 flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl bg-slate-50/50 dark:bg-slate-900/50">
                  <span class="material-icons text-[48px] text-slate-300 dark:text-slate-600 mb-4">hourglass_empty</span>
                  <p class="text-sm font-bold text-slate-400 max-w-[250px]">No telemetry signals detected. Sector may not have executed tracking protocols yet.</p>
                </div>

                <div class="space-y-4 overflow-y-auto pr-2 custom-scrollbar" *ngIf="!classDetailLoading && classAttendanceGroups.length > 0">
                   <div *ngFor="let g of classAttendanceGroups" class="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 shadow-sm">
                      
                      <div class="mb-4">
                         <h4 class="text-sm font-bold text-slate-900 dark:text-white leading-tight font-outfit mb-2">{{ g.label }}</h4>
                         <div class="flex gap-2">
                           <span class="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800">
                             <span class="material-icons text-[12px]">check_circle</span> {{ g.present.length }} Present
                           </span>
                           <span class="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800">
                             <span class="material-icons text-[12px]">cancel</span> {{ g.absent.length }} Absent
                           </span>
                         </div>
                      </div>

                      <div class="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                         <div>
                           <h5 class="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-2 border-b border-emerald-100 dark:border-emerald-900/30 pb-1">Verified Nodes</h5>
                           <ul class="space-y-1.5" *ngIf="g.present.length; else noPres">
                             <li *ngFor="let r of g.present" class="text-xs font-medium text-slate-700 dark:text-slate-300 truncate pl-2 border-l-2 border-emerald-400">{{ r.studentName }}</li>
                           </ul>
                           <ng-template #noPres><p class="text-[10px] font-bold text-slate-400 italic">Nil detected.</p></ng-template>
                         </div>
                         <div>
                           <h5 class="text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-2 border-b border-rose-100 dark:border-rose-900/30 pb-1">Missing Nodes</h5>
                           <ul class="space-y-1.5" *ngIf="g.absent.length; else noAbs">
                             <li *ngFor="let r of g.absent" class="text-xs font-medium text-slate-700 dark:text-slate-300 truncate pl-2 border-l-2 border-rose-400">{{ r.studentName }}</li>
                           </ul>
                           <ng-template #noAbs><p class="text-[10px] font-bold text-slate-400 italic">Nil detected.</p></ng-template>
                         </div>
                      </div>

                   </div>
                </div>

             </div>
          </div>

        </div>

      </div>
    </div>
  `
})
export class AdminAttendanceDashboardComponent implements OnInit {
  establishmentId!: number;
  selectedDate: string = '';
  selectedClassId: number | null = null;
  classes: ClassInfo[] = [];
  establishmentTeachers: AppUser[] = [];
  classAttendanceRecords: AttendanceRecordDto[] = [];
  classAttendanceGroups: SlotAttendanceGroup[] = [];
  classDetailLoading = false;

  submissions: TeacherAttendanceSubmission[] = [];
  loading = false;

  constructor(
    private attendanceService: AttendanceService,
    private timetableService: TimetableService,
    private userService: UserService
  ) {}

  ngOnInit() {
    this.selectedDate = new Date().toISOString().split('T')[0];
    const urlParts = window.location.href.split('/');
    const estIndex = urlParts.findIndex(p => p === 'establishments');
    if (estIndex !== -1 && urlParts[estIndex + 1]) {
      this.establishmentId = Number(urlParts[estIndex + 1]);
    }
    this.timetableService.getClassesByEstablishment(this.establishmentId).subscribe({
      next: c => (this.classes = c || []),
      error: () => {}
    });
    this.userService.getTeachersByEstablishment(this.establishmentId).subscribe({
      next: (list: AppUser[]) => (this.establishmentTeachers = list || []),
      error: () => {}
    });
    this.loadAll();
  }

  onFiltersChange() {
    this.loadClassDetail();
  }

  loadAll() {
    this.loadSubmissions();
    this.loadClassDetail();
  }

  loadSubmissions() {
    if (!this.selectedDate) return;
    this.loading = true;
    this.attendanceService.getSubmissions(this.selectedDate).subscribe({
      next: data => {
        // Filter submissions to only show those from establishment teachers
        this.submissions = (data || []).filter(s =>
          this.establishmentTeachers.some(t => t.id === s.teacherId)
        );
        this.loading = false;
      },
      error: () => (this.loading = false)
    });
  }

  loadClassDetail() {
    if (!this.selectedDate || !this.selectedClassId) {
      this.classAttendanceRecords = [];
      this.classAttendanceGroups = [];
      return;
    }
    this.classDetailLoading = true;
    this.attendanceService.getClassAttendance(this.selectedClassId, this.selectedDate).subscribe({
      next: rows => {
        this.classAttendanceRecords = rows || [];
        this.classAttendanceGroups = this.groupBySlot(this.classAttendanceRecords);
        this.classDetailLoading = false;
      },
      error: () => {
        this.classAttendanceRecords = [];
        this.classAttendanceGroups = [];
        this.classDetailLoading = false;
      }
    });
  }

  private groupBySlot(rows: AttendanceRecordDto[]): SlotAttendanceGroup[] {
    const map = new Map<number, AttendanceRecordDto[]>();
    for (const r of rows) {
      const sid = r.slotId;
      if (!map.has(sid)) map.set(sid, []);
      map.get(sid)!.push(r);
    }
    return Array.from(map.entries()).map(([slotId, list]) => {
      const head = list[0];
      const label = [
        head.courseLabel || 'Course ' + head.courseId,
        head.attendanceDate,
        head.startTime && head.endTime ? `${head.startTime}–${head.endTime}` : '',
        head.sessionType || ''
      ].filter(Boolean).join(' · ');
      const present = list.filter(
        r => r.status === AttendanceStatus.PRESENT || (r.status as string) === 'PRESENT'
      );
      const absent = list.filter(
        r => r.status === AttendanceStatus.ABSENT || (r.status as string) === 'ABSENT'
      );
      return { slotId, label, present, absent };
    });
  }

  getAttendanceRate(s: TeacherAttendanceSubmission): number {
    if (s.studentCount === 0) return 0;
    return Math.round((s.presentCount / s.studentCount) * 100);
  }

  getTotalStudents(): number {
    return this.submissions.reduce((sum, s) => sum + s.studentCount, 0);
  }

  getTotalPresent(): number {
    return this.submissions.reduce((sum, s) => sum + s.presentCount, 0);
  }

  getTotalAbsent(): number {
    return this.submissions.reduce((sum, s) => sum + s.absentCount, 0);
  }
}
