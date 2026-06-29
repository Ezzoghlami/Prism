import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StudentInvitationListComponent } from './student-invitation-list.component';

describe('StudentInvitationListComponent', () => {
  let component: StudentInvitationListComponent;
  let fixture: ComponentFixture<StudentInvitationListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StudentInvitationListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StudentInvitationListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
