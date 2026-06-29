import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { CoursesStudentComponent } from './student/courses.component';
import { CoursesProfComponent } from './prof/prof.component';
import { CoursesAdminComponent } from './admin/admin.component';

@NgModule({
  declarations: [
    CoursesStudentComponent,
    CoursesProfComponent,
    CoursesAdminComponent
  ],
  imports: [
    SharedModule
  ],
  exports: [
    CoursesStudentComponent,
    CoursesProfComponent,
    CoursesAdminComponent
  ]
})
export class CoursesModule { }
