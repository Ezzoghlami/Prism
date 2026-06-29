import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EventSuggestionCreateComponent } from './event-suggestion-create.component';

describe('EventSuggestionCreateComponent', () => {
  let component: EventSuggestionCreateComponent;
  let fixture: ComponentFixture<EventSuggestionCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [EventSuggestionCreateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EventSuggestionCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
