import { Component, OnInit } from '@angular/core';
import { ExamService } from '../exam.service';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-exams-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
  standalone: false
})
export class ExamsAdminComponent implements OnInit {

  activeTab: 'overview' | 'exams' | 'grades' | 'reclamations' | 'attempts' | 'fraud' = 'overview';

  allExams: any[]        = [];
  allGrades: any[]       = [];
  allReclamations: any[] = [];
  allAttempts: any[]     = [];
  isLoading = false;

  // ── Exams ─────────────────────────────────────────────
  get totalExams()    { return this.allExams.length; }
  get finishedExams() { return this.allExams.filter(e => e.status === 'FINISHED').length; }
  get openExams()     { return this.allExams.filter(e => !e.status || e.status === 'OPEN').length; }

  // ── Grades ────────────────────────────────────────────
  get totalGrades()   { return this.allGrades.length; }
  get passedGrades()  { return this.allGrades.filter(g => g.status === 'PASSED').length; }
  get failedGrades()  { return this.allGrades.filter(g => g.status === 'FAILED').length; }
  get globalAverage() {
    if (!this.allGrades.length) return 0;
    return +(this.allGrades.reduce((acc: number, g: any) => acc + (g.score || 0), 0) / this.allGrades.length).toFixed(2);
  }
  get passRate() {
    return this.totalGrades ? Math.round((this.passedGrades / this.totalGrades) * 100) : 0;
  }

  // ── Reclamations ──────────────────────────────────────
  get totalReclamations()    { return this.allReclamations.length; }
  get pendingReclamations()  { return this.allReclamations.filter(r => r.reclamationStatus === 'PENDING' || r.reclamationStatus === 'IN_PROGRESS').length; }
  get acceptedReclamations() { return this.allReclamations.filter(r => r.reclamationStatus === 'ACCEPTED').length; }
  get rejectedReclamations() { return this.allReclamations.filter(r => r.reclamationStatus === 'REJECTED').length; }
  get resolvedRate() {
    return this.totalReclamations
      ? Math.round(((this.acceptedReclamations + this.rejectedReclamations) / this.totalReclamations) * 100)
      : 0;
  }

  // ── Attempts ──────────────────────────────────────────
  get totalAttempts()        { return this.allAttempts.length; }
  get inProgressAttempts()   { return this.allAttempts.filter(a => a.status === 'IN_PROGRESS').length; }
  get submittedAttempts()    { return this.allAttempts.filter(a => a.status === 'SUBMITTED').length; }
  get fraudAttempts()        { return this.allAttempts.filter(a => a.fraudFlag === true).length; }
  get blockedAttempts()      { return this.allAttempts.filter(a => a.status?.startsWith('BLOCKED')).length; }
  get retryPendingAttempts() { return this.allAttempts.filter(a => a.status === 'NEED_PROF_PERMISSION').length; }

  // ── Stats columns ─────────────────────────────────────
  get stats() {
    return [
      {
        color: 'blue',
        chartType: 'bar',
        title: 'Exams Platform',
        value: this.totalExams,
        unit: '',
        label: 'Total exams in system',
        percentage: this.totalExams > 0 ? Math.round((this.openExams / this.totalExams) * 100) : 0,
        gaugeLabel: 'open rate',
        sub: [
          { label: 'Open',     value: this.openExams,     color: 'emerald' },
          { label: 'Finished', value: this.finishedExams, color: 'slate'   }
        ]
      },
      {
        color: 'green',
        chartType: 'area',
        title: 'Academic Grades',
        value: this.globalAverage,
        unit: '/20',
        label: 'Global average score',
        percentage: this.passRate,
        gaugeLabel: 'pass rate',
        sub: [
          { label: 'Passed', value: this.passedGrades, color: 'emerald' },
          { label: 'Failed', value: this.failedGrades, color: 'rose'    },
          { label: 'Total',  value: this.totalGrades,  color: 'slate'   }
        ]
      },
      {
        color: 'red',
        chartType: 'line',
        title: 'Disputes & Security',
        value: this.totalReclamations,
        unit: '',
        label: 'Total reclamations filed',
        percentage: this.resolvedRate,
        gaugeLabel: 'resolved',
        sub: [
          { label: 'Pending',  value: this.pendingReclamations,  color: 'amber'   },
          { label: 'Accepted', value: this.acceptedReclamations, color: 'emerald' },
          { label: 'Rejected', value: this.rejectedReclamations, color: 'rose'    },
          { label: 'Fraud',    value: this.fraudAttempts,        color: 'red'     }
        ]
      }
    ];
  }

  // ── Filters ───────────────────────────────────────────
  examFilter: string        = '';
  gradeFilter: string       = '';
  reclamationFilter: string = 'ALL';
  attemptFilter: string     = 'ALL';

  get filteredExams() {
    return this.allExams.filter(e =>
      !this.examFilter ||
      e.title?.toLowerCase().includes(this.examFilter.toLowerCase()) ||
      String(e.schoolClassId).includes(this.examFilter)
    );
  }
  get filteredGrades() {
    return this.allGrades.filter(g =>
      !this.gradeFilter ||
      g.exam?.title?.toLowerCase().includes(this.gradeFilter.toLowerCase()) ||
      String(g.student?.id).includes(this.gradeFilter)
    );
  }
  get filteredReclamations() {
    return this.allReclamations.filter(r =>
      this.reclamationFilter === 'ALL' || r.reclamationStatus === this.reclamationFilter
    );
  }
  get filteredAttempts() {
    if (this.attemptFilter === 'FRAUD') return this.allAttempts.filter(a => a.fraudFlag);
    if (this.attemptFilter === 'ALL')   return this.allAttempts;
    return this.allAttempts.filter(a => a.status === this.attemptFilter);
  }

