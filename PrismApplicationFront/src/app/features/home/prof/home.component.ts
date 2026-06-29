import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { ExamService } from '../../exams/exam.service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-home-prof',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeProfComponent implements OnInit {
  kpis = [
    { label: 'Active Classes',     value: '0', icon: 'award',    color: 'indigo' },
    { label: 'Active Assignments', value: '0', icon: 'layers',   color: 'emerald' },
    { label: 'Exams Scheduled',    value: '0', icon: 'calendar', color: 'rose' },
    { label: 'Pending Gradings',   value: '0', icon: 'users',    color: 'amber' }
  ];

  services = [
    { title: 'Course Instructor', desc: 'Deliver lectures, upload materials, and manage your curricula.',    icon: 'book',     link: '/prof/courses' },
    { title: 'Academic Evaluation', desc: 'Design exams, grade assignments, and monitor student success.',   icon: 'award',    link: '/prof/exams' },
    { title: 'Resource Library',   desc: 'Access advanced research and educational teaching tools.',        icon: 'layers',   link: '/prof/store' },
    { title: 'Mentorship Portal',  desc: 'Supervise student internships and provide professional guidance.', icon: 'home',     link: '/prof/internship/demandes' },
    { title: 'Department Hub',     desc: 'Collaborate with colleagues and stay updated on campus events.',   icon: 'calendar', link: '/prof/establishment' },
    { title: 'Administrative',    desc: 'Information regarding your department and institutional role.',   icon: 'users',    link: '/prof/establishment' }
  ];

  userName = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private examService: ExamService
  ) {}

  ngOnInit(): void {
    const session = this.authService.getUserSession();
    this.userName = session?.prenom || 'Professor';
    this.loadStats();
  }

  private loadStats(): void {
    const teacherId = this.authService.getCurrentUserNumericId();
    if (!teacherId) {
      return;
    }

    this.loading = true;

    forkJoin({
      dashboard: this.examService.getTeacherDashboard(teacherId).pipe(
        catchError((err) => {
          console.error('Teacher home: dashboard load failed', err);
          return of(null);
        })
      ),
      courses: this.examService.getTeacherCourses(teacherId).pipe(
        catchError((err) => {
          console.error('Teacher home: courses load failed', err);
          return of([]);
        })
      ),
      pendingReclamations: this.examService.getPendingReclamations(teacherId).pipe(
        catchError((err) => {
          console.error('Teacher home: pending reclamations load failed', err);
          return of([]);
        })
      )
    }).subscribe({
      next: ({ dashboard, courses, pendingReclamations }) => {
        const classCount = Number(dashboard?.classCount ?? 0);
        const assignmentsCount = Array.isArray(courses) ? courses.length : 0;
        const examsScheduled = Number(dashboard?.activeExams ?? 0);
        const pendingGradings = Array.isArray(pendingReclamations) ? pendingReclamations.length : 0;

        this.kpis[0].value = String(classCount);
        this.kpis[1].value = String(assignmentsCount);
        this.kpis[2].value = String(examsScheduled);
        this.kpis[3].value = String(pendingGradings);
        this.loading = false;
      },
      error: (err) => {
        console.error('Teacher home: stats aggregation failed', err);
        this.loading = false;
      }
    });
  }
}
