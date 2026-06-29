import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ExamService {
  // Use root URL for exams since controllers (/exam, /grade, /reclamation) are not under /api
  private apiUrl = environment.apiUrl.replace('/api', '');

  constructor(private http: HttpClient) { }

  // EXAMS
  retrieveAllExams(): Observable<any[]> { return this.http.get<any[]>(`${this.apiUrl}/exam/retrieveall`); }
  getExam(idExam: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/retrieve/${idExam}`); }
  addExam(exam: any): Observable<any> { return this.http.post<any>(`${this.apiUrl}/exam/add`, exam); }
  updateExam(exam: any): Observable<any> { return this.http.put<any>(`${this.apiUrl}/exam/update`, exam); }
  removeExam(idExam: number): Observable<any> { return this.http.delete<any>(`${this.apiUrl}/exam/remove/${idExam}`); }
  getExamsByEstablishment(establishmentId: number): Observable<any[]> { return this.http.get<any[]>(`${this.apiUrl}/exam/establishment/${establishmentId}`); }
  getAdminDashboard(establishmentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/admin/dashboard/${establishmentId}`); }

  addToClass(teacherId: number, classId: number, courseId: number, exam: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/exam/addToClass/${teacherId}/${classId}/${courseId}`, exam);
  }

  finishExam(examId: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/exam/${examId}/finish`, {});
  }

  reopenExam(examId: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/exam/${examId}/reopen`, {});
  }

  getStudentExams(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/student/${studentId}`); }
  getExamsByTeacher(teacherId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/teacher/${teacherId}`); }
  getExamsByTeacherAndClass(teacherId: number, classId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/teacher/${teacherId}/class/${classId}`); }
  getTeacherClasses(teacherId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/teacher-classes/${teacherId}`); }
  getClassStudents(classId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/class-students/${classId}`); }
  getTeacherCourses(teacherId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/teacher-courses/${teacherId}`); }
  getTeacherCoursesByClass(teacherId: number, classId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/teacher-courses/${teacherId}/class/${classId}`); }
  getExamStats(examId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam/stats/${examId}`); }

  uploadPdf(examId: number, teacherId: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.apiUrl}/exam/${examId}/upload-pdf/${teacherId}`, formData, { responseType: 'text' });
  }

  uploadCorrection(examId: number, teacherId: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${this.apiUrl}/exam/${examId}/upload-correction/${teacherId}`, formData, { responseType: 'text' });
  }

  getExamPdfUrl(examId: number, studentId: number): string {
    return `${this.apiUrl}/exam/${examId}/pdf/${studentId}`;
  }

  getCorrectionPdfUrl(examId: number, studentId: number): string {
    return `${this.apiUrl}/exam/${examId}/correction/${studentId}`;
  }

  /** Fetches PDF as Blob so it can be rendered as a blob: URL — bypasses X-Frame-Options completely. */
  getExamPdfBlob(examId: number, studentId: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/exam/${examId}/pdf/${studentId}`,
      { responseType: 'blob' }
    );
  }

  gradeExam(examId: number, studentId: number, teacherId: number, score: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/exam/grade/${examId}/${studentId}/${teacherId}?score=${score}`, {});
  }

  // GRADE
  retrieveAllGrades(): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/retrieveall`); }
  getGrade(idGrade: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/retrieve/${idGrade}`); }
  addGrade(grade: any): Observable<any> { return this.http.post<any>(`${this.apiUrl}/grade/add`, grade); }
  updateGrade(grade: any): Observable<any> { return this.http.put<any>(`${this.apiUrl}/grade/update`, grade); }
  removeGrade(idGrade: number): Observable<any> { return this.http.delete<any>(`${this.apiUrl}/grade/remove/${idGrade}`); }

  assignGrade(teacherId: number, examId: number, studentId: number, score: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/grade/assign/${teacherId}/${examId}/${studentId}?score=${score}`, {});
  }
  getStudentGrades(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/student/${studentId}`); }
  getGradesByExam(examId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/exam/${examId}`); }
  getTeacherGradesByClass(teacherId: number, classId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/teacher/${teacherId}/class/${classId}`); }
  getStudentAverage(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/average/${studentId}`); }
  getGradeEvolution(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/grade/evolution/${studentId}`); }
  getStudentBadge(studentId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/grade/badge/${studentId}`, { responseType: 'text' });
  }
  analyzePerformance(studentId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/grade/analyze/${studentId}`);
  }
  getAtRiskStudents(classId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/grade/risk/${classId}`);
  }

  // RECLAMATION
  retrieveAllReclamations(): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/retrieveall`); }
  getReclamation(idReclamation: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/retrieve/${idReclamation}`); }
  addReclamation(reclamation: any): Observable<any> { return this.http.post<any>(`${this.apiUrl}/reclamation/add`, reclamation); }
  updateReclamation(reclamation: any): Observable<any> { return this.http.put<any>(`${this.apiUrl}/reclamation/update`, reclamation); }
  removeReclamation(idReclamation: number): Observable<any> { return this.http.delete<any>(`${this.apiUrl}/reclamation/remove/${idReclamation}`); }

  getStudentReclamations(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/student/${studentId}`); }
  getPendingStudentReclamations(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/student/${studentId}/pending`); }
  getResolvedStudentReclamations(studentId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/student/${studentId}/resolved`); }
  getTeacherReclamations(teacherId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/teacher/${teacherId}`); }
  getTeacherReclamationsByClass(teacherId: number, classId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/teacher/${teacherId}/class/${classId}`); }
  getPendingReclamations(teacherId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/teacher/${teacherId}/pending`); }
  getPendingReclamationsByClass(teacherId: number, classId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/teacher/${teacherId}/class/${classId}/pending`); }
  getResolvedReclamations(teacherId: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/reclamation/teacher/${teacherId}/resolved`); }
  handleReclamation(reclamationId: number, teacherId: number, status: string, comment: string, updatedScore: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/reclamation/handle/${reclamationId}/${teacherId}?status=${status}&comment=${comment}&updatedScore=${updatedScore}`, {});
  }

  // EXAM ATTEMPT
  retrieveAllAttempts(): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam-attempt/retrieveall`); }
  getAttempt(idAttempt: number): Observable<any> { return this.http.get<any>(`${this.apiUrl}/exam-attempt/retrieve/${idAttempt}`); }
  startAttempt(studentId: number, examId: number): Observable<any> { return this.http.post<any>(`${this.apiUrl}/exam-attempt/start/${studentId}/${examId}`, {}); }
  submitAttempt(attemptId: number): Observable<any> { return this.http.put<any>(`${this.apiUrl}/exam-attempt/submit/${attemptId}`, {}); }
  fraudAttempt(attemptId: number): Observable<any> { return this.http.put<any>(`${this.apiUrl}/exam-attempt/fraud/${attemptId}`, {}); }
  reportTabSwitch(attemptId: number): Observable<any> { return this.http.put<any>(`${this.apiUrl}/exam-attempt/tab-switch/${attemptId}`, {}); }
  retryRequest(attemptId: number): Observable<any> { return this.http.put<any>(`${this.apiUrl}/exam-attempt/retry-request/${attemptId}`, {}); }
  retryApprove(attemptId: number, teacherId: number, approved: boolean): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/exam-attempt/retry-approve/${attemptId}/${teacherId}?approved=${approved}`, {});
  }

  deleteAttempt(attemptId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/exam-attempt/delete/${attemptId}`);
  }

  reopenAttempt(attemptId: number, teacherId: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/exam-attempt/reopen/${attemptId}/${teacherId}`, {});
  }
  getStudentAttempts(studentId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam-attempt/student/${studentId}`);
  }

  getTeacherFrauds(teacherId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam-attempt/frauds/teacher/${teacherId}`);
  }
  getTeacherFraudsByClass(teacherId: number, classId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam-attempt/frauds/teacher/${teacherId}/class/${classId}`);
  }
  getTeacherRetriesByClass(teacherId: number, classId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam-attempt/retries/teacher/${teacherId}/class/${classId}`);
  }

  // Téléchargement du relevé PDF étudiant
  getTranscriptPdf(studentId: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/transcript/transcript/${studentId}/pdf`,
      { responseType: 'blob' }
    );
  }

  // ── PROF — relevés de tous ses étudiants
  getClassTranscriptsPdf(teacherId: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/transcript/transcript/class/pdf/${teacherId}`,
      { responseType: 'blob' }
    );
  }

  getExamStatus(examId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam/${examId}/status`);
  }

  getExamAttempts(examId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/exam-attempt/exam/${examId}`);
  }

  getStudentDashboard(studentId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/grade/student/${studentId}/dashboard`);
  }

  getTeacherDashboard(teacherId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam/teacher/${teacherId}/dashboard`);
  }

  getTeacherDashboardByClass(teacherId: number, classId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/exam/teacher/${teacherId}/class/${classId}/dashboard`);
  }

  // EXAM TYPES (WRITTEN, QCM, ORAL, PRACTICAL)
  // WRITTEN
  submitWrittenAnswer(attemptId: number, answerText: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/exam-type/written/submit/${attemptId}`,
      answerText, { headers: { 'Content-Type': 'text/plain' } });
  }

  getWrittenAnswer(attemptId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/exam-type/written/answer/${attemptId}`);
  }

  // ORAL / PRACTICAL
  getAttendancePdf(examId: number): string {
    return `${this.apiUrl}/exam-type/attendance-pdf/${examId}`;
  }

  // QCM
  createQcmQuestion(examId: number, question: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/exam-type/qcm/question/${examId}`, question);
  }

  getQcmQuestionsTeacher(examId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/exam-type/qcm/questions/teacher/${examId}`);
  }

  getQcmQuestionsStudent(examId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/exam-type/qcm/questions/student/${examId}`);
  }

  submitQcm(submitData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/exam-type/qcm/submit`, submitData);
  }

  deleteQcmQuestion(questionId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/exam-type/qcm/question/${questionId}`);
  }
}