  // ── Pagination State ──────────────────────────────────
  pageSizeOptions = [5, 10, 25, 50];

  examPage = 1;
  examPageSize = 5;
  get paginatedExams() {
    const start = (this.examPage - 1) * this.examPageSize;
    return this.filteredExams.slice(start, start + this.examPageSize);
  }
  get examTotalPages() { return Math.ceil(this.filteredExams.length / this.examPageSize); }

  gradePage = 1;
  gradePageSize = 5;
  get paginatedGrades() {
    const start = (this.gradePage - 1) * this.gradePageSize;
    return this.filteredGrades.slice(start, start + this.gradePageSize);
  }
  get gradeTotalPages() { return Math.ceil(this.filteredGrades.length / this.gradePageSize); }

  reclamationPage = 1;
  reclamationPageSize = 5;
  get paginatedReclamations() {
    const start = (this.reclamationPage - 1) * this.reclamationPageSize;
    return this.filteredReclamations.slice(start, start + this.reclamationPageSize);
  }
  get reclamationTotalPages() { return Math.ceil(this.filteredReclamations.length / this.reclamationPageSize); }

  attemptPage = 1;
  attemptPageSize = 5;
  get paginatedAttempts() {
    const start = (this.attemptPage - 1) * this.attemptPageSize;
    return this.filteredAttempts.slice(start, start + this.attemptPageSize);
  }
  get attemptTotalPages() { return Math.ceil(this.filteredAttempts.length / this.attemptPageSize); }

  // ── Grade modal ───────────────────────────────────────
  showGradeModal   = false;
  editingGrade: any = null;
  gradeScoreInput  = 0;

  constructor(private examService: ExamService, private route: ActivatedRoute) {}

  ngOnInit() { 
    this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.activeTab = params['tab'];
      }
    });
    this.loadAll(); 
  }

  private normalizeArray(data: any): any[] {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.content && Array.isArray(data.content)) return data.content;
    return [data];
  }

  /**
   * Converts a Java LocalDateTime array [year, month, day, H, M, S?] → ISO string.
   * Passes strings and null/undefined through unchanged.
   */
  convertDate(dateInput: any): string {
    if (!dateInput) return '';
    if (Array.isArray(dateInput)) {
      const [year, month, day, hour = 0, minute = 0, second = 0] = dateInput;
      return new Date(year, month - 1, day, hour, minute, second).toISOString();
    }
    return String(dateInput);
  }

  loadAll() { this.loadExams(); this.loadGrades(); this.loadReclamations(); this.loadAttempts(); }

  loadExams() {
    this.isLoading = true;
    this.examService.retrieveAllExams().pipe(catchError(err => { console.error(err); return of([]); }))
      .subscribe(data => {
        this.allExams = this.normalizeArray(data).map((ex: any) => ({
          ...ex,
          startedAt:  this.convertDate(ex.startedAt),
          finishedAt: this.convertDate(ex.finishedAt)
        }));
        this.isLoading = false;
      });
  }
  loadGrades() {
    this.examService.retrieveAllGrades().pipe(catchError(err => { console.error(err); return of([]); }))
      .subscribe(data => {
        this.allGrades = this.normalizeArray(data).map((g: any) => ({
          ...g,
          gradedAt: this.convertDate(g.gradedAt)
        }));
      });
  }
  loadReclamations() {
    this.examService.retrieveAllReclamations().pipe(catchError(err => { console.error(err); return of([]); }))
      .subscribe(data => {
        this.allReclamations = this.normalizeArray(data).map((r: any) => ({
          ...r,
          submittedAt: this.convertDate(r.submittedAt),
          resolvedAt:  this.convertDate(r.resolvedAt)
        }));
      });
  }
  loadAttempts() {
    this.examService.retrieveAllAttempts().pipe(catchError(err => { console.error(err); return of([]); }))
      .subscribe(data => {
        this.allAttempts = this.normalizeArray(data).map((a: any) => ({
          ...a,
          startTime:   this.convertDate(a.startTime),
          endTime:     this.convertDate(a.endTime),
          dateOfFraud: this.convertDate(a.dateOfFraud)
        }));
      });
  }

  setTab(tab: any) { this.activeTab = tab; }

  finishExam(id: number) {
    if (confirm('Force-finish this exam?')) {
      this.examService.finishExam(id).pipe(catchError(err => { alert(err.error?.message || err.message); return of(null); }))
        .subscribe(() => this.loadExams());
    }
  }
  deleteExam(id: number) {
    if (confirm('Permanently delete this exam?')) {
      this.examService.removeExam(id).pipe(catchError(err => { alert(err.error?.message || err.message); return of(null); }))
        .subscribe(() => this.loadExams());
    }
  }
  openEditGrade(grade: any) { this.editingGrade = grade; this.gradeScoreInput = grade.score; this.showGradeModal = true; }
  saveGrade() {
    if (!this.editingGrade) return;
    this.examService.updateGrade({ ...this.editingGrade, score: this.gradeScoreInput }).pipe(catchError(err => { console.error(err); return of(null); }))
      .subscribe(res => { if (res) { this.showGradeModal = false; this.loadGrades(); } });
  }
  deleteGrade(id: number) {
    if (confirm('Delete this grade?')) {
      this.examService.removeGrade(id).pipe(catchError(err => { console.error(err); return of(null); }))
        .subscribe(() => this.loadGrades());
    }
  }
  closeGradeModal() { this.showGradeModal = false; }
}
