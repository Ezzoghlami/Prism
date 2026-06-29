import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { TimetableService, TimetableSlot, AttendanceRecordDto } from '../../../../../services/timetable.service';
import { CalendarEventsService } from '../../../../../services/calendar-events.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { AttendanceService } from '../../../../../services/attendance.service';
import { UserService, AppUser } from '../../../../../services/user.service';
import { AuthService } from '../../../../../services/auth.service';
import { Course } from '../../../../../services/timetable.service';

export interface CourseTeacherRow {
  courseId: number;
  courseLabel: string;
  teachers: string[];
}

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, RouterLink, FullCalendarModule],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Decorative Background Orbs -->
      <div class="absolute top-0 left-0 w-96 h-96 bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-3xl opacity-70 animate-blob"></div>
      <div class="absolute top-0 right-0 w-96 h-96 bg-purple-300/30 dark:bg-purple-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>
      <div class="absolute -bottom-8 left-20 w-96 h-96 bg-pink-300/30 dark:bg-pink-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-3xl opacity-70 animate-blob animation-delay-4000"></div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Hero Header -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg ring-4 ring-white/50 dark:ring-slate-800/50">
              <span class="text-xl font-bold tracking-wider font-outfit">{{ user?.prenom?.[0] || 'S' }}{{ user?.nom?.[0] || 'T' }}</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-900 to-purple-900 dark:from-indigo-100 dark:to-purple-200 font-outfit">
                Student Portal
              </h2>
              <div class="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                <span>{{ user?.prenom }} {{ user?.nom }}</span>
                <span class="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                <span>{{ user?.email }}</span>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap gap-4">
            <a *ngIf="classInfo?.id" [routerLink]="['/student', classInfo!.id, 'timetable']"
               class="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-indigo-700 bg-white/80 dark:bg-slate-800/80 border border-indigo-100 dark:border-indigo-500/30 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 backdrop-blur-md">
               Timetable View
            </a>
            <a [routerLink]="chatAiLink"
               [queryParams]="aiChatQueryParams"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
               <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
               <svg class="w-4 h-4 mr-2 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
               <span class="relative z-10">AI Assistant</span>
            </a>
          </div>
        </div>

        <!-- Loading State -->
        <div *ngIf="loading" class="flex flex-col items-center justify-center py-20 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-3xl border border-white/50 dark:border-slate-700/50">
          <div class="relative w-16 h-16">
            <div class="absolute inset-0 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <div class="absolute inset-2 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin-reverse"></div>
          </div>
          <p class="text-indigo-900/60 dark:text-indigo-200/60 font-medium text-sm mt-6 tracking-wide animate-pulse">SYNCHRONIZING PROFILE...</p>
        </div>

        <!-- Error State -->
        <div *ngIf="!loading && loadError" class="p-6 rounded-2xl bg-rose-500/10 backdrop-blur-md text-rose-700 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center gap-3">
          <svg class="w-6 h-6 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <span class="font-semibold">{{ loadError }}</span>
        </div>

        <!-- Main Content -->
        <div *ngIf="!loading && user && !loadError" class="space-y-8">
          
          <!-- Class Info Banner -->
          <div class="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-indigo-900 to-purple-900 text-white shadow-xl relative overflow-hidden" *ngIf="classInfo; else noClass">
            <div class="absolute top-0 right-0 p-12 opacity-10 transform translate-x-4 -translate-y-4">
               <svg class="w-48 h-48" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z"/><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222"/></svg>
            </div>
            <div class="relative z-10 flex flex-wrap items-center justify-between gap-6">
              <div>
                <p class="text-indigo-200 font-medium text-sm tracking-widest uppercase mb-2">Academic Placement</p>
                <div class="flex items-center gap-4">
                  <h3 class="text-4xl font-extrabold font-outfit">{{ classInfo.name }}</h3>
                  <span class="px-3 py-1 rounded-lg bg-white/20 backdrop-blur-md text-sm font-bold border border-white/20 shadow-inner">
                    {{ classInfo.level }}
                  </span>
                </div>
              </div>
              <div class="text-right" *ngIf="classInfo.academicYear">
                <div class="px-4 py-2 rounded-xl bg-black/20 backdrop-blur-md border border-white/10">
                  <span class="block text-indigo-200 text-xs font-semibold uppercase tracking-wider mb-0.5">Academic Year</span>
                  <span class="block text-xl font-bold">{{ classInfo.academicYear }}</span>
                </div>
              </div>
            </div>
          </div>
          <ng-template #noClass>
            <div class="p-6 rounded-3xl bg-amber-500/10 backdrop-blur-md border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center gap-4">
              <div class="p-3 bg-amber-500/20 rounded-xl"><svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg></div>
              <div>
                <h4 class="font-bold text-lg">Action Required</h4>
                <p class="font-medium text-amber-800/70 dark:text-amber-500/70 font-sm">You are not currently assigned to any classroom.</p>
              </div>
            </div>
          </ng-template>

          <div class="grid grid-cols-1 xl:grid-cols-3 gap-8">
            
            <!-- Courses List Modernized -->
            <div class="xl:col-span-1 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex flex-col overflow-hidden" *ngIf="courseRows.length > 0">
              <div class="p-6 border-b border-white/40 dark:border-slate-700/40 bg-gradient-to-r from-white/40 to-transparent dark:from-slate-800/40">
                <h3 class="text-lg font-bold text-slate-900 dark:text-white font-outfit">My Instructors</h3>
                <p class="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">Course directory</p>
              </div>
              <div class="flex-1 overflow-y-auto p-4 space-y-3 max-h-[600px]">
                <div *ngFor="let row of courseRows" class="group p-4 rounded-2xl bg-white/50 dark:bg-slate-900/50 border border-white/60 dark:border-slate-700/50 hover:bg-white hover:shadow-lg dark:hover:bg-slate-800 hover:-translate-y-1 transition-all duration-300">
                  <div class="flex items-start gap-4">
                    <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-800/50 group-hover:scale-110 transition-transform">
                      <span class="text-indigo-600 dark:text-indigo-400 font-bold">{{ row.courseLabel.substring(0, 1) }}</span>
                    </div>
                    <div>
                      <h4 class="font-bold text-slate-900 dark:text-white text-sm leading-tight">{{ row.courseLabel }}</h4>
                      <div class="mt-2 flex flex-wrap gap-1.5">
                        <span *ngFor="let t of row.teachers" class="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700">
                          <svg class="w-3 h-3 mr-1 opacity-50" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>
                          {{ t }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Enhanced Timetable Section -->
            <div class="xl:col-span-2 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] flex flex-col overflow-hidden" *ngIf="classInfo">
              <div class="p-6 border-b border-white/40 dark:border-slate-700/40 bg-gradient-to-r from-white/40 to-transparent dark:from-slate-800/40 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 class="text-lg font-bold text-slate-900 dark:text-white font-outfit">Live Timetable</h3>
                  <p class="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">Weekly Schedule</p>
                </div>
                <div class="flex flex-wrap items-center gap-2 p-1 bg-white/50 dark:bg-slate-900/50 rounded-lg backdrop-blur-md border border-white/50 dark:border-slate-700/50 shadow-inner">
                  <span class="inline-flex items-center px-3 py-1 rounded-md text-[10px] font-black tracking-widest bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">LECTURE</span>
                  <span class="inline-flex items-center px-3 py-1 rounded-md text-[10px] font-black tracking-widest bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">TD</span>
                  <span class="inline-flex items-center px-3 py-1 rounded-md text-[10px] font-black tracking-widest bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">TP</span>
                  <span class="inline-flex items-center px-3 py-1 rounded-md text-[10px] font-black tracking-widest bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">EXAM</span>
                </div>
              </div>
              <div class="p-6 flex-1 bg-white/30 dark:bg-slate-900/30">
                <full-calendar [options]="calendarOptions" class="modern-calendar"></full-calendar>
              </div>
            </div>
          </div>

          <!-- Futuristic Absences Section -->
          <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] overflow-hidden">
            <div class="p-6 border-b border-white/40 dark:border-slate-700/40 bg-gradient-to-r from-white/40 to-transparent dark:from-slate-800/40 flex items-center justify-between">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-400 to-rose-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/30">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                </div>
                <div>
                  <h3 class="text-lg font-bold text-slate-900 dark:text-white font-outfit">Absence Tracker</h3>
                  <p class="text-xs font-semibold text-slate-500 mt-1 uppercase tracking-wider">Attendance irregularities</p>
                </div>
              </div>
              <div *ngIf="absences.length" class="flex items-center gap-3 px-4 py-2 bg-rose-500/10 border border-rose-500/20 rounded-xl">
                 <span class="text-rose-600 dark:text-rose-400 font-black text-xl">{{ absences.length }}</span>
                 <span class="text-rose-700/70 dark:text-rose-300/70 text-xs font-bold uppercase tracking-wider">Total</span>
              </div>
            </div>
            
            <div *ngIf="absences.length > 0; else noAbsences" class="p-2">
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
                 <div *ngFor="let a of absences" class="p-5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-white dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden">
                    <!-- Red Indicator Bar -->
                    <div class="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-rose-400 to-red-500"></div>
                    <div class="pl-4">
                      <div class="flex justify-between items-start mb-2">
                         <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500">{{ a.attendanceDate }}</span>
                         <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400" *ngIf="a.sessionType">{{ a.sessionType }}</span>
                      </div>
                      <h4 class="font-bold text-slate-900 dark:text-white text-base mb-1">{{ a.courseLabel || ('Course ' + a.courseId) }}</h4>
                      <p class="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3">{{ a.startTime }} &ndash; {{ a.endTime }}</p>
                      <div class="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div class="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center">
                           <svg class="w-3 h-3 text-slate-500" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"></path></svg>
                        </div>
                        <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">{{ a.teacherName || 'Unknown Instructor' }}</span>
                      </div>
                    </div>
                 </div>
              </div>
            </div>
            <ng-template #noAbsences>
              <div class="p-16 flex flex-col items-center justify-center text-center">
                <div class="relative w-24 h-24 mb-6">
                  <div class="absolute inset-0 bg-emerald-400 rounded-full blur-xl opacity-20 animate-pulse"></div>
                  <div class="relative w-full h-full bg-gradient-to-tr from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-emerald-500/20 border-4 border-white dark:border-slate-800">
                    <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
                  </div>
                </div>
                <h4 class="text-2xl font-extrabold text-slate-900 dark:text-white font-outfit tracking-tight mb-2">Perfect Attendance!</h4>
                <p class="text-slate-500 dark:text-slate-400 max-w-md mx-auto">You have absolutely zero recorded absences. Outstanding commitment to your education.</p>
              </div>
            </ng-template>
          </div>
        </div>

        <!-- Glass Event Modal -->
        <div *ngIf="selectedEvent" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300" (click)="selectedEvent=null"></div>
          <div class="relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden transform transition-all border border-white/50 dark:border-slate-700/50 animate-in zoom-in-95 duration-300">
            <div class="px-8 py-6 flex items-start justify-between"
                 [style.backgroundColor]="selectedEvent.backgroundColor"
                 [style.color]="selectedEvent.textColor || '#fff'">
              <div class="pr-6">
                 <span class="inline-block px-2.5 py-1 rounded-lg bg-black/20 backdrop-blur-md text-[10px] font-black tracking-widest uppercase mb-3 border border-white/20">Session Details</span>
                 <h4 class="text-2xl font-bold font-outfit leading-tight">{{ selectedEvent.title }}</h4>
              </div>
              <button (click)="selectedEvent=null" class="p-2 rounded-full hover:bg-black/20 transition-colors shrink-0 backdrop-blur-md">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>
            <div class="p-8">
              <div class="space-y-6">
                <div class="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                  <div class="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex flex-col items-center justify-center text-indigo-600 dark:text-indigo-400">
                     <span class="text-[10px] font-black uppercase leading-none">{{ selectedEvent.start | date:'MMM' }}</span>
                     <span class="text-sm font-bold leading-none mt-0.5">{{ selectedEvent.start | date:'dd' }}</span>
                  </div>
                  <div>
                    <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Time Frame</p>
                    <p class="text-base font-bold text-slate-900 dark:text-white">
                      {{ selectedEvent.start | date:'HH:mm' }} &mdash; {{ selectedEvent.end | date:'HH:mm' }}
                    </p>
                  </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                  <div class="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/30">
                    <p class="text-[10px] font-bold text-amber-600/70 dark:text-amber-500/70 uppercase tracking-widest mb-1">Location</p>
                    <p class="text-sm font-bold text-amber-900 dark:text-amber-100 flex items-center gap-2">
                      <svg class="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                      {{ selectedEvent.extendedProps?.room || 'TBD' }}
                    </p>
                  </div>
                  <div class="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/30">
                    <p class="text-[10px] font-bold text-emerald-600/70 dark:text-emerald-500/70 uppercase tracking-widest mb-1">Session Type</p>
                    <p class="text-sm font-bold text-emerald-900 dark:text-emerald-100 flex items-center gap-2">
                       <svg class="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path></svg>
                       {{ selectedEvent.extendedProps?.sessionType || 'Standard' }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div class="px-8 py-5 bg-slate-50/80 dark:bg-slate-800/80 backdrop-blur-md justify-end flex border-t border-slate-100 dark:border-slate-700">
               <button (click)="selectedEvent=null" class="px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-600 shadow-sm hover:shadow transition-all w-full">
                 Dismiss
               </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class StudentProfileComponent implements OnInit {
  studentId!: number;
  user: AppUser | null = null;
  classInfo: SchoolClass | null = null;
  courses: Course[] = [];
  slots: TimetableSlot[] = [];
  courseRows: CourseTeacherRow[] = [];
  absences: AttendanceRecordDto[] = [];
  loading = true;
  loadError = '';
  selectedEvent: any = null;

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'timeGridWeek',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'timeGridWeek,timeGridDay,dayGridMonth'
    },
    slotMinTime: '07:00:00',
    slotMaxTime: '20:00:00',
    allDaySlot: false,
    weekends: false,
    height: 520,
    events: [],
    eventClick: this.onEventClick.bind(this)
  };

  /** Dynamic link based on the current shell path */
  get chatAiLink(): string[] {
    return this.router.url.split('?')[0].startsWith('/student') ? ['/student', 'ai'] : ['/admin', 'ai'];
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private classService: SchoolClassService,
    private timetableService: TimetableService,
    private eventsService: CalendarEventsService,
    private attendanceService: AttendanceService,
    private authService: AuthService
  ) {
    const paramId = this.route.snapshot.params['studentId'];
    if (paramId) {
      this.studentId = Number(paramId);
    } else {
      this.studentId = this.authService.getCurrentUserNumericId() || 0;
    }
  }

  /** Query params for personalized AI chat (no manual ID entry). */
  get aiChatQueryParams(): Record<string, string | number> {
    const q: Record<string, string | number> = { studentId: this.studentId };
    if (this.classInfo?.name) {
      q['className'] = this.classInfo.name;
    }
    return q;
  }

  ngOnInit() {
    if (!this.studentId) {
      this.loadError = 'Could not resolve your user session.';
      this.loading = false;
      return;
    }

    this.userService.getById(this.studentId).subscribe({
      next: u => {
        this.user = u;
        this.resolveStudentClass(u).subscribe({
          next: resolvedClass => {
            this.classInfo = resolvedClass;
            if (!resolvedClass?.id) {
              this.loading = false;
              return;
            }

            this.timetableService.getCourses().subscribe(fetchedCourses => {
              this.courses = fetchedCourses || [];
              this.timetableService.getByClass(resolvedClass.id!).subscribe({
                next: data => {
                  this.slots = data || [];
                  this.courseRows = this.buildCourseRows(this.slots, this.courses);
                  const events = this.eventsService.slotsToEvents(this.slots, this.courses);
                  this.calendarOptions = {
                    ...this.calendarOptions,
                    events,
                    initialDate: events.length > 0
                      ? events[0].start.split('T')[0]
                      : new Date().toISOString().split('T')[0]
                  };
                  this.loading = false;
                },
                error: () => {
                  this.loadError = 'Could not load timetable.';
                  this.loading = false;
                }
              });
            });
          },
          error: () => {
            this.loading = false;
          }
        });

        this.attendanceService.getStudentAbsences(this.studentId).subscribe({
          next: rows => (this.absences = rows || []),
          error: () => {}
        });
      },
      error: () => {
        this.loadError = 'Student not found.';
        this.loading = false;
      }
    });
  }

  private resolveUserClassId(user: AppUser | null | undefined): number | null {
    const candidates: unknown[] = [
      user?.classId,
      user?.class_id,
      user?.schoolClassId,
      user?.classroomId,
      typeof user?.class === 'object' ? user?.class?.id : user?.class,
      typeof user?.schoolClass === 'object' ? user?.schoolClass?.id : user?.schoolClass
    ];

    for (const candidate of candidates) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return null;
  }

  private resolveUserEstablishmentId(user: AppUser | null | undefined): number | null {
    const candidates: unknown[] = [
      user?.establishmentId,
      user?.establishment_id,
      user?.establishment?.id,
      user?.department?.establishment?.id
    ];

    for (const candidate of candidates) {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }

    return null;
  }

  private resolveStudentClass(user: AppUser | null | undefined) {
    const classId = this.resolveUserClassId(user);
    const establishmentId = this.resolveUserEstablishmentId(user);
    const level = (user?.level || '').trim();

    if (classId) {
      return this.classService.getById(classId).pipe(
        catchError(() => this.findClassByLevel(establishmentId, level))
      );
    }

    return this.findClassByLevel(establishmentId, level);
  }

  private findClassByLevel(establishmentId: number | null, level: string) {
    if (!establishmentId || !level) {
      return of(null);
    }

    const wanted = this.normalizeClassLabel(level);
    return this.classService.getActiveByEstablishment(establishmentId).pipe(
      map((classes: SchoolClass[]) => {
        const list = classes || [];
        return (
          list.find(c => this.normalizeClassLabel(c.name) === wanted) ||
          list.find(c => this.normalizeClassLabel(c.level) === wanted) ||
          null
        );
      }),
      catchError(() => of(null))
    );
  }

  private normalizeClassLabel(value: string | null | undefined): string {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  private buildCourseRows(slots: TimetableSlot[], allCourses: Course[]): CourseTeacherRow[] {
    const map = new Map<number, Set<string>>();
    for (const s of slots) {
      const cid = s.courseId;
      if (!map.has(cid)) map.set(cid, new Set());
      const t = s.teacher
        ? `${s.teacher.prenom} ${s.teacher.nom}`
        : (s.teacherId ? `Teacher #${s.teacherId}` : '—');
      map.get(cid)!.add(t);
    }
    return Array.from(map.entries())
      .map(([courseId, teachers]) => {
        const found = allCourses.find(c => c.id === courseId);
        return {
          courseId,
          courseLabel: found ? found.name : 'Course ' + courseId,
          teachers: Array.from(teachers).sort()
        };
      })
      .sort((a, b) => a.courseId - b.courseId);
  }

  onEventClick(info: EventClickArg) {
    this.selectedEvent = {
      title: info.event.title,
      start: info.event.start,
      end: info.event.end,
      backgroundColor: info.event.backgroundColor,
      textColor: info.event.textColor,
      extendedProps: info.event.extendedProps
    };
  }
}
