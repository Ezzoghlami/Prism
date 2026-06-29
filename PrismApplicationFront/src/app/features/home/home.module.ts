import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { HomeStudentComponent } from './student/home.component';
import { HomeProfComponent } from './prof/home.component';
import { HomeAdminComponent } from './admin/home.component';
import { DashboardComponent } from './admin/dashboard/dashboard.component';
import { CompanyComponent } from './company/company.component';
import { BaseChartDirective } from 'ng2-charts';

@NgModule({
  declarations: [
    HomeStudentComponent,
    HomeProfComponent,
    HomeAdminComponent,
    DashboardComponent,
    CompanyComponent
  ],
  imports: [
    SharedModule,
    BaseChartDirective
  ],
  exports: [
    HomeStudentComponent,
    HomeProfComponent,
    HomeAdminComponent,
    DashboardComponent
  ]
})
export class HomeModule { }
