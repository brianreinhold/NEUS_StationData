import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NgxGraphDataComponent } from './ngx-graph-data.component';

describe('NgxGraphDataComponent', () => {
  let component: NgxGraphDataComponent;
  let fixture: ComponentFixture<NgxGraphDataComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgxGraphDataComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NgxGraphDataComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
