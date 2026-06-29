import { Component, OnInit } from '@angular/core';
import { ExamService } from './exam.service';
import { AuthService } from '../../services/auth.service';
import { catchError } from 'rxjs/operators';
import { of, Observable } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-teacher-dashboard',
  templateUrl: './teacher-dashboard.component.html',
  styleUrls: ['./teacher-dashboard.component.css'],
  standalone: false
})
export class TeacherDashboardComponent implements OnInit {
  teacherId: number = 0; // Set dynamically from JWT
  activeTab: any = 'myExams'; // myExams, grades, reclamations, retryRequests
  
  classes: any[] = [];
  courses: any[] = [];
  teacherExams: any[] = [];
  pendingReclamations: any[] = [];
  resolvedReclamations: any[] = [];
  allAttempts: any[] = [];
  fraudStudents: any[] = [];
  dashboardStats: any = null;
  selectedGlobalClassId: number | 'ALL' = 'ALL';
  atRiskStudents: any[] = [];
  isAnalyzingRisk = false;
  
  // Grading Matrix
  selectedClassStudents: any[] = [];
  gradingExamId: number | null = null;
  selectedExamType: string = '';
  
  isLoading = false;
  
  // Create / Edit Exam Modal
  showExamModal = false;
  isEditExamMode = false;
  editingExamId: number | null = null;
  
  examForm: any = {
    title: '',
    startedAt: '',
    finishedAt: '',
    duration: 60,
    examType: 'WRITTEN',
    coefficient: 1,
    classId: null,
    courseId: null,
    pdfFile: null as File | null,
    pdfPreview: ''
  };
  
  // Reclamation handle modal
  showReclamationModal = false;
  handleForm: any = {
    reclamationId: null as number | null,
    status: 'ACCEPTED',
    comment: '',
    updatedScore: 0
  };

  // Student Answer Modal
  showAnswerModal = false;
  selectedStudentAnswer: any = null;

  // Stats form
  statsExamId: number | null = null;

  // Toast Notification State
  showToast = false;
  toastTitle = '';
  toastMessage = '';
  toastType: 'success' | 'error' | 'warning' | 'info' = 'success';
  private toastTimeout: any;

