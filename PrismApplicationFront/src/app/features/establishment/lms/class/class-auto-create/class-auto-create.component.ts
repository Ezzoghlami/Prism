import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MockStudentService } from '../../../../../services/mock-student.service';
import { GradeService, Grade } from '../../../../../services/grade.service';
import { DepartmentService, Department } from '../../../../../services/department.service';

@Component({
  selector: 'app-class-auto-create',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="d-flex align-items-center gap-2 mb-4">
      <button class="btn btn-outline-secondary btn-sm"
              (click)="goBack()">← Back</button>
      <div>
        <h4 class="mb-0">Auto-create classes</h4>
        <p class="text-muted mb-0" style="font-size:13px;">
          Automatically group students into classes of 25
        </p>
      </div>
    </div>

    <div *ngIf="successMsg" class="alert alert-success alert-dismissible fade show">
      {{ successMsg }}
      <button type="button" class="btn-close" (click)="successMsg=''"></button>
    </div>
    <div *ngIf="errorMsg" class="alert alert-danger alert-dismissible fade show">
      {{ errorMsg }}
      <button type="button" class="btn-close" (click)="errorMsg=''"></button>
    </div>

    <div class="row g-4">
      <div class="col-md-6">
        <div class="card shadow-sm">
          <div class="card-header bg-white">
            <h6 class="mb-0">Parameters</h6>
          </div>
          <div class="card-body">

            <div class="alert alert-info" style="font-size:13px;">
              The system will take all unassigned students matching
              the selected grade and department, then split them
              into groups of 25 and create a class for each group.
            </div>

            <div class="mb-3">
              <label class="form-label fw-medium">Grade *</label>
              <select class="form-select"
                      [(ngModel)]="selectedGradeId"
                      (change)="onGradeChange()">
                <option [ngValue]="null">-- Select grade --</option>
                <option *ngFor="let g of grades" [ngValue]="g.id">
                  {{ g.name }}
                </option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label fw-medium">Department *</label>
              <select class="form-select"
                      [(ngModel)]="selectedDeptId"
                      (change)="checkUnassigned()">
                <option [ngValue]="null">-- Select department --</option>
                <option *ngFor="let d of departments" [ngValue]="d.id">
                  {{ d.name }} ({{ d.code }})
                </option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label fw-medium">Academic year *</label>
              <input class="form-control" [(ngModel)]="academicYear"
                     placeholder="ex: 2025-2026"/>
            </div>

            <!-- Unassigned preview -->
            <div *ngIf="unassignedCount !== null"
                 class="card border mb-3"
                 [class.border-success]="unassignedCount > 0"
                 [class.border-warning]="unassignedCount === 0">
              <div class="card-body py-2">
                <div class="d-flex align-items-center gap-2">
                  <span class="badge"
                    [class.bg-success]="unassignedCount > 0"
                    [class.bg-warning]="unassignedCount === 0">
                    {{ unassignedCount }}
                  </span>
                  <span style="font-size:13px;">
                    unassigned students found
                  </span>
                </div>
                <p class="mb-0 text-muted mt-1" style="font-size:12px;"
                   *ngIf="unassignedCount > 0">
                  Will create {{ Math.ceil(unassignedCount / 25) }}
                  class(es) of max 25 students each.
                </p>
                <p class="mb-0 text-warning mt-1" style="font-size:12px;"
                   *ngIf="unassignedCount === 0">
                  No unassigned students for this selection.
                </p>
              </div>
            </div>

            <button class="btn btn-primary w-100"
                    (click)="autoCreate()"
                    [disabled]="creating || !selectedGradeId ||
                                !selectedDeptId || !academicYear ||
                                unassignedCount === 0">
              <span *ngIf="creating"
                    class="spinner-border spinner-border-sm me-2"></span>
              {{ creating ? 'Creating classes...' : 'Create classes automatically' }}
            </button>

          </div>
        </div>
      </div>

      <!-- Result -->
      <div class="col-md-6" *ngIf="createdClasses.length > 0">
        <div class="card shadow-sm border-success">
          <div class="card-header bg-success text-white">
            <h6 class="mb-0">
              {{ createdClasses.length }} class(es) created!
            </h6>
          </div>
          <div class="card-body p-0">
            <ul class="list-group list-group-flush">
              <li *ngFor="let c of createdClasses"
                  class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                  <div class="fw-medium" style="font-size:13px;">{{ c.name }}</div>
                  <div class="text-muted" style="font-size:12px;">
                    {{ c.level }} · {{ c.academicYear }}
                  </div>
                </div>
                <span class="badge bg-primary rounded-pill">
                  {{ c.currentStudents }} students
                </span>
              </li>
            </ul>
          </div>
          <div class="card-footer bg-white">
            <button class="btn btn-outline-primary btn-sm"
                    (click)="goBack()">
              View classes →
            </button>
          </div>
        </div>
      </div>

    </div>
  `
})
export class ClassAutoCreateComponent implements OnInit {
  departmentId!: number;
  establishmentId!: number;
  grades: Grade[] = [];
  departments: Department[] = [];
  selectedGradeId: number | null = null;
  selectedDeptId: number | null = null;
  academicYear = '2025-2026';
  unassignedCount: number | null = null;
  creating = false;
  createdClasses: any[] = [];
  successMsg = '';
  errorMsg = '';
  Math = Math;

  constructor(
    private studentService: MockStudentService,
    private gradeService: GradeService,
    private deptService: DepartmentService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.departmentId = this.route.snapshot.params['departmentId'];
    this.selectedDeptId = this.departmentId;

    this.deptService.getById(this.departmentId).subscribe(dept => {
      this.establishmentId = dept.establishment?.id;
      this.gradeService.getByEstablishment(this.establishmentId).subscribe(
        data => this.grades = data);
      this.deptService.getByEstablishment(this.establishmentId).subscribe(
        data => this.departments = data);
    });
  }

  onGradeChange() {
    this.unassignedCount = null;
    this.checkUnassigned();
  }

  checkUnassigned() {
    if (!this.selectedGradeId || !this.selectedDeptId ||
        !this.establishmentId) return;
    this.studentService.getUnassigned(
      this.establishmentId,
      this.selectedGradeId,
      this.selectedDeptId
    ).subscribe(data => this.unassignedCount = data.length);
  }

  autoCreate() {
    if (!this.selectedGradeId || !this.selectedDeptId) return;
    const grade = this.grades.find(g => g.id === this.selectedGradeId);
    if (!grade) return;

    this.creating = true;
    this.errorMsg = '';

    this.studentService.autoCreateClasses({
      establishmentId: this.establishmentId,
      gradeId: this.selectedGradeId,
      departmentId: this.selectedDeptId,
      academicYear: this.academicYear,
      gradeName: grade.name
    }).subscribe({
      next: classes => {
        this.createdClasses = classes;
        this.creating = false;
        this.successMsg = `${classes.length} class(es) created successfully!`;
        this.unassignedCount = 0;
      },
      error: err => {
        this.creating = false;
        this.errorMsg = err.error?.message || 'Failed to create classes.';
      }
    });
  }

  goBack() { window.history.back(); }
}