import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TimetableService, GenerationResult, UnscheduledCourse, ClassInfo, Course } from '../../../../../services/timetable.service';
import { SchoolClassService, SchoolClass } from '../../../../../services/school-class.service';
import { CourseSearchComponent } from '../../shared/course-search/course-search.component';
@Component({
  selector: 'app-timetable-generate',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CourseSearchComponent],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      <div class="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
        <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-rose-300/30 dark:bg-rose-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
        <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-amber-300/30 dark:bg-amber-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      </div>

      <div class="relative z-10 max-w-6xl mx-auto space-y-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div class="flex items-center gap-5">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'calendar']" class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all">
              <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Back
            </a>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-900 to-amber-900 dark:from-rose-100 dark:to-amber-200 font-outfit">
                Generate Timetable
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                Automatically assign teachers, rooms and time slots
              </p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="relative z-30 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div class="p-8 space-y-6">
              <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                <p class="text-sm font-bold text-amber-700 dark:text-amber-400">
                  The system will process all active classes matching the selected grade and semester, then automatically assign teachers and rooms while checking for conflicts.
                </p>
              </div>

              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Generation scope <span class="text-rose-500">*</span></label>
                <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="scope" (change)="onScopeChange()">
                  <option value="level">Generate by level</option>
                  <option value="class">Generate by class</option>
                </select>
              </div>

              <div class="group" *ngIf="scope === 'level'">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Level / Grade <span class="text-rose-500">*</span></label>
                <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="level">
                  <option [ngValue]="null" disabled>-- Select a level --</option>
                  <option *ngFor="let lv of availableLevels" [ngValue]="lv">{{ lv }}</option>
                </select>
              </div>

              <div class="group" *ngIf="scope === 'class'">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Class <span class="text-rose-500">*</span></label>
                <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="selectedClassId">
                  <option [ngValue]="null" disabled>-- Select a class --</option>
                  <option *ngFor="let c of classes" [ngValue]="c.id">{{ c.name }} ({{ c.level }})</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-6">
                <div class="group">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Semester <span class="text-rose-500">*</span></label>
                  <select class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="semester">
                    <option value="S1">Semester 1 (S1)</option>
                    <option value="S2">Semester 2 (S2)</option>
                  </select>
                </div>
                <div class="group">
                  <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Academic Year <span class="text-rose-500">*</span></label>
                  <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" [(ngModel)]="academicYear" placeholder="ex: 2025-2026" />
                </div>
              </div>

              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Week Start Date <span class="text-rose-500">*</span></label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" type="date" [(ngModel)]="weekStart" />
                <p class="text-xs font-bold text-slate-400 mt-1">Select the Monday of the week you want to schedule. Public holidays will be automatically skipped.</p>
              </div>

              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Courses <span class="text-rose-500">*</span></label>
                <app-course-search inputId="gen-course-picker" placeholder="Type to search a course…" [selectedCourseId]="pickerCourseId" (selectedCourseIdChange)="onCoursePickerChange($event)" [invalid]="submitted && selectedCourses.length === 0" [multiPick]="true" />
                <div class="flex flex-wrap gap-2 mt-2" *ngIf="selectedCourses.length > 0">
                  <span *ngFor="let c of selectedCourses" class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-rose-500 to-amber-500">
                    {{ c.name }}
                    <button type="button" class="ml-1 hover:text-rose-200" (click)="removeCourse(c)" aria-label="Remove">
                      <span class="material-icons text-sm">close</span>
                    </button>
                  </span>
                </div>
                <p class="text-xs font-bold text-slate-400 mt-1">Search and add each course. Click × on a badge to remove it.</p>
              </div>

              <button type="button" (click)="generate()" [disabled]="generating" class="w-full relative group inline-flex items-center justify-center py-3 px-6 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 focus:outline-none rounded-xl overflow-hidden">
                <div class="absolute inset-0 bg-gradient-to-r from-rose-500 to-amber-500 shadow-lg shadow-rose-500/30 transition-all duration-300 group-hover:shadow-rose-500/50 z-0"></div>
                <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
                <span class="relative z-10 flex items-center">
                  <span *ngIf="generating" class="material-icons animate-spin mr-2">sync</span>
                  {{ generating ? 'Generating...' : 'Generate Timetable' }}
                </span>
              </button>

              <div *ngIf="errorMsg" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 shadow-lg shadow-rose-500/5 text-rose-700 dark:text-rose-400 flex items-center gap-3">
                <span class="material-icons text-xl">error</span>
                <span class="font-bold text-sm">{{ errorMsg }}</span>
              </div>
            </div>
          </div>

          <div class="relative z-20 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div class="p-8 space-y-6">
              <div class="flex items-center gap-3 mb-4">
                <div class="p-2 rounded-xl bg-rose-500/10">
                  <span class="material-icons text-rose-600 dark:text-rose-400">content_copy</span>
                </div>
                <div>
                  <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">Copy from Previous Week</h3>
                  <p class="text-sm font-bold text-slate-500 dark:text-slate-400">Copy an existing week's timetable</p>
                </div>
              </div>

              <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                <p class="text-sm font-bold text-amber-700 dark:text-amber-400">
                  Public holidays in the target week will be automatically skipped.
                </p>
              </div>

              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Source Week (Monday) *</label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" type="date" [(ngModel)]="copySourceWeek" />
                <p class="text-xs font-bold text-slate-400 mt-1">The week you want to copy from.</p>
              </div>

              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Target Week (Monday) *</label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" type="date" [(ngModel)]="copyTargetWeek" />
                <p class="text-xs font-bold text-slate-400 mt-1">The new week to apply the timetable to.</p>
              </div>

              <button type="button" (click)="copyWeek()" [disabled]="copying" class="w-full relative group inline-flex items-center justify-center py-3 px-6 text-sm font-bold text-rose-600 dark:text-rose-400 transition-all duration-300 hover:-translate-y-0.5 focus:outline-none rounded-xl overflow-hidden border-2 border-rose-500 hover:bg-rose-500/10">
                <span class="relative z-10 flex items-center">
                  <span *ngIf="copying" class="material-icons animate-spin mr-2">sync</span>
                  {{ copying ? 'Copying...' : 'Copy Timetable to New Week' }}
                </span>
              </button>

              <div *ngIf="copyResult" class="p-4 rounded-2xl bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 shadow-lg shadow-emerald-500/5 text-emerald-700 dark:text-emerald-400 flex items-center gap-3">
                <span class="material-icons text-xl">check_circle</span>
                <span class="font-bold text-sm">{{ copyResult.scheduledCourses }} slots copied successfully.</span>
              </div>

              <div *ngIf="copyError" class="p-4 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-500/20 shadow-lg shadow-rose-500/5 text-rose-700 dark:text-rose-400 flex items-center gap-3">
                <span class="material-icons text-xl">error</span>
                <span class="font-bold text-sm">{{ copyError }}</span>
              </div>
            </div>
          </div>

          <div class="relative z-10 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" *ngIf="!result">
            <div class="p-8 space-y-6">
              <div class="flex items-center gap-3 mb-4">
                <div class="p-2 rounded-xl bg-amber-500/10">
                  <span class="material-icons text-amber-600 dark:text-amber-400">info</span>
                </div>
                <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">How the Algorithm Works</h3>
              </div>

              <ol class="list-decimal list-inside space-y-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                <li>Loads all active classes matching the selected scope</li>
                <li>Sorts courses by fewest eligible teachers first to avoid dead ends</li>
                <li>For each course, finds an available teacher who:
                  <ul class="list-disc list-inside ml-4 mt-1 space-y-1 text-slate-500 dark:text-slate-400">
                    <li>Is qualified to teach this course</li>
                    <li>Has fewer than 5 courses assigned this week</li>
                    <li>Is not already booked at this time slot</li>
                  </ul>
                </li>
                <li>Finds an available room with sufficient capacity</li>
                <li>Places the session Monday–Friday</li>
                <li>Saves the slot and repeats for each course and each class</li>
              </ol>

              <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                <p class="text-sm font-bold text-amber-700 dark:text-amber-400">
                  Make sure teachers are assigned to courses before generating, otherwise courses will be unscheduled.
                </p>
              </div>
            </div>
          </div>

          <div class="relative z-0 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] lg:col-span-2" *ngIf="result">
            <div class="p-8 space-y-6">
              <div class="flex items-center gap-3" [ngClass]="result.unscheduledCourses.length === 0 ? 'text-emerald-600' : 'text-amber-600'">
                <div class="p-2 rounded-xl" [ngClass]="result.unscheduledCourses.length === 0 ? 'bg-emerald-500/10' : 'bg-amber-500/10'">
                  <span class="material-icons" [ngClass]="result.unscheduledCourses.length === 0 ? 'text-emerald-600' : 'text-amber-600'">{{ result.unscheduledCourses.length === 0 ? 'check_circle' : 'warning' }}</span>
                </div>
                <div>
                  <h3 class="text-xl font-extrabold">{{ result.unscheduledCourses.length === 0 ? 'Generation Successful!' : 'Generation Complete with Warnings' }}</h3>
                  <p class="text-sm font-bold text-slate-500 dark:text-slate-400">{{ result.scheduledCourses }} slots created across {{ result.classesProcessed }} classes</p>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-4">
                <div class="text-center p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                  <h4 class="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ result.scheduledCourses }}</h4>
                  <p class="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Slots Created</p>
                </div>
                <div class="text-center p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                  <h4 class="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{{ result.classesProcessed }}</h4>
                  <p class="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Classes Processed</p>
                </div>
                <div class="text-center p-4 rounded-2xl border" [ngClass]="result.unscheduledCourses.length === 0 ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'">
                  <h4 class="text-2xl font-extrabold" [ngClass]="result.unscheduledCourses.length === 0 ? 'text-emerald-600' : 'text-amber-600'">{{ result.unscheduledCourses.length }}</h4>
                  <p class="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Unscheduled</p>
                </div>
              </div>

              <div *ngIf="result.unscheduledCourses.length === 0" class="p-4 rounded-2xl bg-emerald-500/10 backdrop-blur-md border border-emerald-500/20 shadow-lg shadow-emerald-500/5 text-emerald-700 dark:text-emerald-400 flex items-center gap-3">
                <span class="material-icons text-xl">celebration</span>
                <span class="font-bold text-sm">All {{ result.scheduledCourses }} slots created successfully with zero conflicts across {{ result.classesProcessed }} classes!</span>
              </div>

              <div *ngIf="result.unscheduledCourses.length > 0" class="space-y-3">
                <h4 class="text-sm font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Could not schedule {{ result.unscheduledCourses.length }} course(s):</h4>
                <div *ngFor="let u of result.unscheduledCourses" class="p-4 rounded-2xl border" [ngClass]="getUnscheduledCardClass(u.reason)">
                  <div class="flex items-center gap-2 mb-2">
                    <span class="px-2 py-1 rounded text-xs font-bold text-white" [ngClass]="getUnscheduledBadgeClass(u.reason)">{{ reasonLabel(u.reason) }}</span>
                    <span class="font-bold text-sm text-slate-700 dark:text-slate-200">{{ u.courseId ? 'Course ' + u.courseId : 'All courses' }}</span>
                  </div>
                  <p class="text-sm text-slate-600 dark:text-slate-300">{{ u.detail }}</p>
                  <div *ngIf="u.suggestions && u.suggestions.length > 0" class="mt-2">
                    <div class="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                      <span class="material-icons text-sm">lightbulb</span>
                      <span>Suggestions:</span>
                    </div>
                    <ul class="list-disc list-inside ml-5 mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                      <li *ngFor="let s of u.suggestions">{{ s }}</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div *ngIf="result.skippedHolidays && result.skippedHolidays.length > 0" class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                <p class="text-sm font-bold text-amber-700 dark:text-amber-400">Public holidays skipped this week:</p>
                <ul class="list-disc list-inside ml-4 mt-1 text-xs text-amber-600 dark:text-amber-400">
                  <li *ngFor="let h of result.skippedHolidays">{{ h }}</li>
                </ul>
              </div>

              <div *ngIf="result.weekDates && result.weekDates.length > 0" class="text-sm font-bold text-slate-500 dark:text-slate-400">
                <span>Week: </span>
                <span *ngFor="let d of result.weekDates; let last = last">{{ d }}<span *ngIf="!last"> · </span></span>
              </div>

              <div *ngIf="result.scheduledSlots.length > 0" class="space-y-3">
                <h4 class="text-sm font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">Scheduled Slots Summary:</h4>
                <div class="overflow-x-auto">
                  <table class="w-full text-sm">
                    <thead class="bg-slate-50 dark:bg-slate-900">
                      <tr>
                        <th class="px-3 py-2 text-left font-black text-slate-500 dark:text-slate-400 uppercase text-xs">Class</th>
                        <th class="px-3 py-2 text-left font-black text-slate-500 dark:text-slate-400 uppercase text-xs">Course</th>
                        <th class="px-3 py-2 text-left font-black text-slate-500 dark:text-slate-400 uppercase text-xs">Teacher</th>
                        <th class="px-3 py-2 text-left font-black text-slate-500 dark:text-slate-400 uppercase text-xs">Room</th>
                        <th class="px-3 py-2 text-left font-black text-slate-500 dark:text-slate-400 uppercase text-xs">Day</th>
                        <th class="px-3 py-2 text-left font-black text-slate-500 dark:text-slate-400 uppercase text-xs">Time</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100 dark:divide-slate-700">
                      <tr *ngFor="let s of result.scheduledSlots" class="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                        <td class="px-3 py-2 text-slate-700 dark:text-slate-200">{{ s.className }}</td>
                        <td class="px-3 py-2 text-slate-700 dark:text-slate-200">Course {{ s.courseId }}</td>
                        <td class="px-3 py-2 text-slate-700 dark:text-slate-200">Teacher {{ s.teacherId }}</td>
                        <td class="px-3 py-2 text-slate-700 dark:text-slate-200">{{ s.roomName }}</td>
                        <td class="px-3 py-2 text-slate-700 dark:text-slate-200">{{ s.dayOfWeek }}</td>
                        <td class="px-3 py-2 text-slate-700 dark:text-slate-200">{{ formatTime(s.startTime) }}–{{ formatTime(s.endTime) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="group">
                <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Notify by Email (optional)</label>
                <input class="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-rose-500 focus:ring-2 focus:ring-rose-500 transition-all font-medium text-slate-900 dark:text-white" type="email" [(ngModel)]="notifyEmail" placeholder="admin@school.tn" />
                <p class="text-xs font-bold text-slate-400 mt-1">An email with the full timetable will be sent to this address.</p>
              </div>

              <div class="flex gap-4">
                <a [routerLink]="['/admin', 'establishments', establishmentId, 'calendar']" class="flex-1 relative group inline-flex items-center justify-center py-3 px-6 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5 focus:outline-none rounded-xl overflow-hidden">
                  <div class="absolute inset-0 bg-gradient-to-r from-rose-500 to-amber-500 shadow-lg shadow-rose-500/30 transition-all duration-300 group-hover:shadow-rose-500/50 z-0"></div>
                  <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
                  <span class="relative z-10 flex items-center">
                    <span class="material-icons text-xl mr-2">calendar_today</span>
                    View Timetable
                  </span>
                </a>
                <button type="button" (click)="reset()" class="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  Generate Again
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class TimetableGenerateComponent implements OnInit {
  establishmentId!: number;
  scope: 'level' | 'class' = 'level';
  level = '';
  selectedClassId: number | null = null;
  semester = 'S1';
  academicYear = '2025-2026';
  selectedCourses: Course[] = [];
  pickerCourseId: number | null = null;
  allCourses: Course[] = [];
  generating = false;
  submitted = false;
  result: GenerationResult | null = null;
  errorMsg = '';
  weekStart = '';
  notifyEmail = '';
  copySourceWeek = '';
  copyTargetWeek = '';
  copying = false;
  copyResult: any = null;
  copyError = '';
  classes: ClassInfo[] = [];
  availableLevels: string[] = [];

  constructor(
    private service: TimetableService,
    private classService: SchoolClassService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    this.loadClasses();
    this.service.getCourses().subscribe({
      next: list => this.allCourses = list || [],
      error: () => {}
    });
  }

  loadClasses() {
    this.classService.getActiveByEstablishment(this.establishmentId).subscribe({
      next: (data: any) => {
        this.classes = data;
        const levels = new Set(data.map((c: any) => c.level).filter((l: string) => l));
        this.availableLevels = Array.from(levels as Set<string>).sort();
      },
      error: () => {}
    });
  }

  onScopeChange() {
    if (this.scope === 'class') {
      this.level = '';
    } else {
      this.selectedClassId = null;
    }
  }

  onCoursePickerChange(id: number | null) {
    if (id == null) return;
    if (!this.selectedCourses.find(c => c.id === id)) {
      const found = this.allCourses.find(c => c.id === id);
      if (found) this.selectedCourses = [...this.selectedCourses, found];
    }
    setTimeout(() => { this.pickerCourseId = null; }, 0);
  }

  removeCourse(course: Course) {
    this.selectedCourses = this.selectedCourses.filter(c => c.id !== course.id);
  }

  formatTime(time: any): string {
    if (!time) return '';
    if (typeof time === 'string') return time.slice(0, 5);
    return '';
  }

  generate() {
    this.submitted = true;
    this.errorMsg = '';

    if (this.scope === 'level' && !this.level) {
      this.errorMsg = 'Please enter a level.';
      return;
    }

    if (this.scope === 'class' && !this.selectedClassId) {
      this.errorMsg = 'Please select a class.';
      return;
    }

    if (!this.academicYear || this.selectedCourses.length === 0 || !this.weekStart) {
      this.errorMsg = 'Please fill in all required fields including courses and the week.';
      return;
    }

    const date = new Date(this.weekStart);
    if (date.getDay() !== 1) {
      this.errorMsg = 'Please select a Monday as the week start date.';
      return;
    }

    const courseIds = this.selectedCourses.map(c => c.id);

    this.generating = true;
    this.result = null;

    this.service.generateWithScope(
      this.establishmentId,
      this.scope,
      this.selectedClassId,
      this.level,
      this.semester,
      this.academicYear,
      courseIds,
      this.weekStart,
      this.notifyEmail
    ).subscribe({
      next: r => { this.result = r; this.generating = false; },
      error: err => {
        this.errorMsg = err.error?.message || 'Generation failed. Please check your data.';
        this.generating = false;
      }
    });
  }

  reasonLabel(reason: string): string {
    const labels: any = {
      'NO_TEACHER_ASSIGNED': 'No teacher',
      'NO_AVAILABLE_DAYS': 'No days',
      'TEACHER_OVERLOADED': 'Teacher overloaded',
      'NO_ROOMS_AVAILABLE': 'No rooms',
      'NO_SUITABLE_ROOM': 'No suitable room',
      'NO_FREE_SLOT': 'No free slot',
      'NO_CLASSES_FOUND': 'No classes',
      'CLASS_FULLY_BOOKED': 'Class fully booked',
      'TEACHER_TIME_CONFLICT': 'Teacher conflict',
      'ROOM_TIME_CONFLICT': 'Room conflict',
      'NO_FEASIBLE_PLACEMENT': 'No feasible placement'
    };
    return labels[reason] || reason;
  }

  copyWeek() {
    if (!this.copySourceWeek || !this.copyTargetWeek) {
      this.copyError = 'Please select both weeks.';
      return;
    }
    this.copying = true;
    this.copyError = '';
    this.copyResult = null;
    this.service.copyWeek(
      this.establishmentId,
      this.copySourceWeek,
      this.copyTargetWeek,
      this.academicYear,
      this.semester
    ).subscribe({
      next: r => { this.copyResult = r; this.copying = false; },
      error: err => {
        this.copying = false;
        this.copyError = err.error?.message || 'Copy failed.';
      }
    });
  }

  reset() {
    this.result = null;
    this.submitted = false;
    this.errorMsg = '';
    this.selectedCourses = [];
    this.pickerCourseId = null;
  }

  getUnscheduledCardClass(reason: string): string {
    const isError = reason === 'NO_TEACHER_ASSIGNED' || reason === 'NO_CLASSES_FOUND';
    const isWarning = reason === 'TEACHER_OVERLOADED' || reason === 'NO_FREE_SLOT' || reason === 'TEACHER_TIME_CONFLICT' || reason === 'ROOM_TIME_CONFLICT' || reason === 'CLASS_FULLY_BOOKED' || reason === 'NO_FEASIBLE_PLACEMENT';
    if (isError) return 'bg-rose-500/10 border-rose-500/20';
    if (isWarning) return 'bg-amber-500/10 border-amber-500/20';
    return 'bg-slate-500/10 border-slate-500/20';
  }

  getUnscheduledBadgeClass(reason: string): string {
    const isError = reason === 'NO_TEACHER_ASSIGNED' || reason === 'NO_CLASSES_FOUND';
    const isWarning = reason === 'TEACHER_OVERLOADED' || reason === 'NO_FREE_SLOT' || reason === 'TEACHER_TIME_CONFLICT' || reason === 'ROOM_TIME_CONFLICT' || reason === 'CLASS_FULLY_BOOKED' || reason === 'NO_FEASIBLE_PLACEMENT';
    if (isError) return 'bg-rose-500';
    if (isWarning) return 'bg-amber-500';
    return 'bg-slate-500';
  }
}