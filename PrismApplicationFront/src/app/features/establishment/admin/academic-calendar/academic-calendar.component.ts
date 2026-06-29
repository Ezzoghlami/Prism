import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import { AcademicCalendarService, AcademicPeriod } from '../../../../services/academic-calendar.service';

@Component({
  selector: 'app-establishment-academic-calendar',
  templateUrl: './academic-calendar.component.html',
  styleUrl: './academic-calendar.component.css'
})
export class EstablishmentAcademicCalendarComponent implements OnInit {
  establishmentId!: number;
  periods: AcademicPeriod[] = [];
  showForm = false;
  editingId: number | null = null;
  saving = false;
  successMsg = '';
  confirmDelete: AcademicPeriod | null = null;
  currentView: 'month' | 'year' = 'month';

  form: AcademicPeriod = {
    name: '',
    periodType: 'SEMESTER',
    startDate: '',
    endDate: '',
    academicYear: '2025-2026',
    color: '#3b82f6'
  };

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: ''
    },
    height: 400,
    events: []
  };

  constructor(
    private service: AcademicCalendarService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    this.establishmentId = Number(id);
    this.load();
  }

  load() {
    this.service.getByEstablishment(this.establishmentId).subscribe({
      next: data => {
        this.periods = data;
        this.updateCalendar();
      }
    });
  }

  updateCalendar() {
    const events = this.periods.map(p => ({
      title: p.name,
      start: p.startDate,
      end: p.endDate,
      backgroundColor: p.color || '#3b82f6',
      borderColor: p.color || '#3b82f6',
      textColor: '#fff'
    }));
    this.calendarOptions = { ...this.calendarOptions, events };
  }

  switchView(view: 'month' | 'year') {
    this.currentView = view;
    if (view === 'month') {
      this.calendarOptions = {
        ...this.calendarOptions,
        initialView: 'dayGridMonth'
      };
    }
  }

  getPeriodsForMonth(month: number): AcademicPeriod[] {
    return this.periods.filter(p => {
      const startMonth = new Date(p.startDate).getMonth();
      const endMonth = new Date(p.endDate).getMonth();
      return month >= startMonth && month <= endMonth;
    });
  }

  getMonthName(month: number): string {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month];
  }

  edit(p: AcademicPeriod) {
    this.editingId = p.id!;
    this.form = { ...p };
    this.showForm = true;
  }

  closeForm() {
    this.showForm = false;
    this.editingId = null;
    this.form = {
      name: '',
      periodType: 'SEMESTER',
      startDate: '',
      endDate: '',
      academicYear: '2025-2026',
      color: '#3b82f6'
    };
  }

  save() {
    if (!this.form.name || !this.form.startDate || !this.form.endDate) {
      return;
    }
    this.saving = true;
    const obs = this.editingId
      ? this.service.update(this.editingId, this.form)
      : this.service.create(this.establishmentId, this.form);

    obs.subscribe({
      next: () => {
        this.saving = false;
        this.successMsg = `Period "${this.form.name}" saved.`;
        this.closeForm();
        this.load();
      },
      error: () => (this.saving = false)
    });
  }

  delete(p: AcademicPeriod) {
    this.confirmDelete = p;
  }

  confirmDeleteAction() {
    if (!this.confirmDelete) return;
    this.service.delete(this.confirmDelete.id!).subscribe({
      next: () => {
        this.successMsg = `Period deleted.`;
        this.confirmDelete = null;
        this.load();
      }
    });
  }
}
