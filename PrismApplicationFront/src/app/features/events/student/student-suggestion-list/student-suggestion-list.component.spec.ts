import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StudentSuggestionListComponent } from './student-suggestion-list.component';

describe('StudentSuggestionListComponent', () => {
  let component: StudentSuggestionListComponent;
  let fixture: ComponentFixture<StudentSuggestionListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StudentSuggestionListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StudentSuggestionListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
