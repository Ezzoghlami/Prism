import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeStudentComponent } from './features/home/student/home.component';
import { HomeProfComponent } from './features/home/prof/home.component';
import { HomeAdminComponent } from './features/home/admin/home.component';
import { CompanyComponent } from './features/home/company/company.component';
import { DashboardComponent } from './features/home/admin/dashboard/dashboard.component';
import { UserManagementOverviewComponent } from './features/user-management/admin/overview/overview.component';

import { CoursesStudentComponent } from './features/courses/student/courses.component';
import { CoursesProfComponent } from './features/courses/prof/prof.component';
import { CoursesAdminComponent } from './features/courses/admin/admin.component';


import { ExamsAdminComponent } from './features/exams/admin/admin.component';

import { StoreStudentComponent } from './features/store/student/store.component';
import { StorePurchasesStudentComponent } from './features/store/student/store-purchases.component';
import { StoreOrderPlacedStudentComponent } from './features/store/student/store-order-placed.component';
import { StoreStripeReturnComponent } from './features/store/student/store-stripe-return.component';
import { StoreProfComponent } from './features/store/prof/prof.component';
import { ProfTrainingsComponent } from './features/store/prof/prof-trainings.component';
import { ProfTrainingDashboardComponent } from './features/store/prof/prof-training-dashboard.component';
import { AdminStoreDashboardComponent } from './features/store/admin/dashboard/admin-store-dashboard.component';
import { AdminStoreCategoriesComponent } from './features/store/admin/categories/admin-store-categories.component';
import { AdminStoreProductsComponent } from './features/store/admin/products/admin-store-products.component';
import { AdminStoreOrdersComponent } from './features/store/admin/orders/admin-store-orders.component';
import { AdminStoreInvoiceSettingsComponent } from './features/store/admin/invoice-settings/admin-store-invoice-settings.component';
import { AdminStoreExternalProductsComponent } from './features/store/admin/external-products/admin-store-external-products.component';
import { AdminStoreTrainingApprovalsComponent } from './features/store/admin/training-approvals/admin-store-training-approvals.component';

import { InternshipStudentComponent } from './features/internship/student/internship.component';
import { InternshipProfComponent } from './features/internship/prof/prof.component';
import { InternshipAdminComponent } from './features/internship/admin/admin.component';
import { CardsComponent } from './features/internship/cards/cards.component';
import { TableInternshipComponent } from './features/internship/table/table.component';
import { AnalyticsComponent } from './features/internship/dashboards/analytics/analytics.component';
import { ExaminerCvComponent } from './features/internship/examiner-cv/examiner-cv.component';
import { FormulaireComponent } from './features/internship/formulaire/formulaire.component';
import { FormulaireEncadrantComponent } from './features/internship/formulaire-encadrant/formulaire-encadrant.component';
import { AIRecommendationComponent } from './features/internship/ai-recommendation/ai-recommendation.component';
import { LancerStageComponent } from './features/internship/entreprise/lancer-stage/lancer-stage.component';
import { GestionCandidaturesComponent } from './features/internship/entreprise/gestion-candidatures/gestion-candidatures.component';
import { VoirCandidatureComponent } from './features/internship/entreprise/voir-candidature/voir-candidature.component';
import { ListeStagesComponent } from './features/internship/entreprise/liste-stages/liste-stages.component';
import { DashboardEntrepriseComponent } from './features/internship/entreprise/dashboard-entreprise/dashboard-entreprise.component';
import { ListeDemandesComponent } from './features/internship/enseignant/liste-demandes/liste-demandes.component';
import { VoirDemandeComponent } from './features/internship/enseignant/voir-demande/voir-demande.component';
import { ListeStagesAdminComponent } from './features/internship/admin/liste-stages-admin.component';
import { ListeEntreprisesAdminComponent } from './features/internship/admin/liste-entreprises-admin.component';

import { DashboardComponent as EnseignantDashboardComponent } from './features/internship/enseignant/dashboard/dashboard.component';


