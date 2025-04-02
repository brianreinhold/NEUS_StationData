import { AfterViewInit, ChangeDetectorRef, Component, HostListener, Inject } from '@angular/core';
import { MonthlyAverage, Point, WeatherDataService } from '../services/weather-data.service';
import { Router } from '@angular/router';
import { AgChartsModule } from 'ag-charts-angular';
import { AgAxisLabelFormatterParams, AgCharts, AgCartesianChartOptions, 
          AgLineSeriesOptions, AgLineSeriesTooltipRendererParams, AgTooltipRendererResult} from 'ag-charts-community';
import { NgIf, CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';

const PLOT_DEVIATIONS: string = 'plotDeviations'
const PLOT_MONTHLY_MEANS: string = 'plotMonthlyMeans';
const PLOT_10_YEAR_MONTHLY_MEANS: string = 'plot10yearMonthlyMeans'
const RAW_DATA: string = 'rawData';

@Component({
  selector: 'app-graph-deviations',
  imports: [AgChartsModule, NgIf, CommonModule, FormsModule],
  templateUrl: './graph-deviations.component.html',
  styleUrl: './graph-deviations.component.css'
})
export class GraphDeviationsComponent implements AfterViewInit
{
  public chartOptions = {} as AgCartesianChartOptions;

  period: number = 365 * 24 * 10 + 2 * 24; // 10 365-day years + 2 extra days for two leap years. There COULD be three if the start year is a leap year.
  startIndex: number = 0;
  numberOfHours: number = this.period;
  dataType: string = PLOT_DEVIATIONS;

  options = [
    { value: '', label: '-- Data Options --' },
    { value: PLOT_DEVIATIONS, label: 'Anomaly distribution over 10-year periods' },
    { value: PLOT_MONTHLY_MEANS, label: 'Monthly means over time' },
    { value: PLOT_10_YEAR_MONTHLY_MEANS, label: 'Monthly 10-year running means over time' },
    { value: RAW_DATA, label: 'Go to data page' },
  ];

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
        this.loadDeviations();
        this.weatherDataService.computeMonthlyAverages();
    }, 0); // Minimum delay ensures DOM updates
  }

  getHeader(): string
  {
    if (this.dataType === PLOT_DEVIATIONS)
    {
      return 'Deviations from -' + this.weatherDataService.deviationRange + '°F to ' + this.weatherDataService.deviationRange + ' °F';
    }
    if (this.dataType === PLOT_MONTHLY_MEANS)
    {
      return 'Monthly means from 1935 to 2024';
    }
    if (this.dataType === PLOT_10_YEAR_MONTHLY_MEANS)
    {
      return '10-year monthly means';
    }
    return '';
  }

  loadDeviations(): void
  {
    this.generateDeviationChart();
    //console.log('Sample data:', this.weatherDataService.deviations[0].slice(0, 10));
    this.addDeviationLineSeries('rgb(255, 50, 0)', '1935-1945', this.weatherDataService.deviations[0]);
    this.addDeviationLineSeries('rgb(255, 100, 0)', '1945-1955', this.weatherDataService.deviations[1]);
    this.addDeviationLineSeries('rgb(255, 200, 0)', '1955-1965', this.weatherDataService.deviations[2]);
    this.addDeviationLineSeries('rgb(100, 200, 0)', '1965-1975', this.weatherDataService.deviations[3]);
    this.addDeviationLineSeries('rgb(0, 150, 0)', '1975-1985', this.weatherDataService.deviations[4]);
    this.addDeviationLineSeries('rgb(0, 100, 100)', '1985-1995', this.weatherDataService.deviations[5]);
    this.addDeviationLineSeries('rgb(0, 100, 200)', '1995-2005', this.weatherDataService.deviations[6]);
    this.addDeviationLineSeries('rgb(0, 0, 255)', '2005-2015', this.weatherDataService.deviations[7]);
    this.addDeviationLineSeries('rgb(0, 0, 150)', '2015-2025', this.weatherDataService.deviations[8]);
    this.cdr.detectChanges();
  }

  loadMonthlyAverages(): void
  {
    this.generateAveragesChart();
    this.addAverageLineSeries('rgb(0, 50, 255)', 'January', this.weatherDataService.monthlySeries[0].averages);
    this.addAverageLineSeries('rgb(0, 0, 150)', 'February', this.weatherDataService.monthlySeries[1].averages);
    this.addAverageLineSeries('rgb(0, 100, 200)', 'March', this.weatherDataService.monthlySeries[2].averages);
    this.addAverageLineSeries('rgb(0, 100, 100)', 'April', this.weatherDataService.monthlySeries[3].averages);
    this.addAverageLineSeries('rgb(0, 170, 0)', 'May', this.weatherDataService.monthlySeries[4].averages);
    this.addAverageLineSeries('rgb(200, 200, 0)', 'June', this.weatherDataService.monthlySeries[5].averages);
    this.addAverageLineSeries('rgb(255, 100, 0)', 'July', this.weatherDataService.monthlySeries[6].averages);
    this.addAverageLineSeries('rgb(255, 50, 0)', 'August', this.weatherDataService.monthlySeries[7].averages);
    this.addAverageLineSeries('rgb(255, 50, 200)', 'September', this.weatherDataService.monthlySeries[8].averages);
    this.addAverageLineSeries('rgb(150, 100, 200)', 'October', this.weatherDataService.monthlySeries[9].averages);
    this.addAverageLineSeries('rgb(60, 115, 170)', 'November', this.weatherDataService.monthlySeries[10].averages);
    this.addAverageLineSeries('rgb(0, 70, 35)', 'December', this.weatherDataService.monthlySeries[11].averages);
  }

  load10YearMonthlyAverages(): void
  {
    this.generateAveragesChart();
    this.addAverageLineSeries('rgb(0, 50, 255)', 'January', this.weatherDataService.monthly10yearSeries[0].averages);
    this.addAverageLineSeries('rgb(0, 0, 150)', 'February', this.weatherDataService.monthly10yearSeries[1].averages);
    this.addAverageLineSeries('rgb(0, 100, 200)', 'March', this.weatherDataService.monthly10yearSeries[2].averages);
    this.addAverageLineSeries('rgb(0, 100, 100)', 'April', this.weatherDataService.monthly10yearSeries[3].averages);
    this.addAverageLineSeries('rgb(0, 170, 0)', 'May', this.weatherDataService.monthly10yearSeries[4].averages);
    this.addAverageLineSeries('rgb(200, 200, 0)', 'June', this.weatherDataService.monthly10yearSeries[5].averages);
    this.addAverageLineSeries('rgb(255, 100, 0)', 'July', this.weatherDataService.monthly10yearSeries[6].averages);
    this.addAverageLineSeries('rgb(255, 50, 0)', 'August', this.weatherDataService.monthly10yearSeries[7].averages);
    this.addAverageLineSeries('rgb(255, 50, 200)', 'September', this.weatherDataService.monthly10yearSeries[8].averages);
    this.addAverageLineSeries('rgb(150, 100, 200)', 'October', this.weatherDataService.monthly10yearSeries[9].averages);
    this.addAverageLineSeries('rgb(60, 115, 170)', 'November', this.weatherDataService.monthly10yearSeries[10].averages);
    this.addAverageLineSeries('rgb(0, 70, 35)', 'December', this.weatherDataService.monthly10yearSeries[11].averages);
  }

  onDropdownChange(event: Event) 
  {
    const selectElement = event.target as HTMLSelectElement;
    const selectedValue = selectElement.value;
  
    if (selectedValue) 
    {
      console.log('Selected value:', selectedValue);
      if (selectedValue === PLOT_DEVIATIONS)
      {
        this.loadDeviations();
      }
      else if (selectedValue === PLOT_MONTHLY_MEANS)
      {
        this.loadMonthlyAverages();
      }
      else if (selectedValue === PLOT_10_YEAR_MONTHLY_MEANS)
      {
        this.load10YearMonthlyAverages();
      }
      else if (selectedValue === RAW_DATA)
      {
        this.router.navigate(['/graph-data']);
      }

    }
  }

  generateDeviationChart(): void 
  {
    const chartContainer2 = this.document.getElementById('chartContainer2');
    if (!chartContainer2) 
    {
      console.error("chartContainer2 element not found in the DOM. DOM might not be created yet?");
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
            text: 'Deviation °F', // Label for the bottom (x-axis)
            fontSize: 14,
            fontWeight: 'bold',
          },
          gridStyle: // For lower axis
          {
            stroke: '#a0a0a0',
            lineDash: [], // Solid lines
          },
          gridLine:
          {
            enabled: true,
            style:[
            {
              stroke: '#d0d0d0',
              lineDash: [], // Solid lines
            }]
          },

        },
        {
          type: 'log',
          position: 'left',
          base: 2,
          min: 0.8,
          label: {
            fontSize: 12, // Adjust font size for readability
            fontWeight: 'bold', // Optional for clarity
          },
          title: {
            text: 'Count',
            fontSize: 14,
            fontWeight: 'bold',
          },
          line:
          {
            enabled: true,
            stroke: '#a0a0a0',
          },
          gridLine: // For horizontal lines
          {
            style:[
              {
              stroke: '#d0d0d0',
              lineDash: [], // Solid lines
              }]
          },         
        },
      ],
      width: chartContainer2.offsetWidth,
      height: chartContainer2.offsetHeight,
    } as AgCartesianChartOptions;
  }

  addDeviationLineSeries(color: string, seriesName: string, newData: Point[]): void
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
          let value = params.datum[params.yKey] || 0; // Handle undefined values gracefully
          if (value === 0.8) {
            value = 0; // Replace 0.8 with 0
          }
          return `Deviation: ${params.datum[params.xKey]} °F<br>${seriesName}: ${value}`;
        },
      },
    };
  
    // Add the new series to the chart options
    this.chartOptions.series = [...(this.chartOptions.series || []), newLineSeries];
  }

  generateAveragesChart(): void 
  {
    const chartContainer2 = this.document.getElementById('chartContainer2');
    if (!chartContainer2) 
    {
      console.error("chartContainer2 element not found in the DOM. DOM might not be created yet?");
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
            text: 'Year', // Label for the bottom (x-axis)
            fontSize: 14,
            fontWeight: 'bold',
          },
          gridStyle: // For lower axis
          {
            stroke: '#a0a0a0',
            lineDash: [], // Solid lines
          },
          gridLine:
          {
            enabled: true,
            style:[
            {
              stroke: '#d0d0d0',
              lineDash: [], // Solid lines
            }]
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
            text: 'Temperature °F',
            fontSize: 14,
            fontWeight: 'bold',
          },
          line:
          {
            enabled: true,
            stroke: '#a0a0a0',
          },
          gridLine: // For horizontal lines
          {
            style:[
              {
              stroke: '#d0d0d0',
              lineDash: [], // Solid lines
              }]
          },         
        },
      ],
      width: chartContainer2.offsetWidth,
      height: chartContainer2.offsetHeight,
    } as AgCartesianChartOptions;
  }

  addAverageLineSeries(color: string, seriesName: string, newData: MonthlyAverage[]): void
  {
    const seriesKey: string = `series${this.chartOptions.series!.length + 1}`; // Create a unique key dynamically
  
    if (!this.chartOptions.data || this.chartOptions.data.length === 0) 
    {
      this.chartOptions.data = newData.map(average => ({
        year: average.year, // Ensure xKey exists
        [seriesKey]: average.temperature, // Create the dynamic key for the series
      }));
    } 
    else 
    {
      this.chartOptions.data = this.chartOptions.data.map((existingAverage, index) => ({
        ...existingAverage,
        [seriesKey]: newData[index]?.temperature, // Safely map the new data
      }));
    }
  
    // Create a new line series referencing the dynamic key
    const newLineSeries: AgLineSeriesOptions = {
      type: 'line',
      xKey: 'year',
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
    };
  
    // Add the new series to the chart options
    this.chartOptions.series = [...(this.chartOptions.series || []), newLineSeries];
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void 
  {
    const chartContainer2 = this.document.getElementById('chartContainer2');
    if (chartContainer2) 
    {
      this.chartOptions = 
      {
        ...this.chartOptions,
        width: chartContainer2.offsetWidth,
        height: chartContainer2.offsetHeight
      };
    }
  }

}
