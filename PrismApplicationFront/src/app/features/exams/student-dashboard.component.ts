import { Component, OnInit, OnDestroy, HostListener, Renderer2 } from '@angular/core';
import { ExamService } from './exam.service';
import { AuthService } from '../../services/auth.service';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-student-dashboard',
  templateUrl: './student-dashboard.component.html',
  standalone: false
})
export class StudentDashboardComponent implements OnInit, OnDestroy {
  studentId: number = 0; // Set dynamically from JWT
  activeTab = 'exams'; // exams, grades, reclamations
  
  exams: any[] = [];
  allExams: any[] = [];
  finishedExams: any[] = [];
  grades: any[] = [];
  groupedGrades: any[] = []; // Array of { course: any, grades: any[] }
  reclamations: any[] = [];
  pendingReclamations: any[] = [];
  resolvedReclamations: any[] = [];
  gradeEvolution: { key: string, value: number }[] = [];
  average: number | null = null;
  badge: string = '';
  dashboardStats: any = null;
  attempts: any[] = [];
  isLoading = false;

  // AI Smart Analysis
  aiAnalysisResult: string | null = null;
  isAnalyzing = false;

  runAIAnalysis() {
    this.isAnalyzing = true;
    this.aiAnalysisResult = null;
    this.examService.analyzePerformance(this.studentId).pipe(
      catchError(err => {
        console.error(err);
        this.isAnalyzing = false;
        return of({ analysis: 'Service IA hors ligne. Veuillez demander à l\'administrateur de lancer uvicorn main:app.' });
      })
    ).subscribe(res => {
      this.aiAnalysisResult = res.analysis;
      this.isAnalyzing = false;
    });
  }

  closeAIAnalysis() {
    this.aiAnalysisResult = null;
  }

  getAIField(marker: string): string {
    if (!this.aiAnalysisResult) return '';
    const parts = this.aiAnalysisResult.split(marker);
    if (parts.length <= 1) return '';
    
    let content = parts[1];
    const nextMarkers = ['🌟 MAJOR STRENGTH :', '🛠️ GROWTH AREA :', '💡 EXPERT STRATEGY :', '✨ DAILY THOUGHT :'];
    
    for (const m of nextMarkers) {
      if (content.includes(m)) {
        content = content.split(m)[0];
      }
    }
    return content.trim();
  }

  getAILine(index: number): string {
    if (!this.aiAnalysisResult) return '';
    const lines = this.aiAnalysisResult.split('\n');
    if (lines.length > index) {
      const parts = lines[index].split(':');
      return parts.length > 1 ? parts[1].trim() : lines[index];
    }
    return '';
  }
  
  // Exam Taking State
  isTakingExam = false;
  activeExamPdfUrl: SafeResourceUrl | null = null;
  activeAttemptId: number | null = null;
  activeExamTitle = '';
  activeExamDuration = 60;
  elapsedTime = '00:00';
  private timerInterval: any;
  activeExamType: string = '';
  writtenAnswer: string = '';
  qcmQuestions: any[] = [];
  studentAnswers: { [questionId: number]: number } = {}; // questionId → choiceId

  // Fraud Detection State
  showWarningModal = false;
  isBlocked = false;
  private visibilityListener: (() => void) | null = null;
  
  // Submission Restrictions
  nextSubmitMin = 0;
  canSubmitNow = false;

  showReclamationModal = false;
  isEditMode = false;
  editingReclamationRef: any = null;
  reclamationForm = {
    description: '',
    gradeId: null as number | null
  };

  constructor(
    private examService: ExamService, 
    private route: ActivatedRoute, 
    private sanitizer: DomSanitizer,
    private renderer: Renderer2,
    private authService: AuthService
  ) {}

