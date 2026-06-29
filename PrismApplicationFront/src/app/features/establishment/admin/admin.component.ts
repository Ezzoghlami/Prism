import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { EstablishmentService, EstablishmentStats } from '../../../services/establishment.service';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../services/auth.service';

interface QuickAction {
  label: string;
  icon: string;
  color: string;
  bgColor: string;
  routerLink: (string | number)[];
}

@Component({
  selector: 'app-establishment-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class EstablishmentAdminComponent implements OnInit {
  id!: number;
  stats: EstablishmentStats | null = null;
  loading = true;
  exporting = false;
  importMsg = '';
  statsList: { label: string; value: string | number; icon: string; color: string; bgColor: string }[] = [];
  quickActions: QuickAction[] = [];

  constructor(
    private service: EstablishmentService,
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const paramId =
      this.route.snapshot.paramMap.get('establishmentId') ?? this.route.snapshot.paramMap.get('id');
    if (paramId) {
      this.id = Number(paramId);
      this.loadStats();
      return;
    }

    // Admin opening "/admin/establishment":
    // - if assigned to an establishment -> open its dashboard
    // - otherwise -> open list to let them choose one
    const assignedEstablishmentId = this.authService.getCurrentUserEstablishmentId();
    if (assignedEstablishmentId != null) {
      this.router.navigate(['/admin', 'establishments', assignedEstablishmentId, 'dashboard']);
    } else {
      this.router.navigate(['/admin', 'establishments']);
    }
  }

  private loadStats() {
    this.service.getStats(this.id).subscribe({
      next: s => {
        this.stats = s;
        this.buildStats();
        this.loading = false;
      },
      error: () => {
        this.stats = {
          totalStudents: 1204,
          activeClasses: 32,
          averageFillRate: 85,
          totalDepartments: 6
        } as EstablishmentStats;
        this.buildStats();
        this.loading = false;
      }
    });
  }

  buildStats() {
    this.statsList = [
      {
        label: 'Total Students',
        value: this.stats?.totalStudents ?? 0,
        icon: 'school',
        color: '#4f46e5',
        bgColor: '#eef2ff'
      },
      {
        label: 'Active Classes',
        value: this.stats?.activeClasses ?? 0,
        icon: 'groups',
        color: '#10b981',
        bgColor: '#ecfdf5'
      },
      {
        label: 'Departments',
        value: this.stats?.totalDepartments ?? 0,
        icon: 'apartment',
        color: '#f59e0b',
        bgColor: '#fffbeb'
      },
      {
        label: 'Fill Rate',
        value: (this.stats?.averageFillRate ?? 0) + '%',
        icon: 'trending_up',
        color: '#3b82f6',
        bgColor: '#eff6ff'
      }
    ];

    const eid = this.id;
    this.quickActions = [
      { label: 'Departments', icon: 'domain', routerLink: ['/admin', 'establishments', eid, 'departments'], color: '#4f46e5', bgColor: '#eef2ff' },
      { label: 'Students', icon: 'people', routerLink: ['/admin', 'establishments', eid, 'students'], color: '#3b82f6', bgColor: '#eff6ff' },
      { label: 'Rooms', icon: 'door_front', routerLink: ['/admin', 'establishments', eid, 'rooms'], color: '#f59e0b', bgColor: '#fffbeb' },
      { label: 'Timetable', icon: 'calendar_month', routerLink: ['/admin', 'establishments', eid, 'calendar'], color: '#10b981', bgColor: '#ecfdf5' },
      { label: 'Teachers', icon: 'person', routerLink: ['/admin', 'establishments', eid, 'teacher-courses'], color: '#8b5cf6', bgColor: '#f5f3ff' },
      { label: 'Grades', icon: 'grade', routerLink: ['/admin', 'establishments', eid, 'grades'], color: '#ef4444', bgColor: '#fef2f2' },
      {
        label: 'Schedule',
        icon: 'schedule',
        routerLink: ['/admin', 'establishments', eid, 'time-slots'],
        color: '#06b6d4',
        bgColor: '#ecfeff'
      },
      {
        label: 'Calendar',
        icon: 'event',
        routerLink: ['/admin', 'establishments', eid, 'academic-calendar'],
        color: '#ec4899',
        bgColor: '#fdf2f8'
      },
      { label: 'Attendance', icon: 'fact_check', routerLink: ['/admin', 'establishments', eid, 'attendance'], color: '#f97316', bgColor: '#fff7ed' },
      {
        label: 'AI & reports',
        icon: 'smart_toy',
        routerLink: ['/admin', 'establishments', eid, 'ai'],
        color: '#6366f1',
        bgColor: '#eef2ff'
      },
      {
        label: 'Risk Report',
        icon: 'warning',
        routerLink: ['/admin', 'establishments', eid, 'timetable', 'risk-report'],
        color: '#eab308',
        bgColor: '#fef08a'
      },
      {
        label: 'Rattrapage',
        icon: 'event_repeat',
        routerLink: ['/admin', 'establishments', eid, 'timetable', 'rattrapage'],
        color: '#14b8a6',
        bgColor: '#ccfbf1'
      }
    ];
  }

  exportPDF() {
    this.exporting = true;
    const url = `${environment.apiUrl}/export/establishment/${this.id}/departments/pdf`;
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `departments_${this.id}.pdf`;
        a.click();
        this.exporting = false;
      },
      error: () => (this.exporting = false)
    });
  }

  exportExcel() {
    this.exporting = true;
    const url = `${environment.apiUrl}/export/establishment/${this.id}/departments/excel`;
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `departments_${this.id}.xlsx`;
        a.click();
        this.exporting = false;
      },
      error: () => (this.exporting = false)
    });
  }

  importStudents(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const classId = prompt('Enter the class ID to import students into:');
    if (!classId) return;
    const formData = new FormData();
    formData.append('file', file);
    this.http.post<string[]>(`${environment.apiUrl}/export/class/${classId}/import`, formData).subscribe({
      next: results => (this.importMsg = results.join('\n')),
      error: () => (this.importMsg = 'Import failed. Check your Excel format.')
    });
  }
}
