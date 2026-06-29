import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MockStudentService, MockStudent } from '../../../../../services/mock-student.service';
import { GradeService, Grade } from '../../../../../services/grade.service';
import { DepartmentService, Department } from '../../../../../services/department.service';
import { EstablishmentService } from '../../../../../services/establishment.service';

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="d-flex align-items-center gap-2 mb-4">
      <button class="btn btn-outline-secondary btn-sm"
              (click)="goBack()">← Back</button>
      <div>
        <h4 class="mb-0">Add mock student</h4>
        <p class="text-muted mb-0" style="font-size:13px;">
          Simulates a student registration from the Users module
        </p>
      </div>
    </div>

    <div *ngIf="error" class="alert alert-danger alert-dismissible fade show">
      {{ error }}
      <button type="button" class="btn-close" (click)="error=''"></button>
    </div>

    <div class="alert alert-info" style="font-size:13px;">
      This is mock data only. When the Users module is ready, students
      will register themselves and appear here automatically.
    </div>

    <div class="card shadow-sm" style="max-width:560px;">
      <div class="card-body">
        <form (ngSubmit)="save()">

          <div class="row">
            <div class="col mb-3">
              <label class="form-label">Prénom *</label>
              <input class="form-control" [(ngModel)]="form.prenom"
                     name="prenom" required/>
            </div>
            <div class="col mb-3">
              <label class="form-label">Nom *</label>
              <input class="form-control" [(ngModel)]="form.nom"
                     name="nom" required/>
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label">Email *</label>
            <input class="form-control" type="email"
                   [(ngModel)]="form.email" name="email" required/>
          </div>

          <div class="mb-3">
            <label class="form-label">Établissement *</label>
            <select class="form-select" [(ngModel)]="form.establishmentId"
                    name="establishmentId" required
                    (change)="onEstablishmentChange()">
              <option [ngValue]="0">-- Select establishment --</option>
              <option *ngFor="let e of establishments" [ngValue]="e.id">
                {{ e.name }}
              </option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label">Département *</label>
            <select class="form-select" [(ngModel)]="form.departmentId"
                    name="departmentId" required
                    [disabled]="departments.length === 0"
                    (change)="onDepartmentChange()">
              <option [ngValue]="0">-- Select department --</option>
              <option *ngFor="let d of departments" [ngValue]="d.id">
                {{ d.name }} ({{ d.code }})
              </option>
            </select>
          </div>

          <div class="mb-3">
            <label class="form-label">Grade *</label>
            <select class="form-select" [(ngModel)]="form.gradeId"
                    name="gradeId" required
                    [disabled]="grades.length === 0">
              <option [ngValue]="0">-- Select grade --</option>
              <option *ngFor="let g of grades" [ngValue]="g.id">
                {{ g.name }}
              </option>
            </select>
          </div>

          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-primary"
                    [disabled]="saving">
              <span *ngIf="saving"
                    class="spinner-border spinner-border-sm me-2"></span>
              {{ saving ? 'Saving...' : 'Add student' }}
            </button>
            <button type="button" class="btn btn-outline-secondary"
                    (click)="goBack()">Cancel</button>
          </div>

        </form>
      </div>
    </div>
  `
})
export class StudentFormComponent implements OnInit {
  establishmentId!: number;
  establishments: any[] = [];
  grades: Grade[] = [];
  departments: Department[] = [];
  saving = false;
  error = '';

  form: MockStudent = {
    prenom: '', nom: '', email: '',
    establishmentId: 0, gradeId: 0, departmentId: 0
  };

  constructor(
    private studentService: MockStudentService,
    private gradeService: GradeService,
    private deptService: DepartmentService,
    private establishmentService: EstablishmentService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    this.establishmentId = this.route.snapshot.params['id'];
    this.form.establishmentId = this.establishmentId;
    this.loadEstablishments();
    this.loadDepartments();
  }

  loadEstablishments() {
    this.establishmentService.getAll().subscribe({
      next: data => this.establishments = data,
      error: () => {}
    });
  }

  onEstablishmentChange() {
    this.form.departmentId = 0;
    this.form.gradeId = 0;
    this.departments = [];
    this.grades = [];
    if (this.form.establishmentId) {
      this.loadDepartments();
    }
  }

  onDepartmentChange() {
    this.form.gradeId = 0;
    this.grades = [];
    if (this.form.departmentId) {
      this.gradeService.getByDepartment(this.form.departmentId).subscribe({
        next: data => this.grades = data,
        error: () => {}
      });
    }
  }

  loadDepartments() {
    if (this.form.establishmentId) {
      this.deptService.getByEstablishment(this.form.establishmentId).subscribe({
        next: data => this.departments = data,
        error: () => {}
      });
    }
  }

  save() {
    if (!this.form.establishmentId || !this.form.gradeId || !this.form.departmentId) {
      this.error = 'Please select establishment, grade and department.';
      return;
    }
    this.saving = true;
    this.studentService.create(this.form).subscribe({
      next: () => this.router.navigate(
        ['/admin', 'establishments', this.establishmentId, 'students']),
      error: err => {
        this.saving = false;
        this.error = err.error?.message || 'Failed to add student.';
      }
    });
  }

  goBack() { window.history.back(); }
}