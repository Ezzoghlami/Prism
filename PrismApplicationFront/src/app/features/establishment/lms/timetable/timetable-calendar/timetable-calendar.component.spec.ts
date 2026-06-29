import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TimetableCalendarComponent } from './timetable-calendar.component';

describe('TimetableCalendarComponent', () => {
  let component: TimetableCalendarComponent;
  let fixture: ComponentFixture<TimetableCalendarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TimetableCalendarComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TimetableCalendarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