  ngOnInit() {
    // Resolve student ID from JWT
    const userId = this.authService.getCurrentUserNumericId();
    this.studentId = userId ?? 0;
    if (!this.studentId) {
      console.warn('StudentDashboard: Could not resolve student ID from JWT.');
    }

    this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.activeTab = params['tab'];
      }
    });

    this.loadDashboardStats();
    this.loadExams();
    this.loadAttempts();
    this.loadGrades();
    this.loadAverage();
    this.loadGradeEvolution();
    this.loadReclamations();
    this.loadBadge();

    // 🔍 DEBUG: Confirm studentId is resolved correctly from JWT
    console.log('[StudentDashboard] studentId resolved from JWT:', this.studentId);
  }

  loadDashboardStats() {
    this.examService.getStudentDashboard(this.studentId).pipe(
      catchError(err => { 
        console.error('Error loading dashboard stats:', err); 
        return of(null); 
      })
    ).subscribe(data => {
      this.dashboardStats = data;
    });
  }

  private normalizeArray(data: any): any[] {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (data.content && Array.isArray(data.content)) return data.content;
    return [data];
  }

  /**
   * Converts a Java LocalDateTime array [year, month, day, hour, minute, second?]
   * OR an existing ISO string into a proper string date.
   * Returns '' if input is null/undefined.
   */
  convertDate(dateInput: any): any {
    if (!dateInput) return null;
    
    let parts: number[] = [];
    
    if (Array.isArray(dateInput)) {
      parts = dateInput;
    } else if (typeof dateInput === 'string' && dateInput.includes(',')) {
      parts = dateInput.split(',').map(num => parseInt(num.trim(), 10));
    } else {
      // If it's already a valid date string or Date object
      const d = new Date(dateInput);
      if (!isNaN(d.getTime())) return d;
      return dateInput;
    }

    if (parts.length >= 3) {
      const [year, month, day, hour = 0, minute = 0, second = 0] = parts;
      // month - 1 because JavaScript Date months are 0-indexed
      return new Date(year, month - 1, day, hour, minute, second);
    }
    
    return dateInput;
  }

  /** Normalises all date fields on every exam object received from the API. */
  private normalizeExamDates(exams: any[]): any[] {
    return exams.map(ex => ({
      ...ex,
      startedAt:  this.convertDate(ex.startedAt),
      finishedAt: this.convertDate(ex.finishedAt),
    }));
  }

  setTab(tab: string) {
    this.activeTab = tab;
  }

  loadExams() {
    this.isLoading = true;
    this.examService.getStudentExams(this.studentId).pipe(
      catchError(err => { console.error('[StudentDashboard] loadExams error:', err); return of([]); })
    ).subscribe(data => {
      this.allExams = this.normalizeExamDates(this.normalizeArray(data));
      console.log('[StudentDashboard] allExams loaded:', this.allExams.length, this.allExams);
      this.filterExams();
      this.syncExamsAndAttempts();
      this.isLoading = false;
    });
  }

  loadAttempts() {
    this.examService.getStudentAttempts(this.studentId).pipe(
      catchError(err => {
        console.error(err);
        return of([]);
      })
    ).subscribe(data => {
      this.attempts = this.normalizeArray(data).map(a => ({
        ...a,
        startTime: this.convertDate(a.startTime),
        endTime: this.convertDate(a.endTime)
      }));
      this.syncExamsAndAttempts();
    });
  }

  private syncExamsAndAttempts() {
    if (!this.exams.length || !this.attempts.length) return;
    this.exams.forEach((exam: any) => {
      exam.attempt = this.attempts.find((a: any) => a.examId === exam.idExam);
    });
  }

  loadGrades() {
    this.isLoading = true;
    this.examService.getStudentGrades(this.studentId).pipe(
      catchError(err => { console.error(err); return of([]); })
    ).subscribe(data => {
      const rawGrades = this.normalizeArray(data);
      // Normalize dates in grades
      this.grades = rawGrades.map(g => ({
        ...g,
        exam: g.exam ? {
          ...g.exam,
          finishedAt: this.convertDate(g.exam.finishedAt),
          startedAt: this.convertDate(g.exam.startedAt)
        } : null
      }));
      this.groupGrades();
      this.filterExams();
      this.isLoading = false;
    });
  }

  groupGrades() {
    const map = new Map<number, any>();
    this.grades.forEach(g => {
      const courseId = g.exam?.course?.id || 0;
      if (!map.has(courseId)) {
        map.set(courseId, {
          course: g.exam?.course || { name: 'Non spécifié', code: 'N/A' },
          grades: []
        });
      }
      map.get(courseId).grades.push(g);
    });
    this.groupedGrades = Array.from(map.values());
  }



  filterExams() {
    this.exams = this.allExams.filter((ex: any) => ex.status !== 'FINISHED');
    this.finishedExams = this.allExams.filter((ex: any) => ex.status === 'FINISHED');
    
    console.log('[StudentDashboard] filterExams:', 
      'Active:', this.exams.length, 
      'Finished:', this.finishedExams.length);
  }

  loadAverage() {
    this.examService.getStudentAverage(this.studentId).pipe(
      catchError(err => {
        console.error(err);
        return of(null);
      })
    ).subscribe(data => {
      this.average = data;
    });
  }

  loadBadge() {
    this.examService.getStudentBadge(this.studentId).pipe(
        catchError(err => { console.error(err); return of(''); })
    ).subscribe(data => {
        this.badge = data;
    });
  }

  loadGradeEvolution() {
    this.examService.getGradeEvolution(this.studentId).pipe(
      catchError(err => {
        console.error(err);
        return of({});
      })
    ).subscribe(data => {
      console.log('🔍 Grade Evolution RAW data:', data, typeof data);
      // Backend returns Map<String, Float> — convert object to array
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        this.gradeEvolution = Object.entries(data).map(([key, value]) => ({ key, value: value as number }));
      } else if (Array.isArray(data)) {
        this.gradeEvolution = data.map((item: any) => ({ key: item.key || item.label || '', value: item.value || item.score || 0 }));
      } else {
        this.gradeEvolution = [];
      }
      console.log('🔍 Grade Evolution PARSED:', this.gradeEvolution);
    });
  }

  downloadTranscript() {
    this.isLoading = true;
    this.examService.getTranscriptPdf(this.studentId).pipe(
      catchError(err => {
        alert('Error generating transcript');
        this.isLoading = false;
        return of(null);
      })
    ).subscribe(blob => {
      if (blob) {
        const url    = window.URL.createObjectURL(blob);
        const link   = document.createElement('a');
        link.href    = url;
        link.download = `transcript_${this.studentId}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      }
      this.isLoading = false;
    });
  }

  getCorrectionUrl(examId: number): string {
    return this.examService.getCorrectionPdfUrl(examId, this.studentId);
  }

  // ── Chart helpers ────────────────────────────────────
  private chartPadding = { left: 50, right: 30, top: 20, bottom: 40 };
  private chartWidth = 600;
  private chartHeight = 220;

  getChartX(index: number): number {
    const n = this.gradeEvolution.length;
    if (n <= 1) return this.chartWidth / 2;
    const usable = this.chartWidth - this.chartPadding.left - this.chartPadding.right;
    return this.chartPadding.left + (index / (n - 1)) * usable;
  }

  getChartY(value: number): number {
    const usable = this.chartHeight - this.chartPadding.top - this.chartPadding.bottom;
    return this.chartPadding.top + (1 - value / 20) * usable;
  }

  get chartLinePath(): string {
    return this.gradeEvolution
      .map((e, i) => `${i === 0 ? 'M' : 'L'}${this.getChartX(i)},${this.getChartY(e.value)}`)
      .join(' ');
  }

  get chartAreaPath(): string {
    if (!this.gradeEvolution.length) return '';
    const bottom = this.chartHeight - this.chartPadding.bottom;
    const line = this.gradeEvolution
      .map((e, i) => `${i === 0 ? 'M' : 'L'}${this.getChartX(i)},${this.getChartY(e.value)}`)
      .join(' ');
    const lastX = this.getChartX(this.gradeEvolution.length - 1);
    const firstX = this.getChartX(0);
    return `${line} L${lastX},${bottom} L${firstX},${bottom} Z`;
  }

  getPointColor(value: number): string {
    if (value >= 14) return '#10b981';
    if (value >= 10) return '#6366f1';
    return '#f43f5e';
  }

  get chartGridLines(): number[] {
    return [0, 5, 10, 14, 20];
  }
  loadReclamations() {
    this.isLoading = true;

    const normalizeRec = (rec: any) => ({
      ...rec,
      submittedAt: this.convertDate(rec.submittedAt),
      resolvedAt:  this.convertDate(rec.resolvedAt)
    });
    
    // Load Pending
    this.examService.getPendingStudentReclamations(this.studentId).pipe(
      catchError(err => { console.error(err); return of([]); })
    ).subscribe(data => {
      this.pendingReclamations = this.normalizeArray(data).map(normalizeRec);
    });

    // Load Resolved
    this.examService.getResolvedStudentReclamations(this.studentId).pipe(
      catchError(err => { console.error(err); return of([]); })
    ).subscribe(data => {
      this.resolvedReclamations = this.normalizeArray(data).map(normalizeRec);
      this.isLoading = false;
    });
  }
  
  isExamStarted(exam: any): boolean {
    if (!exam.startedAt) return true;
    return new Date() >= new Date(exam.startedAt);
  }

  getTimeUntilExam(exam: any): string {
    if (!exam.startedAt) return '';
    const now = new Date();
    const start = new Date(exam.startedAt);
    const diff = start.getTime() - now.getTime();
    if (diff <= 0) return '';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `Starts in ${hours}h ${minutes}m`;
  }

  startAttempt(exam: any) {
    this.isLoading = true;
    this.examService.startAttempt(this.studentId, exam.idExam).pipe(
      catchError(err => {
        console.error(err);
        alert('Failed to start attempt: ' + (err.error?.message || err.message));
        this.isLoading = false;
        return of(null);
      })
    ).subscribe(res => {
      if (res) {
        this.activeAttemptId = res.idAttempt || res.id;
        this.activeExamTitle = exam.title;

        switch (exam.examType) {
          case 'WRITTEN':
            this.activeExamType = 'WRITTEN';
            this.isTakingExam = true;
            this.writtenAnswer = '';
            if (exam.pdfPath) {
              const rawUrl = this.examService.getExamPdfUrl(exam.idExam, this.studentId);
              this.activeExamPdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
            }
            this.activeExamDuration = exam.duration;
            this.startTimer(res.startTime);
            this.requestFullscreen();
            this.registerVisibilityListener();
            break;

          case 'QCM':
            this.activeExamType = 'QCM';
            this.isTakingExam = true;
            this.activeExamDuration = exam.duration;
            this.loadQcmQuestions(exam.idExam);
            this.startTimer(res.startTime);
            this.requestFullscreen();
            this.registerVisibilityListener();
            break;

          case 'ORAL':
          case 'PRACTICAL':
            alert('Attempt started. Please attend your ' + exam.examType + ' exam.');
            this.loadAttempts();
            break;

          default:
            if (exam.pdfPath) {
              const rawUrl = this.examService.getExamPdfUrl(exam.idExam, this.studentId);
              this.activeExamPdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(rawUrl);
              this.isTakingExam = true;
              this.activeExamDuration = exam.duration;
              this.startTimer(res.startTime);
              this.requestFullscreen();
              this.registerVisibilityListener();
            } else {
              alert('Attempt started! Please proceed with your exam.');
            }
            break;
        }
      }
      this.isLoading = false;
    });
  }

  private startTimer(startTime: any) {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (!startTime) return;

    // startTime may be a Java LocalDateTime array — normalise before parsing
    const start = new Date(this.convertDate(startTime)).getTime();
    this.timerInterval = setInterval(() => {
      const now = new Date().getTime();
      const diff = Math.floor((now - start) / 1000);
      const mins = Math.floor(diff / 60);
      const secs = diff % 60;
      this.elapsedTime = `${this.pad(mins)}:${this.pad(secs)}`;
      
      // Update submission restriction (precise check using total seconds)
      const durationMin = this.activeExamDuration || 60;
      const durationSec = durationMin * 60;
      const halfTimeSec = durationSec / 2;
      
      this.canSubmitNow = diff >= halfTimeSec;
      
      // Calculate remaining minutes for the UI lock hint
      const remainingSec = Math.max(0, halfTimeSec - diff);
      this.nextSubmitMin = Math.ceil(remainingSec / 60);

      // Auto-submit if time is up
      if (diff >= durationSec) {
        clearInterval(this.timerInterval);
        alert('Time is up! Automatically submitting your exam...');
        if (this.activeExamType === 'QCM') {
          this.submitQcm();
        } else if (this.activeExamType === 'WRITTEN') {
          if (this.activeAttemptId) {
            const tid = this.activeAttemptId;
            this.terminateExam(false);
            if (this.writtenAnswer.trim()) {
               this.examService.submitWrittenAnswer(tid, this.writtenAnswer).subscribe(() => {
                 this.handleSuccessfulSubmission();
               });
            } else {
               this.submitAttempt(tid);
            }
          }
        } else {
          if (this.activeAttemptId) {
            const tid = this.activeAttemptId;
            this.terminateExam(false);
            this.submitAttempt(tid);
          }
        }
      }
    }, 1000);
  }

  private pad(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  finishActiveExam() {
    if (!this.canSubmitNow) {
      alert(`Submission Blocked: You must wait ${this.nextSubmitMin} more minute(s) before you can submit (50% rule).`);
      return;
    }
    if (this.activeAttemptId) {
      if (confirm('Are you sure you want to submit your exam now?')) {
        const tid = this.activeAttemptId;
        this.terminateExam(false);

        if (this.activeExamType === 'WRITTEN' && this.writtenAnswer.trim()) {
           this.isLoading = true;
           this.examService.submitWrittenAnswer(tid, this.writtenAnswer).pipe(
              catchError(err => {
                 console.error(err);
                 alert('Failed to submit written answer: ' + (err.error?.message || err.message));
                 this.isLoading = false;
                 return of(null);
              })
           ).subscribe(res => {
              if (res) {
                 alert('Attempt submitted successfully');
                 this.handleSuccessfulSubmission();
              }
              this.isLoading = false;
           });
        } else {
           this.submitAttempt(tid);
        }
      }
    }
  }

  private handleSuccessfulSubmission() {
     this.isTakingExam = false;
     this.activeExamPdfUrl = null;
     this.activeExamTitle = '';
     this.activeAttemptId = null;
     this.elapsedTime = '00:00';
     this.loadExams();
     this.loadAttempts();
     this.loadDashboardStats();
     this.loadAverage();
     this.loadBadge();
     this.loadGradeEvolution();
  }

  // ================= FRAUD DETECTION =================

  @HostListener('window:blur')
  onWindowBlur() {
    if (this.isTakingExam && !this.showWarningModal && !this.isBlocked) {
      this.reportSwitchToBack();
    }
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange() {
    if (this.isTakingExam && !document.fullscreenElement && !this.showWarningModal && !this.isBlocked) {
      this.reportSwitchToBack();
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.isTakingExam) {
      // Block common tab-switching/exit shortcuts if possible
      if ((event.altKey && event.key === 'Tab') || 
          (event.ctrlKey && event.key === 'w') || 
          event.key === 'Escape' || 
          event.key === 'Meta') {
        event.preventDefault();
        // Option to trigger reportSwitchToBack() here if strictly needed
      }
    }
  }

  private registerVisibilityListener() {
    this.visibilityListener = this.renderer.listen('document', 'visibilitychange', () => {
      if (document.hidden && this.isTakingExam && !this.showWarningModal && !this.isBlocked) {
        this.reportSwitchToBack();
      }
    });
  }

  reportSwitchToBack() {
    if (!this.activeAttemptId) return;
    
    this.examService.reportTabSwitch(this.activeAttemptId).subscribe(res => {
      if (res.tabSwitchCount === 1) {
        this.showWarningModal = true;
        // Pause timer or keep it running? Usually keep it running.
      } else if (res.status === 'BLOCKED_FRAUD' || res.tabSwitchCount >= 2) {
        this.isBlocked = true;
        this.terminateExam(true);
      }
    });
  }

  dismissWarning() {
    this.showWarningModal = false;
    this.requestFullscreen();
  }

  private requestFullscreen() {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => console.error(err));
    }
  }

  private terminateExam(isBlocked: boolean) {
    this.isTakingExam = false;
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.visibilityListener) {
      this.visibilityListener(); // Removes listener
      this.visibilityListener = null;
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(err => console.error(err));
    }
    if (!isBlocked) {
      this.activeExamPdfUrl = null;
      this.activeAttemptId = null;
      // load attempts to see the updated submitted status
      this.loadAttempts();
    }
  }

  ngOnDestroy() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.visibilityListener) {
      this.visibilityListener();
    }
  }
  
  submitAttempt(attemptId: number) {
    this.isLoading = true;
    this.examService.submitAttempt(attemptId).pipe(
      catchError(err => {
        console.error(err);
        alert('Failed to submit: ' + (err.error?.message || err.message));
        this.isLoading = false;
        return of(null);
      })
    ).subscribe(res => {
      if (res) {
        alert('Attempt submitted successfully');
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.handleSuccessfulSubmission();
      }
      this.isLoading = false;
    });
  }

  // ============ WRITTEN ============
  saveWrittenAnswer() {
      if (!this.activeAttemptId || !this.writtenAnswer.trim()) return;
      this.examService.submitWrittenAnswer(this.activeAttemptId, this.writtenAnswer)
          .subscribe(() => alert('Answer saved!'));
  }

  // ============ QCM ============
  loadQcmQuestions(examId: number) {
      this.examService.getQcmQuestionsStudent(examId).subscribe(data => {
          this.qcmQuestions = data;
      });
  }

  selectAnswer(questionId: number, choiceId: number) {
      this.studentAnswers[questionId] = choiceId;
  }

  submitQcm() {
      if (!this.activeAttemptId) return;

      const answers = Object.entries(this.studentAnswers).map(([qId, cId]) => ({
          questionId: Number(qId),
          choiceId: Number(cId)
      }));

      if (!this.canSubmitNow) {
          alert(`Submission Blocked: You must wait ${this.nextSubmitMin} more minute(s) before you can submit (50% rule).`);
          return;
      }

      const submitData = {
          attemptId: this.activeAttemptId,
          answers: answers
      };

      this.isLoading = true;
      this.examService.submitQcm(submitData).pipe(
          catchError(err => {
              console.error(err);
              alert('Failed to submit QCM: ' + (err.error?.message || err.message));
              this.isLoading = false;
              return of(null);
          })
      ).subscribe(grade => {
          if (grade) {
              alert(`QCM submitted! Your score: ${grade.score}/20`);
              this.terminateExam(false);
              this.loadGrades();
              this.loadExams();
              this.loadAttempts();
              this.loadDashboardStats(); // 🔄 Refresh GPA widgets
              this.loadAverage();        // 🔄 Refresh average
              this.loadBadge();          // 🔄 Update Badge
              this.loadGradeEvolution(); // 🔄 Update Chart
          }
          this.isLoading = false;
      });
  }
  
  requestRetry(attemptId: number) {
    this.isLoading = true;
    this.examService.retryRequest(attemptId).pipe(
      catchError(err => {
        console.error(err);
        this.isLoading = false;
        return of(null);
      })
    ).subscribe(res => {
      if (res) {
        alert('Retry requested successfully! Please wait for professor approval.');
        this.isBlocked = false;
        this.activeAttemptId = null;
        this.loadAttempts();
        this.loadExams();
      }
      this.isLoading = false;
    });
  }

  openReclamationModal(gradeId: number) {
    this.isEditMode = false;
    this.editingReclamationRef = null;
    this.reclamationForm.gradeId = gradeId;
    this.reclamationForm.description = '';
    this.showReclamationModal = true;
  }

  openEditReclamationModal(rec: any) {
    this.isEditMode = true;
    this.editingReclamationRef = rec;
    this.reclamationForm.gradeId = rec.grade ? rec.grade.idGrade : null;
    this.reclamationForm.description = rec.description;
    this.showReclamationModal = true;
  }
  
  closeReclamationModal() {
    this.showReclamationModal = false;
  }
  
  submitReclamation() {
    if (!this.reclamationForm.description || !this.reclamationForm.gradeId) return;
    
    this.isLoading = true;

    if (this.isEditMode && this.editingReclamationRef) {
        const updatedReclamation = {
            ...this.editingReclamationRef,
            description: this.reclamationForm.description
        };
        this.examService.updateReclamation(updatedReclamation).pipe(
            catchError(err => { console.error(err); this.isLoading = false; return of(null); })
        ).subscribe(res => {
            if (res) { alert('Reclamation updated successfully'); this.closeReclamationModal(); this.loadReclamations(); }
            this.isLoading = false;
        });
        return;
    }

    const selectedGrade = this.grades.find((g: any) => g.idGrade === this.reclamationForm.gradeId);

    if (!selectedGrade) {
        alert('Grade not found.'); this.isLoading = false; return;
    }
    if (!selectedGrade.teacher) {
        alert('Cannot submit reclamation: no teacher assigned to this grade.');
        this.isLoading = false; return;
    }

    const reclamation = {
        description: this.reclamationForm.description,
        grade: { idGrade: this.reclamationForm.gradeId },
        student: { id: this.studentId },
        teacher: { id: selectedGrade.teacher.id } 
    };

    this.examService.addReclamation(reclamation).pipe(
        catchError(err => { console.error(err); this.isLoading = false; return of(null); })
    ).subscribe(res => {
        if (res) { alert('Reclamation submitted successfully'); this.closeReclamationModal(); this.loadReclamations(); }
        this.isLoading = false;
    });
  }

  deleteReclamation(idReclamation: number) {
    if (confirm('Are you sure you want to delete this reclamation?')) {
      this.isLoading = true;
      this.examService.removeReclamation(idReclamation).pipe(
        catchError(err => {
          console.error(err);
          this.isLoading = false;
          return of(null);
        })
      ).subscribe(() => {
        alert('Reclamation deleted successfully');
        this.loadReclamations();
      });
    }
  }
}
