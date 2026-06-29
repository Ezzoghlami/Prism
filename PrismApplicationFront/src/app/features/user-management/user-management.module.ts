import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SharedModule } from '../../shared.module';
import { UserManagementStudentComponent } from './student/user-management.component';
import { UserManagementProfComponent } from './prof/prof.component';
import { UserManagementAdminComponent } from './admin/admin.component';
import { UserManagementOverviewComponent } from './admin/overview/overview.component';
import { UserDetailComponent } from './admin/user-detail/user-detail.component';
import { UserFormComponent } from './admin/user-form/user-form.component';
import { UserTrashComponent } from './admin/trash/trash.component';
import { EntrepriseFormComponent } from './admin/entreprise/entreprise.component';
import { EntreprisesListComponent } from './admin/entreprise/entreprises-list/entreprises-list.component';
import { EntrepriseDetailComponent } from './admin/entreprise/entreprise-detail/entreprise-detail.component';

@NgModule({
  declarations: [
    UserManagementStudentComponent,
    UserManagementProfComponent,
    UserManagementAdminComponent,
    UserManagementOverviewComponent,
    UserDetailComponent,
    UserFormComponent,
    UserTrashComponent,
    EntrepriseFormComponent,
    EntreprisesListComponent,
    EntrepriseDetailComponent,
  ],

  imports: [
    SharedModule,
    FormsModule,
  ],

  exports: [
    UserManagementStudentComponent,
    UserManagementProfComponent,
    UserManagementAdminComponent,
    UserManagementOverviewComponent,
    UserDetailComponent,
    UserFormComponent,
    UserTrashComponent,
  ]
})
export class UserManagementModule { }