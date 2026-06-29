import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeacherCourseAssignmentComponent } from './teacher-course-assignment.component';

describe('TeacherCourseAssignmentComponent', () => {
  let component: TeacherCourseAssignmentComponent;
  let fixture: ComponentFixture<TeacherCourseAssignmentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherCourseAssignmentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TeacherCourseAssignmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
