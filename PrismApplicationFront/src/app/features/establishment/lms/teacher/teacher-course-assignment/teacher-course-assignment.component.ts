import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TimetableService, TeacherCourse, Course } from '../../../../../services/timetable.service';
import { UserService, AppUser } from '../../../../../services/user.service';
import { TeacherEstablishmentSearchComponent } from '../../shared/teacher-establishment-search/teacher-establishment-search.component';
import { CourseSearchComponent } from '../../shared/course-search/course-search.component';

@Component({
  selector: 'app-teacher-course-assignment',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TeacherEstablishmentSearchComponent, CourseSearchComponent],
  template: `
    <div class="min-h-full rounded-3xl p-6 relative bg-gradient-to-br from-indigo-50/50 via-purple-50/50 to-pink-50/50 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900">
      
      <!-- Ambient Background Glows -->
      <div class="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
        <div class="absolute -top-32 -left-32 w-[600px] h-[600px] bg-rose-300/30 dark:bg-rose-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob"></div>
        <div class="absolute top-1/2 -right-32 w-[500px] h-[500px] bg-indigo-300/30 dark:bg-indigo-600/20 rounded-full mix-blend-multiply dark:mix-blend-lighten filter blur-[100px] opacity-70 animate-blob animation-delay-2000"></div>
      </div>

      <div class="relative z-10 max-w-7xl mx-auto space-y-8">
        
        <!-- Header Section -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)]">
          <div class="flex items-center gap-5">
            <div class="h-16 w-16 rounded-2xl bg-gradient-to-tr from-rose-500 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/30 rotate-3">
              <span class="material-icons text-3xl -rotate-3">assignment_ind</span>
            </div>
            <div>
              <h2 class="text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-900 to-indigo-900 dark:from-rose-100 dark:to-indigo-200 font-outfit">
                Instructor Module Assignments
              </h2>
              <p class="text-sm font-bold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-widest">
                TIMETABLE GENERATOR LOGIC LINK
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            <a [routerLink]="['/admin', 'establishments', establishmentId, 'dashboard']"
               class="group relative inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:-translate-y-0.5 transition-all outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 overflow-hidden">
              <div class="absolute inset-0 bg-slate-50 dark:bg-slate-700 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <svg class="w-4 h-4 mr-2 relative z-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              <span class="relative z-10">Back to Hub</span>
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

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Left Column: Operations -->
          <div class="lg:col-span-5 space-y-6 relative z-30">
            
            <!-- Assignment Linker -->
            <div class="relative z-20 rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm">
               <div class="rounded-t-3xl px-6 py-5 border-b border-indigo-100/50 dark:border-slate-700/40 bg-gradient-to-r from-indigo-50/50 to-transparent dark:from-indigo-900/10">
                 <h3 class="text-lg font-bold text-slate-800 dark:text-white font-outfit flex items-center gap-2">
                   <span class="material-icons text-indigo-500 text-[20px]">link</span> Create Linkage
                 </h3>
                 <p class="text-[11px] font-bold text-slate-500 mt-1 uppercase tracking-wider">Required for generator engine</p>
               </div>
               
               <div class="p-6 space-y-5">
                 <div class="group relative z-50">
                   <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Faculty Member *</label>
                   <app-teacher-establishment-search
                     inputId="tc-new-teacher"
                     [establishmentId]="establishmentId"
                     [selectedTeacherId]="newAssignment.teacherId"
                     (selectedTeacherIdChange)="newAssignment.teacherId = $event"
                     [invalid]="submitted && !newAssignment.teacherId"
                   />
                   <div class="text-xs font-bold text-rose-500 mt-1 ml-1" *ngIf="submitted && !newAssignment.teacherId">Required.</div>
                 </div>

                 <div class="group relative z-40">
                   <label class="block text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Academic Course *</label>
                   <app-course-search
                     inputId="tc-new-course"
                     [selectedCourseId]="newAssignment.courseId"
                     (selectedCourseIdChange)="newAssignment.courseId = $event"
                     [invalid]="submitted && !newAssignment.courseId"
                   />
                   <div class="text-xs font-bold text-rose-500 mt-1 ml-1" *ngIf="submitted && !newAssignment.courseId">Required.</div>
                 </div>

                 <div class="pt-2">
                   <button class="w-full relative group inline-flex items-center justify-center py-3.5 px-6 text-sm font-black text-white uppercase tracking-widest transition-all duration-300 hover:-translate-y-1 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none rounded-xl overflow-hidden" 
                           (click)="assign()"
                           [disabled]="assigning">
                     <div class="absolute inset-0 bg-gradient-to-r from-rose-500 to-indigo-500 shadow-xl shadow-rose-500/30 transition-all duration-300 group-hover:shadow-rose-500/50 z-0"></div>
                     <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out z-0"></div>
                     <span class="relative z-10 flex items-center">
                       <svg *ngIf="assigning" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                       <span class="material-icons text-xl mr-2" *ngIf="!assigning">add_link</span>
                       {{ assigning ? 'EXECUTING...' : 'BIND ENTITIES' }}
                     </span>
                   </button>
                 </div>
               </div>
            </div>

            <!-- Filter Panel -->
            <div class="relative z-10 rounded-3xl bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-sm">
               <div class="rounded-t-3xl px-6 py-5 border-b border-white/40 dark:border-slate-700/40">
                 <h3 class="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest flex items-center gap-2">
                   <span class="material-icons text-[18px]">filter_list</span> Matrix Filters
                 </h3>
               </div>
               
               <div class="p-6 space-y-4">
                 <div class="group relative z-30">
                   <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Target Instructor</label>
                   <app-teacher-establishment-search
                     inputId="tc-filter-teacher"
                     [establishmentId]="establishmentId"
                     [hint]="filterTeacherHint"
                     placeholder="Search node..."
                     [selectedTeacherId]="filterTeacherId"
                     (selectedTeacherIdChange)="onFilterTeacherChange($event)"
                     (cleared)="onFilterTeacherCleared()"
                   />
                 </div>
                 
                 <div class="group relative z-20">
                   <label class="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Target Course</label>
                   <app-course-search
                     inputId="tc-filter-course"
                     placeholder="Search payload..."
                     [selectedCourseId]="filterCourseId"
                     (selectedCourseIdChange)="onFilterCourseChange($event)"
                   />
                 </div>

                 <button class="w-full mt-2 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex justify-center items-center gap-2" (click)="clearFilter()">
                   <span class="material-icons text-[14px]">clear_all</span> Clear Parameters
                 </button>
               </div>
            </div>

          </div>

          <!-- Right Column: Results Grid -->
          <div class="lg:col-span-7 relative z-10">
             <div class="rounded-3xl bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl border border-white/50 dark:border-slate-700/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] h-full flex flex-col">
                
                <div class="px-8 py-6 border-b border-white/40 dark:border-slate-700/40 flex justify-between items-center bg-gradient-to-r from-transparent via-white/20 to-transparent">
                  <h3 class="text-xl font-bold font-outfit text-slate-900 dark:text-white">Active Linkages</h3>
                  <div class="flex items-center gap-3">
                    <span class="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-xs font-bold border border-slate-200 dark:border-slate-700">
                      {{ filtered.length }} Displayed
                    </span>
                    <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">{{ assignments.length }} Total Grid Links</span>
                  </div>
                </div>

                <div class="p-8 flex-1">
                  
                  <div *ngIf="loading" class="flex flex-col items-center justify-center py-20 h-full">
                    <div class="relative w-16 h-16">
                      <div class="absolute inset-0 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                      <div class="absolute inset-2 border-4 border-rose-200 border-t-rose-600 rounded-full animate-spin-reverse"></div>
                    </div>
                  </div>

                  <div *ngIf="!loading && filtered.length === 0" class="flex flex-col justify-center items-center py-20 text-center h-full">
                     <div class="w-24 h-24 mb-6 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400 border border-white dark:border-slate-700 shadow-inner">
                       <span class="material-icons text-[40px]">link_off</span>
                     </div>
                     <h5 class="text-2xl font-black font-outfit text-slate-800 dark:text-white mb-2">No Active Links</h5>
                     <p class="text-slate-500 font-medium max-w-sm leading-relaxed">
                       {{ assignments.length === 0 ? 'Bind an instructor to a course using the creation panel to begin.' : 'No linkages match the current filter parameters.' }}
                     </p>
                  </div>

                  <div class="space-y-4" *ngIf="!loading && filtered.length > 0">
                    <div *ngFor="let tc of filtered" class="group bg-white/80 dark:bg-slate-900/80 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/50 shadow-sm hover:shadow-lg hover:border-indigo-200 dark:hover:border-indigo-800 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                       
                       <div class="flex-1 flex flex-col gap-2 relative">
                          <div class="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-400 to-rose-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                          
                          <div class="pl-3 flex items-center gap-2">
                            <span class="material-icons text-[16px] text-indigo-400">person</span>
                            <span class="font-bold text-slate-900 dark:text-white">{{ tc.teacher?.prenom }} {{ tc.teacher?.nom }}</span>
                          </div>
                          
                          <div class="pl-3 flex items-center gap-2">
                            <span class="material-icons text-[16px] text-rose-400">auto_stories</span>
                            <span class="text-xs font-bold text-slate-500 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">{{ tc.course?.name || 'Course ' + tc.courseId }}</span>
                          </div>
                       </div>

                       <div class="flex items-center gap-2 pt-3 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800">
                         <button class="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-rose-400 hover:bg-rose-500 hover:text-white transition-colors flex items-center justify-center" (click)="remove(tc)" title="Sever Link">
                           <span class="material-icons text-[18px]">link_off</span>
                         </button>
                       </div>

                    </div>
                  </div>

                </div>
             </div>
          </div>

        </div>

        <!-- Remove Modal -->
        <div *ngIf="confirmRemove" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-8 max-w-md w-full shadow-2xl border border-rose-100 dark:border-rose-900/50 relative overflow-hidden">
            <div class="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2"></div>
            
            <div class="flex items-center gap-4 mb-6 relative z-10">
              <div class="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <span class="material-icons">broken_image</span>
              </div>
              <h4 class="text-xl font-bold font-outfit text-slate-900 dark:text-white">Sever Linkage</h4>
            </div>
            
            <p class="text-slate-600 dark:text-slate-300 font-medium mb-8 relative z-10 leading-relaxed">
              Detach <strong class="text-indigo-600 dark:text-indigo-400">{{ confirmRemove.teacher?.prenom }} {{ confirmRemove.teacher?.nom }}</strong> 
              from <strong class="text-rose-500 font-mono bg-slate-100 dark:bg-slate-900 px-1 py-0.5 rounded">{{ confirmRemove.course?.name || 'Course ' + confirmRemove.courseId }}</strong>?
              <br><br><span class="text-[11px] font-black uppercase tracking-widest text-rose-500 bg-rose-50 dark:bg-rose-500/10 p-2 rounded-lg block border border-rose-100 dark:border-rose-500/20">Warning: Future timeline generations will omit this record.</span>
            </p>
            
            <div class="flex gap-3 relative z-10">
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors" (click)="confirmRemove=null">
                Abort
              </button>
              <button class="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-rose-500 hover:bg-rose-600 shadow-lg shadow-rose-500/30 transition-all hover:-translate-y-0.5" (click)="confirmRemoveAction()">
                Sever
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class TeacherCourseAssignmentComponent implements OnInit {
  establishmentId!: number;
  assignments: TeacherCourse[] = [];
  filtered: TeacherCourse[] = [];
  establishmentTeachers: AppUser[] = [];
  courses: Course[] = [];
  filterTeacherHint = 'Même recherche que le calendrier : un mot ou « nom prénom ». × pour tout afficher.';
  loading = true;
  assigning = false;
  submitted = false;
  successMsg = '';
  errorMsg = '';
  filterTeacherId: number | null = null;
  filterCourseId: number | null = null;
  confirmRemove: TeacherCourse | null = null;

  newAssignment: { teacherId: number | null; courseId: number | null } = {
    teacherId: null,
    courseId: null
  };

  constructor(
    private service: TimetableService,
    private userService: UserService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = Number(this.route.snapshot.params['id']);
    this.load();
    this.userService.getTeachersByEstablishment(this.establishmentId).subscribe({
      next: (list: AppUser[]) => (this.establishmentTeachers = list || []),
      error: () => {}
    });
    this.service.getCourses().subscribe({
      next: list => (this.courses = list || []),
      error: () => {}
    });
  }

  load() {
    this.loading = true;
    this.service.getTeacherCourses().subscribe({
      next: data => {
        this.assignments = data;
        this.applyFilter();
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  onFilterTeacherChange(id: number | null) {
    this.filterTeacherId = id;
    this.applyFilter();
  }

  onFilterTeacherCleared() {
    this.filterTeacherId = null;
    this.applyFilter();
  }

  onFilterCourseChange(id: number | null) {
    this.filterCourseId = id;
    this.applyFilter();
  }

  applyFilter() {
    this.filtered = this.assignments.filter(tc => {
      // Only show teachers from this establishment
      if (!this.establishmentTeachers.some(t => t.id === tc.teacher?.id))
        return false;
      if (this.filterTeacherId && tc.teacher?.id !== this.filterTeacherId)
        return false;
      if (this.filterCourseId && tc.course?.id !== this.filterCourseId)
        return false;
      return true;
    });
  }

  clearFilter() {
    this.filterTeacherId = null;
    this.filterCourseId = null;
    this.filtered = [...this.assignments];
  }

  assign() {
    this.submitted = true;
    if (!this.newAssignment.teacherId || !this.newAssignment.courseId) {
      this.errorMsg = 'Please select both a Teacher and a Course.';
      return;
    }

    const duplicate = this.assignments.find(
      tc => tc.teacher?.id === this.newAssignment.teacherId
         && tc.course?.id === this.newAssignment.courseId
    );
    if (duplicate) {
      const teacher = this.establishmentTeachers.find(t => t.id === this.newAssignment.teacherId);
      const course = this.courses.find(c => c.id === this.newAssignment.courseId);
      this.errorMsg = `${teacher?.prenom} ${teacher?.nom} is already assigned to "${course?.name || 'Course ' + this.newAssignment.courseId}".`;
      return;
    }

    this.assigning = true;
    this.errorMsg = '';

    const payload: any = {
      course: { id: this.newAssignment.courseId },
      teacher: { id: this.newAssignment.teacherId }
    };

    this.service.assignTeacherCourse(payload).subscribe({
      next: () => {
        this.assigning = false;
        this.submitted = false;
        const teacher = this.establishmentTeachers.find(t => t.id === this.newAssignment.teacherId);
        const course = this.courses.find(c => c.id === this.newAssignment.courseId);
        this.successMsg = `${teacher?.prenom} ${teacher?.nom} assigned to "${course?.name || 'Course ' + this.newAssignment.courseId}" successfully.`;
        this.newAssignment = { teacherId: null, courseId: null };
        this.load();
      },
      error: err => {
        this.assigning = false;
        this.errorMsg = err.error?.message || 'Assignment failed.';
      }
    });
  }

  remove(tc: TeacherCourse) {
    this.confirmRemove = tc;
  }

  confirmRemoveAction() {
    if (!this.confirmRemove?.id) return;
    this.service.removeTeacherCourse(this.confirmRemove.id).subscribe({
      next: () => {
        this.successMsg = `Assignment removed successfully.`;
        this.confirmRemove = null;
        this.load();
      },
      error: () => {
        this.errorMsg = 'Failed to remove assignment.';
        this.confirmRemove = null;
      }
    });
  }
}