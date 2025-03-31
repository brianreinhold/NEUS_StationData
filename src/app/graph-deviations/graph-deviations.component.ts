import { AfterViewInit, ChangeDetectorRef, Component, HostListener, Inject } from '@angular/core';
import { Point, WeatherDataService } from '../services/weather-data.service';
import { Router } from '@angular/router';
import { AgChartsModule } from 'ag-charts-angular';
import { AgAxisLabelFormatterParams, AgCharts, AgCartesianChartOptions, 
          AgLineSeriesOptions, AgLineSeriesTooltipRendererParams, AgTooltipRendererResult} from 'ag-charts-community';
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

  // lineSeries: AgLineSeriesOptions = 
  // {
  //   type: 'line', 
  //   xKey: 'x', 
  //   yKey: 'y',
  //   yName: "Count",
  //   xName: "Deviation",
  //   stroke: 'rgb(255, 50, 0)',
  //   tooltip: 
  //   {
  //     renderer: (params: AgLineSeriesTooltipRendererParams<any>): string | AgTooltipRendererResult => {
  //       //console.log(params);
  //       const value: number = params.datum[params.yKey];
  //       const cnt: string = 
  //         (value === 0.9) ? 'Count: 0' : `Count: ${value}`;
  //       const dateValue: string = "Deviation: " + params.datum[params.xKey] + " °F";
  //       return `&nbsp;&nbsp;${dateValue}&nbsp;&nbsp;<br>&nbsp;&nbsp;${cnt}&nbsp;&nbsp;`;
  //     },
  //   },
  // };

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
    let startYear: number = 1935;
    this.numberOfHours = this.period;
    for ( let m: number = 0; m < 9; m++)
    {
      //console.log("Compute deviations from " + this.startIndex + " to " + this.numberOfHours)
      this.startIndex = this.weatherDataService.getIndexFromDate("1/1/" + startYear.toString());
      this.weatherDataService.getDeviations(this.startIndex, this.numberOfHours, m)
      startYear = startYear + 10;
      //this.numberOfHours = this.numberOfHours + this.period;
    }
    console.log("Now graph the data");

    setTimeout(() => 
      {

        this.generateChart();
        //console.log('Sample data:', this.weatherDataService.deviations[0].slice(0, 10));
        this.addNewLineSeries('rgb(255, 50, 0)', '1935-1945', this.weatherDataService.deviations[0]);
        this.addNewLineSeries('rgb(255, 100, 0)', '1945-1955', this.weatherDataService.deviations[1]);
        this.addNewLineSeries('rgb(255, 200, 0)', '1955-1965', this.weatherDataService.deviations[2]);
        this.addNewLineSeries('rgb(100, 200, 0)', '1965-1975', this.weatherDataService.deviations[3]);
        this.addNewLineSeries('rgb(0, 150, 0)', '1975-1985', this.weatherDataService.deviations[4]);
        this.addNewLineSeries('rgb(0, 100, 100)', '1985-1995', this.weatherDataService.deviations[5]);
        this.addNewLineSeries('rgb(0, 100, 200)', '1995-2005', this.weatherDataService.deviations[6]);
        this.addNewLineSeries('rgb(0, 0, 255)', '2005-2015', this.weatherDataService.deviations[7]);
        this.addNewLineSeries('rgb(255, 0, 200)', '2015-2025', this.weatherDataService.deviations[8]);

        this.cdr.detectChanges();
    }, 0); // Minimum delay ensures DOM updates
  }

  generateChart(): void 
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
      data: [], // Use the new dataset dynamically
      series: [],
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
          type: 'log',
          position: 'left',
          min: .9,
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

  addNewLineSeries(color: string, seriesName: string, newData: Point[]): void
  {
    const seriesKey: string = `series${this.chartOptions.series!.length + 1}`; // Create a unique key dynamically
  
    if (!this.chartOptions.data || this.chartOptions.data.length === 0) 
    {
      this.chartOptions.data = newData.map(point => ({
        x: point.x, // Ensure xKey exists
        [seriesKey]: point.y, // Create the dynamic key for the series
      }));
    } 
    else 
    {
      this.chartOptions.data = this.chartOptions.data.map((existingPoint, index) => ({
        ...existingPoint,
        [seriesKey]: newData[index]?.y, // Safely map the new data
      }));
    }
  
    // Create a new line series referencing the dynamic key
    const newLineSeries: AgLineSeriesOptions = {
      type: 'line',
      xKey: 'x',
      yKey: seriesKey, // Reference the new dynamic key
      yName: seriesName,
      stroke: color,
      marker: {
        shape: 'circle', // Shape of the marker (default is 'circle')
        size: 6, // Size of the marker
        fill: color, // Color of the marker (data point circle)
        stroke: color, // Outline of the marker
        strokeWidth: 1, // Width of the outline
      },
      tooltip: {
        renderer: (params: AgLineSeriesTooltipRendererParams<Point>): string => {
          const value = params.datum[params.yKey] || 0; // Handle undefined values gracefully
          return `Deviation: ${params.datum[params.xKey]} °F<br>${seriesName}: ${value}`;
        },
      },
    };
  
    // Add the new series to the chart options
    this.chartOptions.series = [...(this.chartOptions.series || []), newLineSeries];
  }

  // createLineSeries(color: string, yKey: string, yName: string): AgLineSeriesOptions
  // {
  //   let lineSeries: AgLineSeriesOptions = 
  //   {
  //     type: 'line', 
  //     xKey: 'x', 
  //     yKey: yKey,
  //     yName: yName,
  //     xName: "Deviation",
  //     stroke: color,
  //     tooltip: 
  //     {
  //       renderer: (params: AgLineSeriesTooltipRendererParams<any>): string | AgTooltipRendererResult => {
  //         //console.log(params);
  //         const value: number = params.datum[params.yKey];
  //         const cnt: string = 
  //           (value === 0.9) ? 'Count: 0' : `Count: ${value}`;
  //         const dateValue: string = "Deviation: " + params.datum[params.xKey] + " °F";
  //         return `&nbsp;&nbsp;${dateValue}&nbsp;&nbsp;<br>&nbsp;&nbsp;${cnt}&nbsp;&nbsp;`;
  //       },
  //     },
  //   };
  //   return lineSeries;
  // }

  // addSeriesToChart(lineSeries: AgLineSeriesOptions, data: Point[]): void 
  // {
  //   // Update the data dynamically
  //   this.chartOptions = 
  //   {
  //     ...this.chartOptions, // Spread the existing chart options
  //     data: [...this.chartOptions.data || [], // Merge previous data points
  //            ...data], // add new data
  //     series: [
  //       ...(this.chartOptions.series || []), // Spread existing series (the || [] assures an empty array is provided if there is no series yet)
  //       lineSeries, // Add the new series
  //     ],
  //   };
  // }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void 
  {
    const chartContainer = this.document.getElementById('chartContainer');
    if (chartContainer) 
    {
      this.chartOptions = 
      {
        ...this.chartOptions,
        width: chartContainer.offsetWidth,
        height: chartContainer.offsetHeight
      };
    }
  }

}
