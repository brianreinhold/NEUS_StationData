import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { WeatherDataService } from './services/weather-data.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'Mount Washington Weather';

  constructor(private weatherData: WeatherDataService,
              private router: Router)
  {
    this.displayTemperatures();
  }

  async displayTemperatures(): Promise<void>
  {
    this.router.navigate(['/ngx-graph-data'])
  }
}