import { EstablishmentStudentComponent } from './features/establishment/student/establishment.component';
import { EstablishmentProfComponent } from './features/establishment/prof/prof.component';
import { EstablishmentAdminComponent } from './features/establishment/admin/admin.component';
import { EstablishmentListComponent } from './features/establishment/admin/establishment-list/establishment-list.component';
import { EstablishmentFormComponent } from './features/establishment/admin/establishment-form/establishment-form.component';
import { EstablishmentAcademicCalendarComponent } from './features/establishment/admin/academic-calendar/academic-calendar.component';
import { EstablishmentGradeConfigComponent } from './features/establishment/admin/grade-config/grade-config.component';
import { EstablishmentTimeSlotConfigComponent } from './features/establishment/admin/time-slot-config/time-slot-config.component';

import { UserManagementAdminComponent } from './features/user-management/admin/admin.component';
import { UserDetailComponent } from './features/user-management/admin/user-detail/user-detail.component';
import { UserFormComponent } from './features/user-management/admin/user-form/user-form.component';

import { LoginComponent } from './pages/auth/login/login.component';
import { RegisterComponent } from './pages/auth/register/register.component';
import { ForgotPasswordComponent } from './pages/auth/forgot-password/forgot-password.component';
import { EditPasswordComponent } from './pages/auth/edit-password/edit-password.component';
import { VerifyEmailComponent } from './pages/auth/verify-email/verify-email.component';
import { NotFoundComponent } from './pages/error/not-found/not-found.component';
import { SupportFormComponent } from './components/support-form/support-form.component';
import { StatsOverviewComponent } from './components/stats-overview/stats-overview.component';

import { AuthGuard } from './services/auth.guard';
import { OAuthRegisterComponent } from './pages/auth/oauth-register/oauth-register.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { OAuthCallbackComponent } from './pages/auth/oauth-callback-component/oauth-callback-component.component';
import { RegisterEntrepriseComponent } from './pages/auth/register/register-entreprise.component';

import { EventsStudentComponent } from './features/events/student/events.component';
import { EventsProfComponent } from './features/events/prof/prof.component';
import { EventsAdminComponent } from './features/events/admin/admin.component';
import { EventListComponent } from './features/events/admin/event-list/event-list.component';
import { EventDetailComponent } from './features/events/admin/event-detail/event-detail.component';
import { EventCreateComponent } from './features/events/admin/event-create/event-create.component';
import { EventEditComponent } from './features/events/admin/event-edit/event-edit.component';
import { EventEditRoomComponent } from './features/events/admin/event-edit-room/event-edit-room.component';
import { EventEditTargetComponent } from './features/events/admin/event-edit-target/event-edit-target.component';
import { EventInvitationComponent } from './features/events/admin/event-invitation/event-invitation.component';
import { EventFollowUpComponent } from './features/events/admin/event-follow-up/event-follow-up.component';

// Student Event Components
import { EventStudentListComponent } from './features/events/student/event-student-list/event-student-list.component';
import { StudentInvitationListComponent } from './features/events/student/student-invitation-list/student-invitation-list.component';
import { StudentSuggestionListComponent } from './features/events/student/student-suggestion-list/student-suggestion-list.component';
import { EventSuggestionCreateComponent } from './features/events/student/event-suggestion-create/event-suggestion-create.component';
import { EventCalendarViewComponent } from './features/events/student/event-calendar-view/event-calendar-view.component';
import { StudentSuggestionDetailComponent } from './features/events/student/student-suggestion-detail/student-suggestion-detail.component';
import { StudentSuggestionEditComponent } from './features/events/student/student-suggestion-edit/student-suggestion-edit.component';
import { EventStudentDetailComponent } from './features/events/student/event-student-detail/event-student-detail.component';

