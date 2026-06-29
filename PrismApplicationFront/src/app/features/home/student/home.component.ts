import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { ExamService } from '../../exams/exam.service';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-home-student',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeStudentComponent implements OnInit {
  kpis = [
    { label: 'Current GPA',        value: '0/20', icon: 'award',    color: 'indigo' },
    { label: 'Completed Exams',    value: '0',    icon: 'layers',   color: 'emerald' },
    { label: 'Upcoming Exams',     value: '0',    icon: 'calendar', color: 'rose' },
    { label: 'Passed Grades',      value: '0',    icon: 'book',     color: 'amber' }
  ];

  services = [
    { title: 'My Learning Center', desc: 'Access your courses, lectures, and academic resources.',         icon: 'book',     link: '/student/courses' },
    { title: 'Examination Hub',    desc: 'Track your grades, exam schedules, and performance.',           icon: 'award',    link: '/student/exams' },
    { title: 'Academic Marketplace', desc: 'Browse and purchase books, uniforms, and resources.',         icon: 'layers',   link: '/student/store' },
    { title: 'Career & Internships', desc: 'Find placement opportunities and track your applications.',      icon: 'home',     link: '/student/internship' },
    { title: 'Student Life',       desc: 'Discover campus events, seminars, and social gatherings.',       icon: 'calendar', link: '/student/events' },
    { title: 'My Institution',     desc: 'Details about your establishment, departments, and services.',  icon: 'users',    link: '/student/establishment' }
  ];

  userName = '';
  loading = false;

  constructor(
    private authService: AuthService,
    private examService: ExamService
  ) {}

  ngOnInit(): void {
    const session = this.authService.getUserSession();
    this.userName = session?.prenom || 'Student';
    this.loadStats();
  }

  private loadStats(): void {
    const studentId = this.authService.getCurrentUserNumericId();
    if (!studentId) {
      return;
    }

    this.loading = true;

    forkJoin({
      dashboard: this.examService.getStudentDashboard(studentId).pipe(
        catchError((err) => {
          console.error('Student home: dashboard load failed', err);
          return of(null);
        })
      ),
      exams: this.examService.getStudentExams(studentId).pipe(
        catchError((err) => {
          console.error('Student home: exams load failed', err);
          return of([]);
        })
      )
    }).subscribe({
      next: ({ dashboard, exams }) => {
        const average = Number(dashboard?.average ?? 0);
        const completedExams = Number(dashboard?.completedExams ?? 0);
        const upcomingExams = Number(dashboard?.pendingExams ?? (Array.isArray(exams) ? exams.length : 0));
        const passedGrades = Number(dashboard?.passedGrades ?? 0);

        this.kpis[0].value = `${average.toFixed(2)}/20`;
        this.kpis[1].value = String(completedExams);
        this.kpis[2].value = String(upcomingExams);
        this.kpis[3].value = String(passedGrades);
        this.loading = false;
      },
      error: (err) => {
        console.error('Student home: stats aggregation failed', err);
        this.loading = false;
      }
    });
  }
}
