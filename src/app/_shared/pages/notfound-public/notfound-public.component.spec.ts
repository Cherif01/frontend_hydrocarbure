import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotfoundPublicComponent } from './notfound-public.component';

describe('NotfoundPublicComponent', () => {
  let component: NotfoundPublicComponent;
  let fixture: ComponentFixture<NotfoundPublicComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotfoundPublicComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotfoundPublicComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
