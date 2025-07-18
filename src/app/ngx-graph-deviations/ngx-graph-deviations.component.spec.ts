import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NgxGraphDeviationsComponent } from './ngx-graph-deviations.component';

describe('NgxGraphDeviationsComponent', () => {
  let component: NgxGraphDeviationsComponent;
  let fixture: ComponentFixture<NgxGraphDeviationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgxGraphDeviationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NgxGraphDeviationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
