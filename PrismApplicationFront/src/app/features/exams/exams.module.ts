import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { ExamsAdminComponent } from './admin/admin.component';
import { TeacherDashboardComponent } from './teacher-dashboard.component';
import { StudentDashboardComponent } from './student-dashboard.component';

@NgModule({
  declarations: [
   
    ExamsAdminComponent,
    TeacherDashboardComponent,
    StudentDashboardComponent
  ],
  imports: [
    SharedModule
  ],
  exports: [
   
    ExamsAdminComponent,
    TeacherDashboardComponent,
    StudentDashboardComponent
  ]
})
export class ExamsModule { }
