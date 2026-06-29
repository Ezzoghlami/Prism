import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { EventsStudentComponent } from './student/events.component';
import { EventsProfComponent } from './prof/prof.component';
import { EventsAdminComponent } from './admin/admin.component';
import { EventListComponent } from './admin/event-list/event-list.component';
import { EventDetailComponent } from './admin/event-detail/event-detail.component';
import { EventCreateComponent } from './admin/event-create/event-create.component';
import { EventEditComponent } from './admin/event-edit/event-edit.component';
import { EventEditRoomComponent } from './admin/event-edit-room/event-edit-room.component';
import { EventEditTargetComponent } from './admin/event-edit-target/event-edit-target.component';
import { EventInvitationComponent } from './admin/event-invitation/event-invitation.component';
import { EventFollowUpComponent } from './admin/event-follow-up/event-follow-up.component';
import { EventStudentListComponent } from './student/event-student-list/event-student-list.component';
import { StudentInvitationListComponent } from './student/student-invitation-list/student-invitation-list.component';
import { StudentSuggestionListComponent } from './student/student-suggestion-list/student-suggestion-list.component';
import { EventSuggestionCreateComponent } from './student/event-suggestion-create/event-suggestion-create.component';
import { EventCalendarViewComponent } from './student/event-calendar-view/event-calendar-view.component';
import { StudentSuggestionDetailComponent } from './student/student-suggestion-detail/student-suggestion-detail.component';
import { StudentSuggestionEditComponent } from './student/student-suggestion-edit/student-suggestion-edit.component';
import { EventStudentDetailComponent } from './student/event-student-detail/event-student-detail.component';
import { HostInviteModalComponent } from './admin/host-invite-modal/host-invite-modal.component';
import { ProfSuggestionListComponent } from './prof/prof-suggestion-list/prof-suggestion-list.component';
import { ProfInvitationListComponent } from './prof/prof-invitation-list/prof-invitation-list.component';
import { EventProfListComponent } from './prof/event-prof-list/event-prof-list.component';
import { EventProfDetailComponent } from './prof/event-prof-detail/event-prof-detail.component';
import { ProfSuggestionDetailComponent } from './prof/prof-suggestion-detail/prof-suggestion-detail.component';
import { ProfSuggestionEditComponent } from './prof/prof-suggestion-edit/prof-suggestion-edit.component';
import { ProfSuggestionCreateComponent } from './prof/prof-suggestion-create/prof-suggestion-create.component';
import { ProfEventCalendarComponent } from './prof/prof-event-calendar/prof-event-calendar.component';
import { AdminSuggestionListComponent } from './admin/suggestion-list/admin-suggestion-list.component';
import { AdminSuggestionDetailComponent } from './admin/suggestion-detail/admin-suggestion-detail.component';

@NgModule({
  declarations: [
    EventsStudentComponent,
    EventsProfComponent,
    EventsAdminComponent,
    EventListComponent,
    EventDetailComponent,
    EventCreateComponent,
    EventEditComponent,
    EventEditRoomComponent,
    EventEditTargetComponent,
    EventInvitationComponent,
    EventFollowUpComponent,
    EventStudentListComponent,
    StudentInvitationListComponent,
    StudentSuggestionListComponent,
    EventSuggestionCreateComponent,
    EventCalendarViewComponent,
    StudentSuggestionDetailComponent,
    StudentSuggestionEditComponent,
    EventStudentDetailComponent,
    HostInviteModalComponent,
    ProfSuggestionListComponent,
    ProfInvitationListComponent,
    EventProfListComponent,
    EventProfDetailComponent,
    ProfSuggestionDetailComponent,
    ProfSuggestionEditComponent,
    ProfSuggestionCreateComponent,
    ProfEventCalendarComponent,
    AdminSuggestionListComponent,
    AdminSuggestionDetailComponent
  ],
  imports: [
    SharedModule,
    FormsModule,
    ReactiveFormsModule
  ],
  exports: [
    EventsStudentComponent,
    EventsProfComponent,
    EventsAdminComponent,
    EventListComponent,
    EventDetailComponent
  ]
})
export class EventsModule { }
