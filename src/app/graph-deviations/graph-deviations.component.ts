import { AfterViewInit, ChangeDetectorRef, Component, HostListener, Inject } from '@angular/core';
import { MonthlyAverage, PersistentAnomaly, Point, WeatherDataService } from '../services/weather-data.service';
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

  period: number = 365 * 24 * 10 + 2 * 24; // 10 365-day years + 2 extra days for two leap years. There COULD be three if the start year is a leap year.
  startIndex: number = 0;
  numberOfHours: number = this.period;
  dataType: string = '';
  noOfYears: number = 10;
  threshold: number = 20;   // 20-degree default threshold for persistent anomalies
  startRange: number = 0;
  endRange: number = 0;

  options: { value: string; label: string }[] = [];

  constructor(@Inject(DOCUMENT) private document: Document,
              public weatherDataService: WeatherDataService,
              private cdr: ChangeDetectorRef, 
              private router: Router)
  {
    this.dataType = this.weatherDataService.ANOMALY_AMPLITUDES;
    this.options = [
      { value: '', label: '-- Data Options --' },
      { value: this.weatherDataService.ANOMALY_AMPLITUDES, label: 'Anomaly amplitude distributions over 10-year periods' },
      { value: this.weatherDataService.PLOT_MONTHLY_MEANS, label: 'Means over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS, label: 'N-year running means over time' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_90YR, label: '90-year Anomaly Duration Distributions' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_30YR, label: '30-year Anomaly Duration Distributions' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR, label: '30-year Anomaly Duration Distributions by season' },
      { value: this.weatherDataService.PLOT_30_YEAR_SEASONAL_CYCLES, label: '30-year seasonal cycles' },
      { value: this.weatherDataService.RAW_DATA, label: 'Data plots' },
    ];
    this.startRange = 0;
    this.endRange = this.weatherDataService.hourlyData.length;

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
      this.weatherDataService.getDeviations(this.startIndex, this.numberOfHours, m);
      startYear = startYear + 10;
      //this.numberOfHours = this.numberOfHours + this.period;
    }
    console.log("Now graph the data");

    setTimeout(() => 
      {
        this.loadAnomalyAmplitudes();
        this.weatherDataService.computeMonthlyAverages();
        this.weatherDataService.computeNYearRunningMeans(this.noOfYears);
        this.weatherDataService.computeAnomalyDurations(20,  '1/1/1935', '3/18/2025');
        this.weatherDataService.computeAnomalyDurationDistribution();
    }, 0); // Minimum delay ensures DOM updates
  }

  /**
   * Gets the header text to appear at the top of the page depending upon what one is looking at
   * @returns header text string
   */
  getHeader(): string
  {
    if (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES)
    {
      return 'Anomaly Amplitudes from -' + this.weatherDataService.deviationRange + '°F to ' + this.weatherDataService.deviationRange + ' °F';
    }
    if (this.dataType === this.weatherDataService.PLOT_MONTHLY_MEANS)
    {
      return 'Monthly means from 1935 to 2024';
    }
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS)
    {
      return this.noOfYears.toString() + '-year monthly means';
    }
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_90YR)
    {
      return '90-year Anomaly Duration Distributions';
    }
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR)
    {
      return '30-year Anomaly Duration Distributions';
    }
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR)
    {
      return '30-year Anomaly Duration Distributions by Season';
    }
    if (this.dataType === this.weatherDataService.PLOT_30_YEAR_SEASONAL_CYCLES)
    {
      return '30-year Seasonal Cycles';
    }
    return '';
  }

  loadAnomalyAmplitudes(): void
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
    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                this.weatherDataService.LABELS[i], 
                                this.weatherDataService.monthlySeries[i].averages);
    }
  }

  loadNYearMonthlyAverages(): void
  {
    this.generateAveragesChart();
    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                this.weatherDataService.LABELS[i], 
                                this.weatherDataService.monthlyRunningMeanSeries[i].averages);
    }
  }

  load90yrAnomalyDurations(): void
  {
    this.weatherDataService.computeAnomalyDurations(this.threshold, '1/1/1935', '3/18/2025');
    this.weatherDataService.computeAnomalyDurationDistribution();
    this.generateDeviationChart();
    this.addDeviationLineSeries('rgb(255, 50, 0)', 'Positive Events', this.weatherDataService.positiveAnomalyDistribution);
    this.addDeviationLineSeries('rgb(0, 50, 255)', 'Negative Events', this.weatherDataService.negativeAnomalyDistribution);
  }

  load30yrAnomalyDurations(): void
  {
    let startDates: string[] = ['1/1/1935', '1/1/1965', '1/1/1995'];
    let endDates: string[] = ['1/1/1965', '1/1/1995', '1/1/2025'];
    this.weatherDataService.getAnomalyDistributions(this.threshold, startDates, endDates);
    this.generateDeviationChart();
    this.addDeviationLineSeries('rgb(255, 0, 0)', 'Positive Events 1935-1965', this.weatherDataService.positiveAnomalyDistributions[0]);
    this.addDeviationLineSeries('rgb(255, 100, 0)', 'Positive Events 1965-1995', this.weatherDataService.positiveAnomalyDistributions[1]);
    this.addDeviationLineSeries('rgb(255, 150, 0)', 'Positive Events 1995-2025', this.weatherDataService.positiveAnomalyDistributions[2]);
    this.addDeviationLineSeries('rgb(0, 0, 255)', 'Negative Events 1935-1965', this.weatherDataService.negativeAnomalyDistributions[0]);
    this.addDeviationLineSeries('rgb(0, 100, 255)', 'Negative Events 1965-1995', this.weatherDataService.negativeAnomalyDistributions[1]);
    this.addDeviationLineSeries('rgb(0, 150, 255)', 'Negative Events 1995-2025', this.weatherDataService.negativeAnomalyDistributions[2]);
  }

  onDropdownChange(event: Event) 
  {
    const selectElement = event.target as HTMLSelectElement;
    const selectedValue = selectElement.value;
  
    if (selectedValue) 
    {
      console.log('Selected value:', selectedValue);
      if (selectedValue === this.weatherDataService.ANOMALY_AMPLITUDES)
      {
        this.loadAnomalyAmplitudes();
      }
      else if (selectedValue === this.weatherDataService.PLOT_MONTHLY_MEANS)
      {
        this.loadMonthlyAverages();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS)
      {
        this.loadNYearMonthlyAverages();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_90YR)
      {
        this.load90yrAnomalyDurations();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_30YR)
      {
        this.load30yrAnomalyDurations();
      }
      else if (selectedValue === this.weatherDataService.RAW_DATA)
      {
        this.router.navigate(['/graph-data']);
      }

    }
  }

  onChangeOfYearsUpdate(event: Event): void
  {
    if (this.noOfYears > 45) this.noOfYears = 45;
    if (this.noOfYears < 2) this.noOfYears = 2;
    this.weatherDataService.computeNYearRunningMeans(this.noOfYears);
    this.loadNYearMonthlyAverages();
  }

  onChangeOfThresholdUpdate(event: Event): void
  {
    if (this.threshold < 0) this.threshold = 0;
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR)
    {
      this.load30yrAnomalyDurations();
      return;
    }
    this.weatherDataService.computeAnomalyDurations(this.threshold, '1/1/1935', '3/18/2025');
    this.weatherDataService.computeAnomalyDurationDistribution();
    this.load90yrAnomalyDurations();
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
            text: (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES) ? 'Anomaly Amplitude °F' : 
                                                'Duration in Hours with threshold ' + this.threshold + ' °F', // Label for the bottom (x-axis)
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
          nice: false,
          min: 0.8,
          label: {
            fontSize: 12, // Adjust font size for readability
            fontWeight: 'bold', // Optional for clarity
          },
          title: {
            text: 'Number of Occurances',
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
          return (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES) ? `Anomaly Amplitude: ${params.datum[params.xKey]} °F<br>${seriesName}: ${value}` :
                                    `Number of ${seriesName} <br>with duration ${params.datum[params.xKey]} hrs: ${value}`;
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
