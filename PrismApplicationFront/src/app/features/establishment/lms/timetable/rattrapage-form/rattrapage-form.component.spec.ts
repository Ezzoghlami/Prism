import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RattrapageFormComponent } from './rattrapage-form.component';

describe('RattrapageFormComponent', () => {
  let component: RattrapageFormComponent;
  let fixture: ComponentFixture<RattrapageFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RattrapageFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RattrapageFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
