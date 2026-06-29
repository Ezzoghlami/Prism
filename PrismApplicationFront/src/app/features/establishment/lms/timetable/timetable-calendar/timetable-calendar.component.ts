import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Course, TimetableService, TimetableSlot } from '../../../../../services/timetable.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { CalendarEventsService } from '../../../../../services/calendar-events.service';
import { CalendarService } from '../../../../../services/calendar.service';
import { RoomService, Room } from '../../../../../services/room.service';
import { TeacherEstablishmentSearchComponent } from '../../shared/teacher-establishment-search/teacher-establishment-search.component';

@Component({
  selector: 'app-timetable-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, FullCalendarModule, TeacherEstablishmentSearchComponent],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-blue-300/30 dark:bg-blue-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
      <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 rotate-3">
              <span class="material-icons text-3xl -rotate-3">event</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-900 to-indigo-900 dark:from-blue-100 dark:to-indigo-200 font-outfit">
                Quantum Schedule Grid
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                TIMETABLE VISUALIZATION CENTER
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'dashboard']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Back to Hub</span>
            </a>
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'timetable', 'rattrapage']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-900 bg-gradient-to-r from-amber-400 to-orange-400 rounded-xl shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 overflow-hidden">
              <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <span class="material-icons text-[18px] mr-2 relative z-10">history_toggle_off</span>
              <span class="relative z-10 text-white">Rattrapage</span>
            </a>
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'timetable', 'generate']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
               <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
               <span class="material-icons text-[18px] mr-2 relative z-10">memory</span>
               <span class="relative z-10 text-white">Engage Generator</span>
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
        <div *ngIf="calendarMsg" class="p-4 rounded-2xl bg-blue-500/10 backdrop-blur-md border border-blue-500/20 shadow-lg shadow-blue-500/5 text-blue-700 dark:text-blue-400 flex items-center justify-between animate-in fade-in slide-in-from-top-5">
          <div class="flex items-center gap-3">
            <div class="p-2 bg-blue-500/20 rounded-xl"><span class="material-icons text-xl">cloud_done</span></div>
            <span class="font-bold text-sm tracking-wide">{{ calendarMsg }}</span>
          </div>
          <button (click)="calendarMsg=''" class="text-blue-500 hover:text-blue-800 p-2"><span class="material-icons text-lg">close</span></button>
        </div>
        <div *ngIf="calendarError" class="p-4 rounded-2xl bg-amber-500/10 backdrop-blur-md border border-amber-500/20 shadow-lg shadow-amber-500/5 text-amber-700 dark:text-amber-400 flex items-center justify-between animate-in fade-in slide-in-from-top-5">
           <div class="flex items-center gap-3">
            <div class="p-2 bg-amber-500/20 rounded-xl"><span class="material-icons text-xl">cloud_off</span></div>
            <span class="font-bold text-sm tracking-wide">{{ calendarError }}</span>
          </div>
          <button (click)="calendarError=''" class="text-amber-500 hover:text-amber-800 p-2"><span class="material-icons text-lg">close</span></button>
        </div>

        <!-- Filter & Control Panel -->
        <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm overflow-visible relative z-20">
           <div class="p-6">
              <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
                
                <div class="md:col-span-4 group relative z-50">
                  <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <span class="material-icons text-[14px]">groups</span> Filter by Protocol (Class)
                  </label>
                  <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition-all font-medium text-slate-900 dark:text-white appearance-none"
                          [(ngModel)]="selectedClassId"
                          (change)="loadByClass()">
                    <option [ngValue]="null">Universal Matrix Array</option>
                    <option *ngFor="let c of classes" [ngValue]="c.id">
                      {{ c.name }} — {{ c.level }}
                    </option>
                  </select>
                </div>

                <div class="md:col-span-4 group relative z-40">
                  <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <span class="material-icons text-[14px]">person</span> Target Instructor Node
                  </label>
                  <app-teacher-establishment-search
                    inputId="calendar-teacher"
                    [establishmentId]="establishmentId"
                    [hint]="calendarTeacherHint"
                    placeholder="Search node..."
                    [selectedTeacherId]="selectedTeacherId"
                    (selectedTeacherIdChange)="onCalendarTeacherChange($event)"
                    (cleared)="onCalendarTeacherCleared()"
                  />
                </div>

                <div class="md:col-span-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col gap-3 relative z-30">
                  <div>
                    <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                      <span class="material-icons text-[14px]">event_repeat</span> Export Interval Selection (Optional)
                    </label>
                    <input class="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 transition-all font-mono font-medium text-slate-900 dark:text-white text-xs" type="date"
                           [(ngModel)]="exportWeekStart" />
                  </div>
                  <div class="flex gap-2">
                    <button class="flex-1 relative group inline-flex items-center justify-center py-2 px-3 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 transition-all duration-300 hover:bg-emerald-500 hover:text-white hover:border-transparent focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none rounded-lg overflow-hidden" 
                            (click)="exportToCalendar()"
                            [disabled]="exportingCalendar || !selectedClassId">
                      <span class="relative z-10 flex items-center">
                        <svg *ngIf="exportingCalendar" class="animate-spin -ml-1 mr-2 h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        <span class="material-icons text-[14px] mr-1" *ngIf="!exportingCalendar">cloud_sync</span>
                        {{ exportingCalendar ? 'Exporting...' : 'Sync to Google' }}
                      </span>
                    </button>
                    <button class="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                            (click)="clearView()"
                            *ngIf="slots.length > 0">Clear
                    </button>
                  </div>
                </div>

              </div>
           </div>
        </div>

        <!-- System Status & Legend -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-2">
           <div class="flex flex-wrap items-center gap-3">
             <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
               <span class="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span> LECTURE
             </div>
             <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
               <span class="w-2 h-2 rounded-full bg-emerald-500"></span> TD
             </div>
             <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
               <span class="w-2 h-2 rounded-full bg-amber-500"></span> TP
             </div>
             <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
               <span class="w-2 h-2 rounded-full bg-rose-500"></span> EXAM
             </div>
           </div>
           
           <div class="flex items-center gap-2">
             <span class="relative flex h-3 w-3">
               <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
               <span class="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
             </span>
             <span class="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5">
               Tracking {{ slots.length }} nodes
             </span>
           </div>
        </div>

        <!-- The actual calendar map wrapper -->
        <div class="rounded-[2rem] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 shadow-2xl relative overflow-hidden z-10">
           
           <div class="absolute inset-0 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-md z-40 flex flex-col items-center justify-center transition-all duration-500" 
                [ngClass]="slots.length === 0 && !selectedClassId && !selectedTeacherId ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'">
             <div class="w-24 h-24 mb-6 rounded-[2rem] bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-950 flex items-center justify-center text-slate-400 border border-white dark:border-slate-800 shadow-inner rotate-3">
               <span class="material-icons text-[40px] -rotate-3 text-indigo-300">hub</span>
             </div>
             <h4 class="text-2xl font-black font-outfit text-slate-800 dark:text-white mb-2">Matrix Standby</h4>
             <p class="text-slate-500 font-medium max-w-sm text-center">Awaiting protocol parameters.<br>Select a class or instructor to initialize visual grid.</p>
           </div>
           
           <div class="p-4 sm:p-6" style="min-height: 600px;">
             <!-- Inject FullCalendar -->
             <full-calendar [options]="calendarOptions" class="w-full h-full font-inter"></full-calendar>
           </div>
        </div>

        <!-- Node Modal -->
        <div *ngIf="selectedEvent" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-0 max-w-lg w-full shadow-2xl border relative overflow-hidden" [style.borderColor]="selectedEvent.backgroundColor">
            
            <div class="h-2 w-full" [style.background]="selectedEvent.backgroundColor"></div>
            
            <div class="px-8 pt-6 pb-4 border-b border-slate-100 dark:border-slate-700/50 flex items-start justify-between relative">
               <div class="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                 <span class="material-icons text-[100px]" [style.color]="selectedEvent.backgroundColor">schedule</span>
               </div>
               
               <div class="pr-8 relative z-10">
                 <div class="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest mb-2 border shadow-sm"
                      [style.backgroundColor]="selectedEvent.backgroundColor"
                      [style.borderColor]="selectedEvent.backgroundColor"
                      [style.color]="selectedEvent.textColor">
                   {{ selectedEvent.extendedProps?.sessionType }} NODE
                 </div>
                 <h4 class="text-xl font-black font-outfit text-slate-900 dark:text-white leading-tight">
                   {{ selectedEvent.title }}
                 </h4>
               </div>
               <button class="w-8 h-8 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors focus:outline-none shrink-0 relative z-10" (click)="selectedEvent=null; editMode=false">
                 <span class="material-icons text-[18px]">close</span>
               </button>
            </div>

            <!-- View Mode -->
            <div class="p-8" *ngIf="!editMode">
               <div class="grid grid-cols-2 gap-y-6 gap-x-4">
                 
                 <div class="flex items-start gap-3">
                   <div class="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800 text-slate-400">
                     <span class="material-icons text-[16px]">calendar_today</span>
                   </div>
                   <div>
                     <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Time Vector</span>
                     <span class="text-xs font-bold text-slate-900 dark:text-white">{{ selectedEvent.start | date:'E, MMM d' }}<br>{{ selectedEvent.start | date:'HH:mm' }} - {{ selectedEvent.end | date:'HH:mm' }}</span>
                   </div>
                 </div>

                 <div class="flex items-start gap-3">
                   <div class="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800 text-indigo-400">
                     <span class="material-icons text-[16px]">auto_stories</span>
                   </div>
                   <div>
                     <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Payload</span>
                     <span class="text-xs font-bold text-slate-900 dark:text-white" title="{{ selectedEvent.extendedProps?.courseName }}">{{ (selectedEvent.extendedProps?.courseName || ('Course ' + selectedEvent.extendedProps?.courseId)) | slice:0:30 }}...</span>
                   </div>
                 </div>

                 <div class="flex items-start gap-3">
                   <div class="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800 text-emerald-400">
                     <span class="material-icons text-[16px]">location_on</span>
                   </div>
                   <div>
                     <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Coordinates</span>
                     <span class="text-xs font-bold text-slate-900 dark:text-white">{{ selectedEvent.extendedProps?.room || 'Undefined Space' }}</span>
                   </div>
                 </div>

                 <div class="flex items-start gap-3">
                   <div class="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800 text-amber-400">
                     <span class="material-icons text-[16px]">person</span>
                   </div>
                   <div>
                     <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Instructor Node</span>
                     <span class="text-xs font-bold text-slate-900 dark:text-white">{{ selectedEvent.extendedProps?.teacherName || 'Teacher ' + selectedEvent.extendedProps?.teacherId }}</span>
                   </div>
                 </div>
                 
                 <div class="col-span-2 flex items-start gap-3 pt-2 mt-2 border-t border-slate-100 dark:border-slate-700/50" *ngIf="selectedEvent.extendedProps?.className">
                   <div class="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-900 flex items-center justify-center shrink-0 border border-slate-100 dark:border-slate-800 text-blue-400">
                     <span class="material-icons text-[16px]">groups</span>
                   </div>
                   <div>
                     <span class="block text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Target Protocol (Class)</span>
                     <span class="inline-flex items-center px-2 py-1 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300">{{ selectedEvent.extendedProps?.className }}</span>
                   </div>
                 </div>

               </div>
            </div>

            <!-- Edit Mode -->
            <div class="p-8" *ngIf="editMode">
               <div *ngIf="editError" class="p-3 mb-6 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-start gap-2">
                 <span class="material-icons text-[16px]">warning</span> {{ editError }}
               </div>

               <div class="space-y-4">
                 
                 <div class="grid grid-cols-2 gap-4">
                   <div class="group">
                     <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                       <span class="material-icons text-[14px]">flight_takeoff</span> Start T-Minus
                     </label>
                     <input class="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-mono font-medium text-slate-900 dark:text-white" type="time" [(ngModel)]="editForm.startTime"/>
                   </div>
                   <div class="group">
                     <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                       <span class="material-icons text-[14px]">flight_land</span> End T-Zero
                     </label>
                     <input class="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-mono font-medium text-slate-900 dark:text-white" type="time" [(ngModel)]="editForm.endTime"/>
                   </div>
                 </div>

                 <div class="group">
                   <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">Cycle Day Protocol</label>
                   <select class="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900 dark:text-white appearance-none" [(ngModel)]="editForm.dayOfWeek">
                     <option value="MONDAY">Monday Orbit</option>
                     <option value="TUESDAY">Tuesday Orbit</option>
                     <option value="WEDNESDAY">Wednesday Orbit</option>
                     <option value="THURSDAY">Thursday Orbit</option>
                     <option value="FRIDAY">Friday Orbit</option>
                   </select>
                 </div>

                 <div class="grid grid-cols-2 gap-4">
                   <div class="group">
                     <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">Node Type</label>
                     <select class="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900 dark:text-white appearance-none" [(ngModel)]="editForm.sessionType">
                       <option value="LECTURE">Lecture Vector</option>
                       <option value="TD">TD Directive</option>
                       <option value="TP">TP Framework</option>
                       <option value="EXAM">Exam Protocol</option>
                       <option value="OTHER">Auxiliary</option>
                     </select>
                   </div>
                   <div class="group">
                     <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">Instructor UID</label>
                     <input class="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-mono font-medium text-slate-900 dark:text-white" type="number" [(ngModel)]="editForm.teacherId"/>
                   </div>
                 </div>

                 <div class="group">
                   <label class="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5">Spatial Coordinates</label>
                   <select class="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-900 dark:text-white appearance-none" [(ngModel)]="editForm.roomId">
                     <option *ngFor="let r of rooms" [ngValue]="r.id">
                       {{ r.name }} [Capacity: {{ r.capacity }}]
                     </option>
                   </select>
                 </div>

               </div>
            </div>

            <!-- Footer Actions -->
            <div class="px-8 py-5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
               
               <button class="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 text-rose-500 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:border-rose-200 dark:hover:border-rose-800 transition-colors focus:outline-none disabled:opacity-50" (click)="deleteSlot()" [disabled]="editSaving">
                 <span class="material-icons text-[16px]">delete</span> Demolish
               </button>

               <div class="flex items-center gap-2">
                 <button class="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors focus:outline-none" (click)="selectedEvent=null; editMode=false">
                   Abort
                 </button>
                 
                 <button *ngIf="!editMode" class="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5 focus:outline-none" (click)="openEditMode()">
                   <span class="material-icons text-[16px]">edit</span> Edit Protocol
                 </button>

                 <button *ngIf="editMode" class="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 text-white font-bold text-xs rounded-xl hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/30 hover:-translate-y-0.5 focus:outline-none disabled:opacity-50 disabled:transform-none" (click)="saveEdit()" [disabled]="editSaving">
                   <svg *ngIf="editSaving" class="animate-spin -ml-1 mr-1 h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                   <span class="material-icons text-[16px]" *ngIf="!editSaving">save</span> {{ editSaving ? 'Compiling...' : 'Commit Data' }}
                 </button>
               </div>
            </div>

          </div>
        </div>

        <!-- Demolish Node Confirmation -->
        <div *ngIf="confirmDeleteSlot" class="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-8 max-w-sm w-full shadow-2xl border border-rose-100 dark:border-rose-900/50 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2"></div>
            
            <div class="flex items-center gap-4 mb-6 relative z-10">
              <div class="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <span class="material-icons">warning</span>
              </div>
              <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white leading-tight">Destroy Matrix Node</h4>
            </div>
            
            <div class="mb-8 relative z-10 space-y-3">
              <p class="text-slate-600 dark:text-slate-300 font-medium text-sm">
                Severe protocol execution tracking this node:<br>
              </p>
              <div class="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800 rounded-xl">
                 <strong class="text-rose-700 dark:text-rose-400 block mb-1 text-sm">{{ selectedEvent?.title }}</strong>
                 <span class="text-xs font-mono font-bold text-rose-600/70 dark:text-rose-400/70 block">
                   {{ selectedEvent?.start | date:'E, MMM d' }}<br>
                   {{ selectedEvent?.start | date:'HH:mm' }} — {{ selectedEvent?.end | date:'HH:mm' }}
                 </span>
              </div>
            </div>
            
            <div class="flex gap-3 relative z-10">
              <button class="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors focus:outline-none" (click)="confirmDeleteSlot=false">
                Abort
              </button>
              <button class="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/30 transition-all hover:-translate-y-0.5 focus:outline-none" (click)="confirmDeleteAction()">
                Execute
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class TimetableCalendarComponent implements OnInit {
  establishmentId!: number;
  classes: SchoolClass[] = [];
  courses: Course[] = [];
  slots: TimetableSlot[] = [];
  selectedClassId: number | null = null;
  selectedTeacherId: number | null = null;
  calendarTeacherHint = '';
  selectedEvent: any = null;
  successMsg = '';
  errorMsg = '';
  exportWeekStart = '';
  calendarMsg = '';
  calendarError = '';
  exportingCalendar = false;
  editMode = false;
  editError = '';
  editSaving = false;
  editForm: any = {};
  confirmDeleteSlot = false;
  rooms: Room[] = [];

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'timeGridWeek',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    slotMinTime: '07:00:00',
    slotMaxTime: '20:00:00',
    allDaySlot: false,
    weekends: false,
    height: 650,
    events: [],
    eventClick: this.onEventClick.bind(this),
    eventDidMount: (info) => {
      const teacherName = info.event.extendedProps['teacherName'] || 'Teacher ' + info.event.extendedProps['teacherId'];
      info.el.title = `${info.event.title}\nRoom: ${info.event.extendedProps['room']}\nTeacher: ${teacherName}`;
    }
  };

  constructor(
    private timetableService: TimetableService,
    private classService: SchoolClassService,
    private roomService: RoomService,
    private eventsService: CalendarEventsService,
    private calendarService: CalendarService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    this.classService.getActiveByEstablishment(this.establishmentId).subscribe({
      next: data => this.classes = data,
      error: () => (this.errorMsg = 'Failed to load classes.')
    });
    this.roomService.getByEstablishment(this.establishmentId).subscribe({
      next: data => (this.rooms = data)
    });
    this.timetableService.getCourses().subscribe({
      next: list => this.courses = list || [],
      error: () => {}
    });
  }

  onCalendarTeacherChange(id: number | null) {
    this.selectedTeacherId = id;
    if (id != null) {
      this.selectedClassId = null;
      this.loadBySelectedTeacher();
    }
  }

  onCalendarTeacherCleared() {
    if (!this.selectedClassId) {
      this.slots = [];
      this.calendarOptions = { ...this.calendarOptions, events: [] };
    }
  }

  clearTeacherSelection() {
    this.selectedTeacherId = null;
    if (!this.selectedClassId) {
      this.slots = [];
      this.calendarOptions = { ...this.calendarOptions, events: [] };
    }
  }

  loadBySelectedTeacher() {
    if (!this.selectedTeacherId) return;
    this.selectedClassId = null;
    this.timetableService.getByTeacher(this.selectedTeacherId).subscribe({
      next: data => {
        this.slots = data;
        this.updateCalendar();
      },
      error: () => (this.errorMsg = 'Failed to load teacher timetable.')
    });
  }

  loadByClass() {
    if (!this.selectedClassId) return;
    this.clearTeacherSelection();
    this.timetableService.getByClass(this.selectedClassId).subscribe({
      next: data => {
        this.slots = data;
        this.updateCalendar();
      },
      error: () => this.errorMsg = 'Failed to load timetable.'
    });
  }

  updateCalendar() {
    const events = this.eventsService.slotsToEvents(this.slots, this.courses);
    this.calendarOptions = { ...this.calendarOptions, events };

    if (events.length > 0 && events[0].start) {
      this.calendarOptions = {
        ...this.calendarOptions,
        initialDate: events[0].start.split('T')[0]
      };
    }
  }

  clearView() {
    this.slots = [];
    this.selectedClassId = null;
    this.clearTeacherSelection();
    this.calendarOptions = { ...this.calendarOptions, events: [] };
  }

  onEventClick(info: EventClickArg) {
    this.editMode = false;
    this.editError = '';
    this.selectedEvent = {
      id: info.event.id,
      title: info.event.title,
      start: info.event.start,
      end: info.event.end,
      backgroundColor: info.event.backgroundColor,
      textColor: info.event.textColor,
      extendedProps: info.event.extendedProps
    };
  }

  openEditMode() {
    this.editMode = true;
    this.editError = '';
    const start = this.selectedEvent.start;
    const end = this.selectedEvent.end;
    this.editForm = {
      dayOfWeek: this.selectedEvent.extendedProps?.dayOfWeek
        || this.getDayOfWeek(start),
      startTime: start instanceof Date
        ? start.toTimeString().slice(0, 5)
        : String(start).slice(11, 16),
      endTime: end instanceof Date
        ? end.toTimeString().slice(0, 5)
        : String(end).slice(11, 16),
      sessionType: this.selectedEvent.extendedProps?.sessionType || 'LECTURE',
      teacherId: this.selectedEvent.extendedProps?.teacherId,
      roomId: this.rooms.find(
        r => r.name === this.selectedEvent.extendedProps?.room)?.id
        || this.rooms[0]?.id
    };
  }

  getDayOfWeek(date: any): string {
    const d = date instanceof Date ? date : new Date(date);
    const days = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
    return days[d.getDay()];
  }

  saveEdit() {
    if (!this.selectedEvent?.id) return;
    this.editSaving = true;
    this.editError = '';

    const payload = {
      dayOfWeek: this.editForm.dayOfWeek,
      startTime: this.editForm.startTime + ':00',
      endTime: this.editForm.endTime + ':00',
      sessionType: this.editForm.sessionType,
      teacher: { id: this.editForm.teacherId },
      room: { id: this.editForm.roomId }
    };

    this.timetableService.updateSlot(
      Number(this.selectedEvent.id), payload).subscribe({
      next: () => {
        this.editSaving = false;
        this.editMode = false;
        this.selectedEvent = null;
        this.successMsg = 'Session updated successfully.';
        this.reload();
      },
      error: err => {
        this.editSaving = false;
        const msg = err.error?.message || '';
        if (msg.includes('ROOM_CONFLICT')) {
          this.editError = msg.split('ROOM_CONFLICT|')[1] ||
            'Room already booked at this time.';
        } else if (msg.includes('TEACHER_CONFLICT')) {
          this.editError = msg.split('TEACHER_CONFLICT|')[1] ||
            'Teacher already booked at this time.';
        } else {
          this.editError = 'Failed to update. Check for conflicts.';
        }
      }
    });
  }

  deleteSlot() {
    this.confirmDeleteSlot = true;
  }

  confirmDeleteAction() {
    if (!this.selectedEvent?.id) return;
    this.timetableService.deleteSlot(Number(this.selectedEvent.id)).subscribe({
      next: () => {
        this.confirmDeleteSlot = false;
        this.selectedEvent = null;
        this.successMsg = 'Session deleted successfully.';
        this.reload();
      },
      error: () => {
        this.confirmDeleteSlot = false;
        this.errorMsg = 'Failed to delete session.';
      }
    });
  }

  reload() {
    if (this.selectedClassId) this.loadByClass();
    else if (this.selectedTeacherId) this.loadBySelectedTeacher();
  }

  exportToCalendar() {
    if (!this.selectedClassId) return;
    this.exportingCalendar = true;
    this.calendarMsg = '';
    this.calendarError = '';

    this.calendarService.exportClassToCalendar(
      this.selectedClassId,
      'primary',
      this.exportWeekStart || undefined
    ).subscribe({
      next: res => {
        this.exportingCalendar = false;
        if (res.success) {
          this.calendarMsg = res.message;
          if (res.studentsNotified === 0) {
            this.calendarMsg += ' (No student emails found — check student data)';
          }
        } else {
          this.calendarError = res.message;
        }
      },
      error: () => {
        this.exportingCalendar = false;
        this.calendarError = 'Export failed.';
      }
    });
  }
}