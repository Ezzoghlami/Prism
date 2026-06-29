import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClassAutoCreateComponent } from './class-auto-create.component';

describe('ClassAutoCreateComponent', () => {
  let component: ClassAutoCreateComponent;
  let fixture: ComponentFixture<ClassAutoCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClassAutoCreateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClassAutoCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
