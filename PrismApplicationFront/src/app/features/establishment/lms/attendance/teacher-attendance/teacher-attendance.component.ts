import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AttendanceService } from '../../../../../services/attendance.service';
import { TimetableSlot, AttendanceStatus, AttendanceEntryDto, AttendanceSubmitRequest } from '../../../../../services/timetable.service';
import { MockStudentService, MockStudent } from '../../../../../services/mock-student.service';

@Component({
  selector: 'app-teacher-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal d-block" style="background:rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              Prise de présence - {{ slot?.timetable?.schoolClass?.name || 'Classe' }}
            </h5>
            <button type="button" class="btn-close" (click)="close.emit()"></button>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              <strong>Date:</strong> {{ attendanceDate }} <br/>
              <strong>Créneau:</strong> {{ slot?.startTime }} - {{ slot?.endTime }}
            </div>

            <div *ngIf="loadingStudents" class="text-center py-3">
              <div class="spinner-border spinner-border-sm"></div>
              <p class="mt-2">Chargement des étudiants...</p>
            </div>

            <div *ngIf="!loadingStudents && students.length === 0" class="alert alert-warning">
              Aucun étudiant trouvé pour cette classe.
            </div>

            <div *ngIf="!loadingStudents && students.length > 0" class="list-group">
              <div class="list-group-item d-flex justify-content-between align-items-center"
                   *ngFor="let s of students">
                <div>
                  <strong>{{ s.prenom }} {{ s.nom }}</strong>
                  <span class="text-muted ms-2">{{ s.email }}</span>
                </div>
                <div class="btn-group" role="group">
                  <input type="radio" class="btn-check" [name]="'status-' + s.id"
                         [id]="'present-' + s.id" [value]="present"
                         [checked]="getStatus(s.id!) === 'PRESENT'"
                         (change)="setStatus(s.id!, 'PRESENT')" autocomplete="off"/>
                  <label class="btn btn-sm btn-success" [for]="'present-' + s.id">Présent</label>

                  <input type="radio" class="btn-check" [name]="'status-' + s.id"
                         [id]="'absent-' + s.id" [value]="absent"
                         [checked]="getStatus(s.id!) === 'ABSENT'"
                         (change)="setStatus(s.id!, 'ABSENT')" autocomplete="off"/>
                  <label class="btn btn-sm btn-danger" [for]="'absent-' + s.id">Absent</label>
                </div>
              </div>
            </div>

            <div *ngIf="error" class="alert alert-danger mt-3">{{ error }}</div>
            <div *ngIf="successMsg" class="alert alert-success mt-3">{{ successMsg }}</div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="close.emit()">Annuler</button>
            <button type="button" class="btn btn-primary" 
                    [disabled]="saving || students.length === 0"
                    (click)="submitAttendance()">
              <span *ngIf="saving" class="spinner-border spinner-border-sm me-2"></span>
              {{ saving ? 'Enregistrement...' : 'Enregistrer' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class TeacherAttendanceComponent implements OnInit {
  @Input() slot: TimetableSlot | null = null;
  @Input() teacherId: number = 0;
  @Output() close = new EventEmitter<void>();

  students: MockStudent[] = [];
  attendanceDate: string = '';
  loadingStudents = false;
  saving = false;
  error = '';
  successMsg = '';

  attendanceMap: Map<number, string> = new Map();
  present = 'PRESENT';
  absent = 'ABSENT';

  constructor(
    private attendanceService: AttendanceService,
    private studentService: MockStudentService
  ) {}

  ngOnInit() {
    this.attendanceDate = this.slot?.slotDate || new Date().toISOString().split('T')[0];
    this.loadStudents();
    this.loadExistingAttendance();
  }

  loadStudents() {
    const classId = this.slot?.timetable?.schoolClass?.id;
    if (!classId) {
      this.error = 'ID de classe non trouvé';
      return;
    }

    this.loadingStudents = true;
    this.studentService.getByClass(classId).subscribe({
      next: (data) => {
        this.students = data;
        this.students.forEach(s => this.attendanceMap.set(s.id!, 'PRESENT'));
        this.loadingStudents = false;
      },
      error: () => {
        this.loadingStudents = false;
        this.error = 'Erreur lors du chargement des étudiants';
      }
    });
  }

  loadExistingAttendance() {
    const slotId = this.slot?.id;
    if (!slotId) return;

    this.attendanceService.getAttendanceBySlot(slotId, this.attendanceDate).subscribe({
      next: (entries) => {
        entries.forEach(e => this.attendanceMap.set(e.studentId, e.status));
      },
      error: () => {}
    });
  }

  getStatus(studentId: number): string {
    return this.attendanceMap.get(studentId) || 'PRESENT';
  }

  setStatus(studentId: number, status: string) {
    this.attendanceMap.set(studentId, status);
  }

  submitAttendance() {
    const classId = this.slot?.timetable?.schoolClass?.id;
    const className = this.slot?.timetable?.schoolClass?.name || 'Classe';

    if (!classId) {
      this.error = 'ID de classe non trouvé';
      return;
    }

    const entries: AttendanceEntryDto[] = this.students.map(s => ({
      studentId: s.id!,
      studentName: `${s.prenom} ${s.nom}`,
      status: this.attendanceMap.get(s.id!) as AttendanceStatus || 'PRESENT'
    }));

    const request: AttendanceSubmitRequest = {
      slotId: this.slot?.id || 0,
      classId,
      className,
      attendanceDate: this.attendanceDate,
      entries
    };

    if (!this.slot?.id || !classId) {
      this.error = 'Données manquantes';
      return;
    }

    this.saving = true;
    this.error = '';
    this.successMsg = '';

    this.attendanceService.submitAttendance(this.teacherId, request).subscribe({
      next: () => {
        this.saving = false;
        this.successMsg = 'Présence enregistrée avec succès!';
        setTimeout(() => this.close.emit(), 1500);
      },
      error: (err) => {
        this.saving = false;
        this.error = err.error?.message || 'Erreur lors de l\'enregistrement';
      }
    });
  }
}