// Prof Event Components
import { ProfSuggestionListComponent } from './features/events/prof/prof-suggestion-list/prof-suggestion-list.component';
import { ProfInvitationListComponent } from './features/events/prof/prof-invitation-list/prof-invitation-list.component';
import { EventProfListComponent } from './features/events/prof/event-prof-list/event-prof-list.component';
import { EventProfDetailComponent } from './features/events/prof/event-prof-detail/event-prof-detail.component';
import { ProfSuggestionDetailComponent } from './features/events/prof/prof-suggestion-detail/prof-suggestion-detail.component';
import { ProfSuggestionEditComponent } from './features/events/prof/prof-suggestion-edit/prof-suggestion-edit.component';
import { ProfSuggestionCreateComponent } from './features/events/prof/prof-suggestion-create/prof-suggestion-create.component';
import { ProfEventCalendarComponent } from './features/events/prof/prof-event-calendar/prof-event-calendar.component';
import { AdminSuggestionListComponent } from './features/events/admin/suggestion-list/admin-suggestion-list.component';
import { AdminSuggestionDetailComponent } from './features/events/admin/suggestion-detail/admin-suggestion-detail.component';

import { DepartmentListComponent } from './features/establishment/lms/department/department-list/department-list.component';
import { DepartmentFormComponent } from './features/establishment/lms/department/department-form/department-form.component';
import { ClassListComponent } from './features/establishment/lms/class/class-list/class-list.component';
import { ClassFormComponent } from './features/establishment/lms/class/class-form/class-form.component';
import { ClassAutoCreateComponent } from './features/establishment/lms/class/class-auto-create/class-auto-create.component';
import { RoomListComponent } from './features/establishment/lms/room/room-list/room-list.component';
import { RoomFormComponent } from './features/establishment/lms/room/room-form/room-form.component';
import { TimetableGridComponent } from './features/establishment/lms/timetable/timetable-grid/timetable-grid.component';
import { TimetableGenerateComponent } from './features/establishment/lms/timetable/timetable-generate/timetable-generate.component';
import { TimetableOptimizerComponent } from './features/establishment/lms/timetable/timetable-optimizer/timetable-optimizer.component';
import { TimetableCalendarComponent } from './features/establishment/lms/timetable/timetable-calendar/timetable-calendar.component';
import { TimetableRiskReportComponent } from './features/establishment/lms/timetable/timetable-risk-report/timetable-risk-report.component';
import { RattrapageFormComponent } from './features/establishment/lms/timetable/rattrapage-form/rattrapage-form.component';
import { StudentListComponent } from './features/establishment/lms/student/student-list/student-list.component';
import { StudentFormComponent } from './features/establishment/lms/student/student-form/student-form.component';
import { StudentTimetableComponent } from './features/establishment/lms/student/student-timetable/student-timetable.component';
import { StudentAssignComponent } from './features/establishment/lms/student/student-assign/student-assign.component';
import { StudentProfileComponent } from './features/establishment/lms/student/student-profile/student-profile.component';
import { TeacherTimetableComponent } from './features/establishment/lms/teacher/teacher-timetable/teacher-timetable.component';
import { TeacherCourseAssignmentComponent } from './features/establishment/lms/teacher/teacher-course-assignment/teacher-course-assignment.component';
import { AdminAttendanceDashboardComponent } from './features/establishment/lms/attendance/admin-attendance-dashboard/admin-attendance-dashboard.component';
import { RagComponent } from './features/establishment/lms/rag/rag.component';
import { TeacherProfileComponent } from './features/establishment/lms/teacher/teacher-profile/teacher-profile.component';
import { StudentDashboardComponent } from './features/exams/student-dashboard.component';
import { TeacherDashboardComponent } from './features/exams/teacher-dashboard.component';
import { EntrepriseFormComponent } from './features/user-management/admin/entreprise/entreprise.component';
import { EntreprisesListComponent } from './features/user-management/admin/entreprise/entreprises-list/entreprises-list.component';
import { EntrepriseDetailComponent } from './features/user-management/admin/entreprise/entreprise-detail/entreprise-detail.component';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'edit-password', component: EditPasswordComponent },
  { path: 'verify-email', component: VerifyEmailComponent },
  { path: 'academic-store/checkout/success', component: StoreStripeReturnComponent },
  { path: 'academic-store/checkout/cancel', component: StoreStripeReturnComponent },
  { path: 'oauth-register', component: OAuthRegisterComponent },
  { path: 'profile', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'register-entreprise', component: RegisterEntrepriseComponent },




  {
    path: 'student',
    canActivate: [AuthGuard],
    data: { role: 'STUDENT' },
    children: [
      { path: 'home', component: HomeStudentComponent },
      { path: 'courses', component: CoursesStudentComponent },
      { path: 'exams', component: StudentDashboardComponent },
      { path: 'store/orders', component: StorePurchasesStudentComponent },
      { path: 'store/order-placed/:orderId', component: StoreOrderPlacedStudentComponent },
      { path: 'store', component: StoreStudentComponent },
      { path: 'internship', children: [
          { path: 'cards', component: CardsComponent },
          { path: 'table', component: TableInternshipComponent },
          { path: 'analytics', component: AnalyticsComponent },
          { path: 'examiner-cv', component: ExaminerCvComponent },
          { path: 'formulaire/:id', component: FormulaireComponent },
          { path: 'formulaire-encadrant', component: FormulaireEncadrantComponent },
          { path: 'ai-recommendation', component: AIRecommendationComponent },
          { path: '', component: InternshipStudentComponent }
        ]
      },
      { 
        path: 'events', 
        component: EventsStudentComponent,
        children: [
          { path: 'list', component: EventStudentListComponent },
          { path: 'view/:id', component: EventStudentDetailComponent },
          { path: 'invitations', component: StudentInvitationListComponent },
          { path: 'suggestions/my', component: StudentSuggestionListComponent },
          { path: 'suggestions/view/:id', component: StudentSuggestionDetailComponent },
          { path: 'suggestions/edit/:id', component: StudentSuggestionEditComponent },
          { path: 'suggestions/new', component: EventSuggestionCreateComponent },
          { path: 'calendar', component: EventCalendarViewComponent },
          { path: '', redirectTo: 'list', pathMatch: 'full' }
        ]
      },
      { path: 'establishment', component: StudentProfileComponent },
      { path: 'ai', component: RagComponent },
      { path: ':classId/timetable', component: StudentTimetableComponent },
      { path: '', redirectTo: 'home', pathMatch: 'full' }
    ]
  },


  {
    path: 'admin',
    canActivate: [AuthGuard],
    data: { role: 'ADMIN' },
    children: [
      { path: 'home', component: DashboardComponent },
      { path: 'user-management', component: UserManagementOverviewComponent },
      { path: 'users', component: UserManagementAdminComponent },
      { path: 'users/add', component: UserFormComponent },
      { path: 'users/:id/view', component: UserDetailComponent },
      { path: 'users/:id/edit', component: UserFormComponent },
      { path: 'courses', component: CoursesAdminComponent },
      { path: 'exams', component: ExamsAdminComponent },
      { path: 'entreprises', component: EntreprisesListComponent },  
      { path: 'entreprises/add', component: EntrepriseFormComponent }, 
      { path: 'entreprises/:id/view', component: EntrepriseDetailComponent },
      { path: 'entreprises/:id/edit', component: EntrepriseFormComponent },

      { path: 'store', redirectTo: 'store/dashboard', pathMatch: 'full' },
      { path: 'store/dashboard', component: AdminStoreDashboardComponent },
      { path: 'store/categories', component: AdminStoreCategoriesComponent },
      { path: 'store/products', component: AdminStoreProductsComponent },
      { path: 'store/orders-admin', component: AdminStoreOrdersComponent },
      { path: 'store/invoice-settings', component: AdminStoreInvoiceSettingsComponent },
      { path: 'store/external-products', component: AdminStoreExternalProductsComponent },
      { path: 'store/training-approvals', component: AdminStoreTrainingApprovalsComponent },

      {
        path: 'internship', children: [
          { path: 'lancer', component: LancerStageComponent },
          { path: 'gestion', component: GestionCandidaturesComponent },
          { path: 'voir-candidature/:id', component: VoirCandidatureComponent },
          { path: 'liste', component: ListeStagesComponent },
          { path: 'dashboard', component: DashboardEntrepriseComponent },
          { path: '', component: InternshipAdminComponent }
        ]
      },
        { 
          path: 'company', 
          children: [
            { path: 'liste-stages', component: ListeStagesAdminComponent },
            { path: 'liste-entreprises', component: ListeEntreprisesAdminComponent },
            { path: '', redirectTo: 'liste-stages', pathMatch: 'full' }
          ]
        },
      {
        path: 'events',
        component: EventsAdminComponent,
        children: [
          { path: 'list', component: EventListComponent },
          { path: 'view/:id', component: EventDetailComponent },
          { path: 'edit/:id', component: EventEditComponent },
          { path: 'edit/:id/room', component: EventEditRoomComponent },
          { path: 'edit/:id/target', component: EventEditTargetComponent },
          { path: 'edit/:id/invitations', component: EventInvitationComponent },
          { path: 'follow-up', component: EventFollowUpComponent },
          { path: 'new', component: EventCreateComponent },
          { path: 'suggestions', component: AdminSuggestionListComponent },
          { path: 'suggestions/view/:id', component: AdminSuggestionDetailComponent },
          { path: '', redirectTo: 'list', pathMatch: 'full' }
        ]
      },
      { path: 'ai', component: RagComponent },
      { path: 'establishments/:id/ai', component: RagComponent, data: { ragEstablishmentHub: true } },
      { path: 'establishments/:id/departments', component: DepartmentListComponent },
      { path: 'establishments/:id/departments/new', component: DepartmentFormComponent },
      { path: 'departments/:id/edit', component: DepartmentFormComponent },
      { path: 'departments/:departmentId/classes', component: ClassListComponent },
      { path: 'departments/:departmentId/classes/new', component: ClassFormComponent },
      { path: 'departments/:departmentId/classes/auto-create', component: ClassAutoCreateComponent },
      { path: 'classes/:id/edit', component: ClassFormComponent },
      { path: 'classes/:classId/assign-students', component: StudentAssignComponent },
      { path: 'establishments/:id/rooms', component: RoomListComponent },
      { path: 'establishments/:id/rooms/new', component: RoomFormComponent },
      { path: 'rooms/:id/edit', component: RoomFormComponent },
      { path: 'establishments/:id/timetable', component: TimetableGridComponent },
      { path: 'establishments/:id/timetable/generate', component: TimetableGenerateComponent },
      { path: 'establishments/:id/timetable/optimizer', component: TimetableOptimizerComponent },
      { path: 'establishments/:id/timetable/risk-report', component: TimetableRiskReportComponent },
      { path: 'establishments/:id/timetable/rattrapage', component: RattrapageFormComponent },
      { path: 'establishments/:id/calendar', component: TimetableCalendarComponent },
      { path: 'establishments/:id/students', component: StudentListComponent },
      { path: 'establishments/:id/students/new', component: StudentFormComponent },
      { path: 'establishments/:id/teacher-courses', component: TeacherCourseAssignmentComponent },
      { path: 'establishments/:id/attendance', component: AdminAttendanceDashboardComponent },
      { path: 'students/:studentId/profile', component: StudentProfileComponent },
      { path: 'teacher/:teacherId/profile', component: TeacherProfileComponent },
      { path: 'teacher/:teacherId/timetable', component: TeacherTimetableComponent },
      { path: 'establishments/new', component: EstablishmentFormComponent },
      { path: 'establishments/:id/dashboard', component: EstablishmentAdminComponent },
      { path: 'establishments/:id/edit', component: EstablishmentFormComponent },
      { path: 'establishments/:id/academic-calendar', component: EstablishmentAcademicCalendarComponent },
      { path: 'establishments/:id/grades', component: EstablishmentGradeConfigComponent },
      { path: 'establishments/:id/time-slots', component: EstablishmentTimeSlotConfigComponent },
      { path: 'establishments', component: EstablishmentListComponent },
      { path: 'establishment/:establishmentId', component: EstablishmentAdminComponent },
      { path: 'establishment', component: EstablishmentAdminComponent },
      { path: '', redirectTo: 'home', pathMatch: 'full' }
    ]
  },

  {
    path: 'prof',
    canActivate: [AuthGuard],
    data: { role: 'TEACHER' },
    children: [
      { path: 'home', component: HomeProfComponent },
      { path: 'courses', component: CoursesProfComponent },
      { path: 'exams', component: TeacherDashboardComponent },
      { path: 'store/orders', component: StorePurchasesStudentComponent },
      { path: 'store/order-placed/:orderId', component: StoreOrderPlacedStudentComponent },
      { path: 'store', component: StoreProfComponent },
      { path: 'store/trainings', component: ProfTrainingsComponent },
      { path: 'store/training-dashboard', component: ProfTrainingDashboardComponent },
      { path: 'internship', children: [
          { path: 'demandes', component: ListeDemandesComponent },
          { path: 'demandes/:id', component: VoirDemandeComponent },
          { path: 'dashboard', component: EnseignantDashboardComponent },
          { path: '', component: InternshipProfComponent }
        ]
      },
     { 
        path: 'events', 
        component: EventsProfComponent,
        children: [
          { path: 'list', component: EventProfListComponent },
          { path: 'view/:id', component: EventProfDetailComponent },
          { path: 'invitations', component: ProfInvitationListComponent },
          { path: 'suggestions/my', component: ProfSuggestionListComponent },
          { path: 'suggestions/view/:id', component: ProfSuggestionDetailComponent },
          { path: 'suggestions/edit/:id', component: ProfSuggestionEditComponent },
          { path: 'suggestions/new', component: ProfSuggestionCreateComponent },
          { path: 'calendar', component: ProfEventCalendarComponent },
          { path: '', redirectTo: 'list', pathMatch: 'full' }
        ]
      },
      { path: 'establishment', component: TeacherProfileComponent },
      { path: 'ai', component: RagComponent },
      { path: 'teacher/:teacherId/profile', component: TeacherProfileComponent },
      { path: 'teacher/:teacherId/timetable', component: TeacherTimetableComponent },
      { path: '', redirectTo: 'home', pathMatch: 'full' } 
    ]
  }, 
  {
    path: 'company',
    children: [
      { path: 'home', component: CompanyComponent },
      {
        path: 'internship', children: [
          { path: 'lancer', component: LancerStageComponent },
          { path: 'edit/:id', component: LancerStageComponent },
          { path: 'gestion', component: GestionCandidaturesComponent },
          { path: 'voir-candidature/:id', component: VoirCandidatureComponent },
          { path: 'liste', component: ListeStagesComponent },
          { path: 'dashboard', component: DashboardEntrepriseComponent },
          { path: 'examiner-cv', component: ExaminerCvComponent },
          { path: '', component: InternshipAdminComponent }
        ]
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' }
    ]
  },


  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'events/view/:id', redirectTo: 'student/events/view/:id' },
  { path: 'support', component: SupportFormComponent, canActivate: [AuthGuard] },
  { path: 'statistics', component: StatsOverviewComponent, canActivate: [AuthGuard] },
  { path: '404', component: NotFoundComponent },
  { path: 'oauth-callback', component: OAuthCallbackComponent },
  { path: '404', component: NotFoundComponent },
  { path: '**', redirectTo: '/404' }];


@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
