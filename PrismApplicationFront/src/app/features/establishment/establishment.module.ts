import { NgModule } from '@angular/core';
import { FullCalendarModule } from '@fullcalendar/angular';
import { SharedModule } from '../../shared.module';
import { EstablishmentStudentComponent } from './student/establishment.component';
import { EstablishmentAdminComponent } from './admin/admin.component';
import { EstablishmentListComponent } from './admin/establishment-list/establishment-list.component';
import { EstablishmentFormComponent } from './admin/establishment-form/establishment-form.component';
import { EstablishmentAcademicCalendarComponent } from './admin/academic-calendar/academic-calendar.component';
import { EstablishmentGradeConfigComponent } from './admin/grade-config/grade-config.component';

@NgModule({
  declarations: [
    EstablishmentStudentComponent,
    EstablishmentAdminComponent,
    EstablishmentListComponent,
    EstablishmentFormComponent,
    EstablishmentAcademicCalendarComponent,
    EstablishmentGradeConfigComponent
  ],
  imports: [SharedModule, FullCalendarModule],
  exports: [
    EstablishmentStudentComponent,
    EstablishmentAdminComponent,
    EstablishmentListComponent,
    EstablishmentFormComponent,
    EstablishmentAcademicCalendarComponent,
    EstablishmentGradeConfigComponent
  ]
})
export class EstablishmentModule {}