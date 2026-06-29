import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../../services/user.service';
import { ReferenceDataService } from '../../../../services/reference-data.service';
import { AuthService } from '../../../../services/auth.service';
import { SchoolClassService } from '../../../../services/school-class.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  kpis = [
    { label: 'Total Users',          value: '...', icon: 'users',  color: 'indigo' },
    { label: 'Total Classes',        value: '...', icon: 'award',  color: 'emerald' },
    { label: 'Total Departments',    value: '...', icon: 'layers', color: 'rose' },
    { label: 'Total Establishments', value: '...',  icon: 'home',   color: 'amber' }
  ];

  services = [
    { title: 'User Management',          desc: 'Manage accounts, roles, and profiles across the system.',          icon: 'users',    link: '/admin/users' },
    { title: 'Course Management',        desc: 'Manage academic courses, materials, and enrollments.',             icon: 'book',     link: '/admin/courses' },
    { title: 'Exam Management',          desc: 'Schedule exams, manage results, and certifications.',              icon: 'award',    link: '/admin/exams' },
    { title: 'Establishment Management', desc: 'Manage institutions, campuses, and physical assets.',              icon: 'home',     link: '/admin/establishment' },
    { title: 'Event Management',         desc: 'Organize seminars, workshops, and extracurricular events.',        icon: 'calendar', link: '/admin/events' },
    { title: 'Academic Store',           desc: 'Manage books, resources, and educational materials.',              icon: 'layers',   link: '/admin/store' }
  ];

  loading = true;
  adminEstablishment: any = null;

  constructor(
    private userService: UserService,
    private refService: ReferenceDataService,
    private schoolClassService: SchoolClassService,
    private authService: AuthService   // 👈 injecter
  ) {}

  ngOnInit(): void {
    this.loadStats();
  }
loadStats(): void {
  const session = this.authService.getUserSession();
  const adminId = (session as any)?.id;

  forkJoin({
    users: this.userService.getAll(0),
    establishments: this.refService.getEstablishments()
  }).subscribe({
    next: (res) => {
      const adminUser = res.users.find((u: any) => u.id === adminId);
      this.adminEstablishment = (adminUser as any)?.establishment ?? null;
      const estId = this.adminEstablishment?.id ?? null;

      const filteredUsers = estId
        ? res.users.filter((u: any) =>
            u.establishment?.id === estId ||
            u.department?.establishment?.id === estId
          )
        : res.users;

      this.kpis[0].value = filteredUsers.length.toString();
      // Always show real establishments count from backend.
      this.kpis[3].value = (res.establishments?.length || 0).toString();

      // Admin lié à un établissement : stats directes sur cet établissement.
      if (estId) {
        forkJoin({
          departments: this.refService.getDepartmentsByEstablishment(estId),
          classes: this.schoolClassService.getActiveByEstablishment(estId)
        }).subscribe({
          next: (data) => {
            this.kpis[1].value = data.classes.length.toString();      // Total Classes
            this.kpis[2].value = data.departments.length.toString();  // Total Departments
            this.loading = false;
          },
          error: (err) => {
            console.error('Failed to load scoped stats', err);
            this.kpis[1].value = '0';
            this.kpis[2].value = '0';
            this.loading = false;
          }
        });
        return;
      }

      // Super admin/global : agréger classes + departments de tous les établissements.
      const establishmentIds = (res.establishments || [])
        .map((e: any) => Number(e.id))
        .filter((id: number) => !Number.isNaN(id));

      if (establishmentIds.length === 0) {
        this.kpis[1].value = '0';
        this.kpis[2].value = '0';
        this.loading = false;
        return;
      }

      forkJoin({
        departmentsByEst: forkJoin(establishmentIds.map(id => this.refService.getDepartmentsByEstablishment(id))),
        classesByEst: forkJoin(establishmentIds.map(id => this.schoolClassService.getActiveByEstablishment(id)))
      }).subscribe({
        next: (data) => {
          const totalDepartments = data.departmentsByEst.reduce((acc, arr) => acc + (arr?.length || 0), 0);
          const totalClasses = data.classesByEst.reduce((acc, arr) => acc + (arr?.length || 0), 0);

          this.kpis[1].value = totalClasses.toString();
          this.kpis[2].value = totalDepartments.toString();
          this.loading = false;
        },
        error: (err) => {
          console.error('Failed to load global stats', err);
          this.kpis[1].value = '0';
          this.kpis[2].value = '0';
          this.loading = false;
        }
      });
    },
    error: (err) => {
      console.error('Failed to load dashboard stats', err);
      this.loading = false;
    }
  });
}
}