import { AfterViewInit, ChangeDetectorRef, Component, Inject } from '@angular/core';
import { Point, WeatherDataService } from '../services/weather-data.service';
import { Router } from '@angular/router';
import { AgChartsModule } from 'ag-charts-angular';
import { AgAxisLabelFormatterParams, AgBarSeriesOptions, AgBarSeriesTooltipRendererParams, AgCartesianChartOptions, 
          AgLineSeriesOptions, AgTooltipRendererResult} from 'ag-charts-community';
import { NgIf, CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-graph-deviations',
  imports: [AgChartsModule, NgIf, CommonModule, FormsModule],
  templateUrl: './graph-deviations.component.html',
  styleUrl: './graph-deviations.component.css'
})
export class GraphDeviationsComponent implements AfterViewInit
{
  public chartOptions = {} as AgCartesianChartOptions;

  // Has to appear before the getItemColor in the series definition
  getItemColor = () => 
    {
      return 'rgb(255, 50, 0)';
    };

  dynamicColor: string = this.getItemColor();

  lineSeries: AgLineSeriesOptions = 
  {
    type: 'line', 
    xKey: 'x', 
    yKey: 'y',
    yName: "Count",
    xName: "Deviation",
    stroke: this.dynamicColor,
  };

  period: number = 365 * 24 * 10 + 2 * 24; // 10 365-day years + 2 extra days for two leap years. There COULD be three if the start year is a leap year.
  startIndex: number = 0;
  numberOfHours: number = this.period;

  constructor(@Inject(DOCUMENT) private document: Document,
              public weatherDataService: WeatherDataService,
              private cdr: ChangeDetectorRef, 
              private router: Router)
  {
    
  }

  ngAfterViewInit(): void 
  {
    this.displayData();
  }

  displayData(): void
  {
    this.weatherDataService.getDeviations(this.startIndex, this.numberOfHours)
    console.log("Now graph the data");

    setTimeout(() => 
      {
        this.generateChart(this.weatherDataService.deviations);
        this.cdr.detectChanges();
    }, 0); // Minimum delay ensures DOM updates
  }




  generateChart(newData: Point[]): void 
    {
      const chartContainer = this.document.getElementById('chartContainer');
      if (!chartContainer) 
      {
        console.error("chartContainer element not found in the DOM. DOM might not be created yet?");
        return;
      } 
  
      this.chartOptions = 
      {
        legend: 
        {
          enabled: true,
        },
        background: 
        {
          fill: 'transparent'
        },
        data: newData, // Use the new dataset dynamically
        series: [this.lineSeries],
        axes: [
          {
            type: 'category',
            position: 'bottom',
            label: 
            {
              rotation: -90, // Rotate labels vertically
              fontSize: 12, // Adjust font size for readability
              fontWeight: 'bold', // Optional for clarity
            },
            title: 
            {
              text: 'Deviation', // Label for the bottom (x-axis)
              fontSize: 14,
              fontWeight: 'bold',
            },
          },
          {
            type: 'number',
            position: 'left',
            label: {
              fontSize: 12, // Adjust font size for readability
              fontWeight: 'bold', // Optional for clarity
            },
            title: {
              text: 'Count',
              fontSize: 14,
              fontWeight: 'bold',
            },
          },
        ],
        width: chartContainer.offsetWidth,
        height: chartContainer.offsetHeight,
      } as AgCartesianChartOptions;
    }

  

}