  displayToast(title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
    this.toastTitle = title;
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;

    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      this.closeToast();
    }, 4000); // 4 seconds
  }

  closeToast() {
    this.showToast = false;
  }

  // QCM Builder
  selectedExamForQcm: any = null;
  qcmQuestions: any[] = [];
  newQuestion: any = {
    questionText: '',
    points: 1,
    choices: [
      { choiceText: '', isCorrect: false },
      { choiceText: '', isCorrect: false }
    ]
  };

  constructor(
    private examService: ExamService,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit() {
    // Resolve teacher ID from JWT
    const userId = this.authService.getCurrentUserNumericId();
    this.teacherId = userId ?? 0;

    if (!this.teacherId) {
      console.warn('TeacherDashboard: Could not resolve teacher ID from JWT. Check that the token contains userId or id claim.');
    }

    this.route.queryParams.subscribe(params => {
      const tab = params['tab'];
      if (tab) {
        if (tab === 'classes' || tab === 'createExam') {
          this.activeTab = 'myExams';
        } else if (tab === 'gradeStudents') {
          this.activeTab = 'grades';
        } else {
          this.activeTab = tab;
        }
      } else {
        this.activeTab = 'myExams';
      }
    });

    this.loadDashboardStats();
    this.loadTeacherExams();
    this.loadTeacherClasses();
    this.loadReclamations();
    this.loadAllAttempts();
    this.loadFraudStudents();
    this.loadTeacherCourses();
  }

  onGlobalClassChange() {
    console.log('Class Changed to:', this.selectedGlobalClassId);
    this.loadDashboardStats();
    this.loadTeacherExams();
    this.loadReclamations();
    this.loadFraudStudents();
    this.loadAllAttempts();
    if (this.selectedGlobalClassId !== 'ALL') {
      this.loadAtRiskStudents(this.selectedGlobalClassId as number);
    } else {
      this.atRiskStudents = [];
    }
  }

  loadAtRiskStudents(classId: number) {
    this.isAnalyzingRisk = true;
    this.examService.getAtRiskStudents(classId).subscribe({
      next: (data) => {
        this.atRiskStudents = data;
        this.isAnalyzingRisk = false;
      },
      error: (err: any) => {
        console.error('Error loading at risk students', err);
        this.isAnalyzingRisk = false;
      }
    });
  }

  loadDashboardStats() {
    const obs = this.selectedGlobalClassId === 'ALL'
      ? this.examService.getTeacherDashboard(this.teacherId)
      : this.examService.getTeacherDashboardByClass(this.teacherId, this.selectedGlobalClassId as number);

    obs.pipe(
      catchError(err => { 
        console.error('Error loading teacher dashboard stats:', err); 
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
   * OR an existing string into a proper ISO string ("YYYY-MM-DDTHH:mm:ss").
   * Returns an empty string if the input is null/undefined.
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

  private formatDateForInput(date: any): string {
    const d = this.convertDate(date);
    if (!d || !(d instanceof Date)) return '';
    
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  getMinDateTime(): string {
    const now = new Date();
    // Offset for local timezone
    const offset = now.getTimezoneOffset() * 60000;
    const localISOTime = new Date(now.getTime() - offset).toISOString().substring(0, 16);
    return localISOTime;
  }

  setTab(tab: any) {
    this.activeTab = tab;
  }

  loadTeacherClasses() {
    this.isLoading = true;
    this.examService.getTeacherClasses(this.teacherId).pipe(
      catchError(err => {
        console.error(err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.classes = this.normalizeArray(data);
      this.isLoading = false;
    });
  }
  
  onClassSelect(classId: number) {
    if (!classId) return;
    this.isLoading = true;
    this.examService.getClassStudents(classId).pipe(
      catchError(err => {
        console.error(err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.selectedClassStudents = this.normalizeArray(data);
      this.isLoading = false;
    });
  }

  loadTeacherExams() {
    this.isLoading = true;
    const obs = this.selectedGlobalClassId === 'ALL' 
      ? this.examService.getExamsByTeacher(this.teacherId)
      : this.examService.getExamsByTeacherAndClass(this.teacherId, this.selectedGlobalClassId as number);

    obs.pipe(
      catchError(err => {
        console.error(err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.teacherExams = this.normalizeExamDates(this.normalizeArray(data));
      this.isLoading = false;
    });
  }

  loadTeacherCourses() {
    this.examService.getTeacherCourses(this.teacherId).pipe(
      catchError(err => { console.error(err); return of([]); })
    ).subscribe((data: any) => {
      this.courses = this.normalizeArray(data);
    });
  }

  onModalClassChange() {
    if (!this.examForm.classId) {
      this.courses = [];
      return;
    }
    this.isLoading = true;
    this.examService.getTeacherCoursesByClass(this.teacherId, this.examForm.classId).pipe(
      catchError(err => {
        console.error('Error loading courses for class:', err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.courses = this.normalizeArray(data);
      this.isLoading = false;
      // If the currently selected course is not in the new list, reset it
      if (this.examForm.courseId && !this.courses.find(c => c.id === this.examForm.courseId)) {
        this.examForm.courseId = null;
      }
      this.onCourseChange();
    });
  }

  onCourseChange() {
    const selectedCourse = this.courses.find(c => c.id === this.examForm.courseId);
    if (selectedCourse && selectedCourse.coefficient) {
      this.examForm.coefficient = selectedCourse.coefficient;
    } else {
      this.examForm.coefficient = 1.0;
    }
  }

  loadFraudStudents() {
    this.isLoading = true;
    const obs = this.selectedGlobalClassId === 'ALL'
      ? this.examService.getTeacherFrauds(this.teacherId)
      : this.examService.getTeacherFraudsByClass(this.teacherId, this.selectedGlobalClassId as number);

    obs.pipe(
      catchError(err => {
        console.error(err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.fraudStudents = this.normalizeArray(data).map((f: any) => ({
        ...f,
        dateOfFraud: this.convertDate(f.dateOfFraud)
      }));
      this.isLoading = false;
    });
  }

  openCreateExamModal() {
    this.isEditExamMode = false;
    this.editingExamId = null;
    this.examForm = { 
      title: '', 
      startedAt: '', 
      finishedAt: '', 
      duration: 60, 
      examType: 'WRITTEN', 
      coefficient: 1, 
      classId: null,
      courseId: null,
      pdfFile: null,
      pdfPreview: ''
    };
    this.showExamModal = true;
  }

  openEditExamModal(exam: any) {
    this.isEditExamMode = true;
    this.editingExamId = exam.idExam;
    this.examForm = {
      title: exam.title,
      startedAt:  this.formatDateForInput(exam.startedAt),
      finishedAt: this.formatDateForInput(exam.finishedAt),
      duration: exam.duration,
      examType: exam.examType,
      coefficient: exam.coefficient,
      classId: exam.schoolClassId,
      courseId: exam.course ? exam.course.id : null,
      pdfFile: null,
      pdfPreview: exam.pdfPath ? 'Current Subject' : ''
    };
    this.showExamModal = true;
    this.onModalClassChange();
  }
  
  closeExamModal() {
    this.showExamModal = false;
  }

  submitExam() {
    if (!this.examForm.title) { alert('Please enter an exam title.'); return; }
    if (!this.examForm.classId) { alert('Please select a class.'); return; }
    if (!this.examForm.startedAt) { alert('Please enter a start time.'); return; }
    
    let startD = this.examForm.startedAt;
    if (startD && startD.length === 16) startD += ':00';
    let endD = this.examForm.finishedAt;
    if (endD && endD.length === 16) endD += ':00';

    const now = new Date();
    const startVal = new Date(startD);
    const endVal = endD ? new Date(endD) : null;

    if (startVal < now && !this.isEditExamMode) {
      alert('The exam start time cannot be in the past.');
      return;
    }

    if (endVal && endVal < startVal) {
      alert('The deadline (finish time) must be after the start time.');
      return;
    }

    this.isLoading = true;
    const examPayload = {
      idExam: this.isEditExamMode ? this.editingExamId : undefined,
      title: this.examForm.title,
      startedAt: startD,
      finishedAt: endD,
      duration: this.examForm.duration,
      examType: this.examForm.examType
    };
    
    if (this.isEditExamMode) {
      this.examService.updateExam(examPayload).pipe(catchError(this.handleExamError.bind(this))).subscribe((res: any) => {
        if (res) {
          alert('Exam updated successfully');
          if (this.examForm.pdfFile) {
            this.handlePdfUpload(this.editingExamId!);
          }
          this.closeExamModal();
          this.loadTeacherExams();
        }
        this.isLoading = false;
      });
    } else {
      this.examService.addToClass(this.teacherId, this.examForm.classId, this.examForm.courseId, examPayload).pipe(catchError(this.handleExamError.bind(this))).subscribe((res: any) => {
        if (res) {
          alert('Exam created successfully');
          if (this.examForm.pdfFile && res.idExam) {
            this.handlePdfUpload(res.idExam);
          }
          this.closeExamModal();
          this.loadTeacherExams();
        }
        this.isLoading = false;
      });
    }
  }

  onModalFileChange(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        alert('Only PDF files are allowed.');
        return;
      }
      this.examForm.pdfFile = file;
      this.examForm.pdfPreview = file.name;
    }
  }

  private handlePdfUpload(examId: number) {
    this.examService.uploadPdf(examId, this.teacherId, this.examForm.pdfFile).subscribe({
      next: () => {
        this.loadTeacherExams();
      },
      error: (err: any) => {
        console.error('PDF upload failed', err);
        alert('Exam created but PDF upload failed.');
      }
    });
  }

  private handleExamError(err: any) {
    console.error(err);
    alert('Failed to process exam. Error: ' + (err.error?.message || err.message));
    this.isLoading = false;
    return of(null);
  }

  deleteExam(id: number) {
    if (confirm('Are you sure you want to delete this exam?')) {
      this.isLoading = true;
      this.examService.removeExam(id).pipe(catchError(this.handleExamError.bind(this))).subscribe(() => {
        alert('Exam deleted successfully');
        this.loadTeacherExams();
      });
    }
  }

  finishExam(id: number) {
    if (confirm('Are you sure you want to mark this exam as finished? This will block any new attempts.')) {
      this.isLoading = true;
      this.examService.finishExam(id).pipe(catchError(this.handleExamError.bind(this))).subscribe(() => {
        alert('Exam marked as finished');
        this.loadTeacherExams();
      });
    }
  }

  reopenExam(id: number) {
    if (confirm('Are you sure you want to reopen this exam? This will allow new student attempts.')) {
      this.isLoading = true;
      this.examService.reopenExam(id).pipe(catchError(this.handleExamError.bind(this))).subscribe(() => {
        alert('Exam reopened successfully');
        this.loadTeacherExams();
      });
    }
  }

  onFileSelected(event: any, examId: number) {
    const file: File = event.target.files[0];
    if (file) {
      this.isLoading = true;
      this.examService.uploadPdf(examId, this.teacherId, file).pipe(
        catchError(err => {
          console.error(err);
          alert('Upload failed: ' + (err.error?.message || err.message));
          this.isLoading = false;
          return of(null);
        })
      ).subscribe((res: any) => {
        if (res) {
          alert('PDF subject uploaded successfully!');
          this.loadTeacherExams();
        }
        this.isLoading = false;
      });
    }
  }

  onCorrectionSelected(event: any, examId: number) {
    const file: File = event.target.files[0];
    if (file) {
      this.isLoading = true;
      this.examService.uploadCorrection(examId, this.teacherId, file).pipe(
        catchError(err => {
          console.error(err);
          alert('Upload failed: ' + (err.error?.message || err.message));
          this.isLoading = false;
          return of(null);
        })
      ).subscribe((res: any) => {
        if (res) {
          alert('Correction PDF uploaded successfully!');
          this.loadTeacherExams();
        }
        this.isLoading = false;
      });
    }
  }

  onExamSelectForGrades(examId: number) {
    if (!examId) return;
    this.gradingExamId = examId;
    const selectedExam = this.teacherExams.find(e => e.idExam === examId);
    this.selectedExamType = selectedExam ? selectedExam.examType : '';
    if (selectedExam && selectedExam.schoolClassId) {
      this.isLoading = true;
      this.examService.getClassStudents(selectedExam.schoolClassId).pipe(
        catchError(err => {
          console.error(err);
          return of([]);
        })
      ).subscribe((data: any) => {
        const students = this.normalizeArray(data);
        
        // Fetch existing grades
        this.examService.getGradesByExam(examId).pipe(
          catchError(err => {
            console.error(err);
            return of([]);
          })
        ).subscribe((gradesData: any) => {
          const grades = this.normalizeArray(gradesData);
          
          // Fetch attempts to get written answers
          this.examService.getExamAttempts(examId).pipe(
            catchError(err => {
              console.error(err);
              return of([]);
            })
          ).subscribe((attemptsData: any[]) => {
            const attempts = this.normalizeArray(attemptsData);

            this.selectedClassStudents = students.map((s: any) => {
              const existingGrade = grades.find((g: any) => g.student && g.student.id === s.id);
              const studentAttempt = attempts.find((a: any) => a.studentId === s.id);
              
              // Normalize attempt dates if present
              const normalizedAttempt = studentAttempt ? {
                ...studentAttempt,
                startTime: this.convertDate(studentAttempt.startTime),
                endTime: this.convertDate(studentAttempt.endTime)
              } : null;

              return { 
                ...s, 
                scoreInput: existingGrade ? existingGrade.score : null,
                existingGradeId: existingGrade ? existingGrade.idGrade : null,
                writtenAnswer: normalizedAttempt ? normalizedAttempt.writtenAnswer : null,
                attempt: normalizedAttempt
              };
            });
            this.isLoading = false;
          });
        });
      });
    }
  }

  assignIndividualGrade(studentId: number, score: number | null) {
    if (!this.gradingExamId || !studentId || score === null) {
      this.displayToast('Error', 'Missing score or exam info.', 'error');
      return;
    }
    
    this.isLoading = true;
    this.examService.assignGrade(
      this.teacherId, 
      this.gradingExamId, 
      studentId, 
      score
    ).pipe(
      catchError(err => {
        console.error(err);
        this.displayToast('Failed', 'Failed to assign grade', 'error');
        this.isLoading = false;
        return of(null);
      })
    ).subscribe((res: any) => {
      if (res) {
        this.displayToast('Success', 'Grade successfully assigned to this student!', 'success');
        // Refresh the grades to get the updated ID
        if (this.gradingExamId) {
          this.onExamSelectForGrades(this.gradingExamId);
        }
      }
      this.isLoading = false;
    });
  }

  deleteGrade(student: any) {
    if (!student.existingGradeId) return;
    if (confirm('Are you sure you want to delete this grade?')) {
      this.isLoading = true;
      this.examService.removeGrade(student.existingGradeId).pipe(
        catchError(err => {
          console.error(err);
          this.displayToast('Error', 'Failed to delete grade', 'error');
          this.isLoading = false;
          return of(null);
        })
      ).subscribe(() => {
        this.displayToast('Deleted', 'Grade removed successfully!', 'success');
        student.scoreInput = null;
        student.existingGradeId = null;
        this.isLoading = false;
      });
    }
  }

  loadReclamations() {
    this.isLoading = true;

    const normalizeRec = (rec: any) => ({
      ...rec,
      submittedAt: this.convertDate(rec.submittedAt),
      resolvedAt:  this.convertDate(rec.resolvedAt)
    });

    // Fetch Pending Reclamations
    const pendingObs = this.selectedGlobalClassId === 'ALL'
      ? this.examService.getPendingReclamations(this.teacherId)
      : this.examService.getPendingReclamationsByClass(this.teacherId, this.selectedGlobalClassId as number);

    pendingObs.pipe(
      catchError(err => {
        console.error('Error loading pending reclamations', err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.pendingReclamations = this.normalizeArray(data).map(normalizeRec);
      this.isLoading = false;
    });

    // Fetch All/Resolved (depending on what you need) - generally we might fetch all and then split, 
    // but the original code had separate calls for pending and resolved.
    // Fixed: Current backend endpoints for resolved don't have a specific class filter yet in the plan, 
    // but we can filter the teacher's full list or use the general teacher endpoint.
    this.examService.getResolvedReclamations(this.teacherId).pipe(
      catchError(err => {
        console.error('Error loading resolved reclamations', err);
        return of([]);
      })
    ).subscribe((data: any) => {
      let resolved = this.normalizeArray(data).map(normalizeRec);
      if (this.selectedGlobalClassId !== 'ALL') {
        resolved = resolved.filter(r => r.grade?.exam?.schoolClassId === this.selectedGlobalClassId);
      }
      this.resolvedReclamations = resolved;
    });
  }

  loadAllAttempts() {
    this.isLoading = true;
    const obs = this.selectedGlobalClassId === 'ALL'
      ? this.examService.retrieveAllAttempts()
      : this.examService.getTeacherRetriesByClass(this.teacherId, this.selectedGlobalClassId as number);

    obs.pipe(
      catchError(err => {
        console.error(err);
        return of([]);
      })
    ).subscribe((data: any) => {
      this.allAttempts = this.normalizeArray(data).map(a => ({
        ...a,
        startTime: this.convertDate(a.startTime),
        endTime: this.convertDate(a.endTime),
        exam: a.exam ? {
          ...a.exam,
          startedAt: this.convertDate(a.exam.startedAt),
          finishedAt: this.convertDate(a.exam.finishedAt)
        } : null
      }));
      this.isLoading = false;
    });
  }

  get pendingRetryRequests() {
    return this.allAttempts.filter(a => a.status === 'NEED_PROF_PERMISSION');
  }

  approveRetry(attemptId: number, approved: boolean) {
    this.isLoading = true;
    this.examService.retryApprove(attemptId, this.teacherId, approved).pipe(
      catchError(err => {
        console.error(err);
        this.displayToast('Error', 'Failed to process retry request', 'error');
        this.isLoading = false;
        return of(null);
      })
    ).subscribe((res: any) => {
      if (res) {
        this.displayToast('Success', approved ? 'Retry approved!' : 'Retry rejected.', 'success');
        this.loadAllAttempts();
      }
      this.isLoading = false;
    });
  }

  deleteAttempt(id: number) {
    if (confirm('Are you sure you want to permanently delete this attempt? This action cannot be undone.')) {
      this.isLoading = true;
      this.examService.deleteAttempt(id).pipe(
        catchError(err => {
          console.error(err);
          this.displayToast('Error', 'Failed to delete attempt', 'error');
          this.isLoading = false;
          return of(null);
        })
      ).subscribe(() => {
        this.displayToast('Deleted', 'Attempt deleted successfully', 'success');
        this.loadAllAttempts();
        this.loadFraudStudents();
      });
    }
  }

  reopenAttempt(id: number) {
    if (confirm('Are you sure you want to unblock/reopen this attempt? The student will be able to resume.')) {
      this.isLoading = true;
      this.examService.reopenAttempt(id, this.teacherId).pipe(
        catchError(err => {
          console.error(err);
          this.displayToast('Error', 'Failed to reopen attempt', 'error');
          this.isLoading = false;
          return of(null);
        })
      ).subscribe(() => {
        this.displayToast('Success', 'Attempt reopened. Student can now resume the exam.', 'success');
        this.loadAllAttempts();
        this.loadFraudStudents();
      });
    }
  }

  openHandleReclamation(rec: any) {
    this.handleForm.reclamationId = rec.idReclamation;
    this.handleForm.status = 'ACCEPTED';
    this.handleForm.comment = '';
    this.handleForm.updatedScore = rec.grade?.score || 0;
    this.showReclamationModal = true;
  }

  closeReclamationModal() {
    this.showReclamationModal = false;
  }

  openAnswerModal(student: any) {
    this.selectedStudentAnswer = student;
    this.showAnswerModal = true;
  }

  closeAnswerModal() {
    this.showAnswerModal = false;
    this.selectedStudentAnswer = null;
  }

  reclamationTab: 'pending' | 'resolved' = 'pending';

  setReclamationTab(tab: 'pending' | 'resolved') {
    this.reclamationTab = tab;
  }

  handleReclamation() {
    if (!this.handleForm.reclamationId) return;
    
    this.isLoading = true;
    this.examService.handleReclamation(
      this.handleForm.reclamationId,
      this.teacherId,
      this.handleForm.status,
      this.handleForm.comment,
      this.handleForm.updatedScore
    ).pipe(
      catchError(err => {
        console.error(err);
        this.displayToast('Error', 'Failed to handle reclamation', 'error');
        this.isLoading = false;
        return of(null);
      })
    ).subscribe((res: any) => {
      if (res) {
        this.displayToast('Handled', 'Reclamation handled successfully', 'success');
        this.closeReclamationModal();
        this.loadReclamations();
      }
      this.isLoading = false;
    });
  }

  downloadClassTranscripts() {
    this.isLoading = true;
    this.examService.getClassTranscriptsPdf(this.teacherId).pipe(
      catchError(err => {
        this.displayToast('Erreur', 'Erreur lors de la génération des relevés.', 'error');
        this.isLoading = false;
        return of(null);
      })
    ).subscribe(blob => {
      if (blob) {
        const url  = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href     = url;
        link.download = `releves_classe_prof_${this.teacherId}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
      }
      this.isLoading = false;
    });
  }

  // ============ QCM BUILDER ============
  openQcmBuilder(exam: any) {
    this.selectedExamForQcm = exam;
    this.activeTab = 'qcmBuilder';
    this.loadQcmQuestions(exam.idExam);
  }

  loadQcmQuestions(examId: number) {
    this.isLoading = true;
    this.examService.getQcmQuestionsTeacher(examId).subscribe(data => {
      this.qcmQuestions = this.normalizeArray(data);
      this.isLoading = false;
    });
  }

  addChoice() {
    this.newQuestion.choices.push({ choiceText: '', isCorrect: false });
  }

  saveQuestion() {
    // 1. Basic Validation
    if (!this.newQuestion.questionText || !this.newQuestion.questionText.trim()) {
      alert('Please enter a question title.');
      return;
    }
    
    if (!this.selectedExamForQcm) return;

    // 2. Choices Validation
    if (!this.newQuestion.choices || this.newQuestion.choices.length < 2) {
      alert('A QCM question must have at least 2 choices.');
      return;
    }

    const hasEmptyChoice = this.newQuestion.choices.some((c: any) => !c.choiceText || !c.choiceText.trim());
    if (hasEmptyChoice) {
      alert('All choice options must have text. Please fill them or remove empty ones.');
      return;
    }

    const hasCorrectAnswer = this.newQuestion.choices.some((c: any) => c.isCorrect);
    if (!hasCorrectAnswer) {
      alert('Please mark at least one choice as the Correct answer.');
      return;
    }
    
    this.isLoading = true;
    this.examService.createQcmQuestion(this.selectedExamForQcm.idExam, this.newQuestion)
      .subscribe({
        next: () => {
          alert('Question saved successfully!');
          this.loadQcmQuestions(this.selectedExamForQcm.idExam);
          this.resetNewQuestion();
          this.isLoading = false;
        },
        error: (err: any) => {
          console.error(err);
          alert('Failed to save question: ' + (err.error?.message || 'Server error'));
          this.isLoading = false;
        }
      });
  }

  deleteQuestion(id: number) {
    if (confirm('Delete this question?')) {
      this.examService.deleteQcmQuestion(id).subscribe(() => {
        this.loadQcmQuestions(this.selectedExamForQcm.idExam);
      });
    }
  }

  resetNewQuestion() {
    this.newQuestion = {
      questionText: '',
      points: 1,
      choices: [
        { choiceText: '', isCorrect: false },
        { choiceText: '', isCorrect: false }
      ]
    };
  }

  getAttendancePdfUrl(examId: number): string {
    return this.examService.getAttendancePdf(examId);
  }
}
