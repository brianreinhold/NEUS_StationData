import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GraphDeviationsComponent } from './graph-deviations.component';

describe('GraphDeviationsComponent', () => {
  let component: GraphDeviationsComponent;
  let fixture: ComponentFixture<GraphDeviationsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GraphDeviationsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GraphDeviationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
