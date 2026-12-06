import { ChangeDetectorRef, Component, DOCUMENT, HostListener, Inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { FieldData, MonthlyAverage, MonthlySeries, MSMTS_PER_DAY, Point, WeatherDataService } from '../services/weather-data.service';
import { FormsModule } from '@angular/forms';

import { NgxChartsModule } from '@swimlane/ngx-charts';

interface NgxPoint {
  name: string | number; // x-axis value
  value: number;         // y-axis value
}

interface NgxSeries {
  name: string;      // label for the line
  series: NgxPoint[] // array of points
}

@Component({
  selector: 'app-ngx-graph-deviations',
  imports: [FormsModule, NgxChartsModule],
  templateUrl: './ngx-graph-deviations.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './ngx-graph-deviations.component.css'
})
export class NgxGraphDeviationsComponent {

  private tickCounter: number = 0;  // Print every nth label

  period: number = 365 * MSMTS_PER_DAY * 10 + 2 * MSMTS_PER_DAY; // 10 365-day years + 2 extra days for two leap years. There COULD be three if the start year is a leap year.
  lowerCount: number = -70;
  upperCount: number = 70;
  startIndex: number = 0;
  numberOfHours: number = this.period;
  dataType: string = '';
  noOfYears: number = 1;
  noOfBins: number = 1;
  threshold: number = 20;   // 20-degree default threshold for persistent anomalies
  upperRange: number = 0;
  selectSeason: boolean[] = [true, false, false, false]; // winter, spring, summer, fall

  deviationLineData: NgxSeries[] = [];  // We will use this to display the legend allowing us to toggle lines and keep the original legend
  deviationCustomColors: { name: string; value: string; enabled: boolean }[] = []; // We will use this to display the legend

  deviationLineDataFiltered: NgxSeries[] = [];  // Filtered version which is used in order to turn off lines
  deviationCustomColorsFiltered: { name: string; value: string; enabled: boolean }[] = [];  // ngx-charts uses this to color the lines that are currently displayed

  averageLineData: NgxSeries[] = [];  // We will use this to display the legend allowing us to toggle lines and keep the original legend
  averageCustomColors: { name: string; value: string; enabled: boolean }[] = []; // We will use this to display the legend

  averageLineDataFiltered: NgxSeries[] = [];  // Filtered version which is used in order to turn off lines
  averageCustomColorsFiltered: { name: string; value: string; enabled: boolean }[] = [];  // ngx-charts uses this to color the lines that are currently displayed

  xAxisLabel: string = '';
  yAxisLabel: string = '';

  options: { value: string; label: string }[] = [];

  constructor(@Inject(DOCUMENT) private document: Document,
              public weatherDataService: WeatherDataService,
              private cdr: ChangeDetectorRef, 
              private router: Router)
  {
    this.lowerCount = 0;
    this.upperCount = 2 * this.weatherDataService.deviationRange + 1;
    this.dataType = this.weatherDataService.ANOMALY_AMPLITUDES;
    this.options = [
      { value: '', label: '-- Data Options --' },
      { value: this.weatherDataService.ANOMALY_AMPLITUDES, label: 'Anomaly amplitude distributions over 10-year periods' },
      { value: this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS, label: '30-year Anomaly amplitude distributions by season' },
      { value: this.weatherDataService.ANOMALY_AMPLITUDES_AVE_DIFFS_30_YRS, label: 'Running bin-mean differences: (last 30 yrs - first 30 yrs) Seasons' },
      { value: this.weatherDataService.PLOT_MONTHLY_MEANS, label: 'Mean temperature over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS, label: 'N-year running mean temperature over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS, label: 'N-year running mean temperature departure over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_VARIANCES, label: 'N-year running mean temperature variances over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_VARIANCE_DEVS, label: 'N-year running mean temperature variance departures over time' },
      //{ value: this.weatherDataService.PLOT_MONTHLY_MEAN_WINDS, label: 'Mean wind over time' },
      //{ value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS, label: 'N-year running mean wind over time' },
      //{ value: this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS, label: 'N-year running mean wind variances over time' },
/*       { value: this.weatherDataService.ANOMALY_DURATIONS_90YR, label: '90-year Anomaly Duration Distributions' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_30YR, label: '30-year Anomaly Duration Distributions' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR, label: '90-year Anomaly Duration Distributions by season' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR, label: '30-year Anomaly Duration Distributions by season' },
      { value: this.weatherDataService.PLOT_SEASONAL_CYCLES, label: 'Seasonal temperature cycles' }, */
      //{ value: this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND, label: 'Seasonal wind speed cycles' },
      { value: this.weatherDataService.RAW_DATA, label: 'Data plots' },
    ];
  }

  ngAfterViewInit(): void 
  {
    this.displayData();
    //this.weatherDataService.removeTrend();
  }

  exportChartAsSVG(): void 
  {
    const filename: string = `${this.getHeader()} for_station ${this.weatherDataService.stationName}.svg`;
    
    // Use setTimeout to ensure the DOM is stable before capturing
    setTimeout(() => {
      const chartContainer = document.querySelector('.chart-container') as HTMLElement;
      const originalSvg = chartContainer?.querySelector('svg') as SVGSVGElement;

      if (!chartContainer || !originalSvg) {
        console.error('SVG element not found');
        return;
      }

      // 1. CLONE IT: Logic now acts on 'svgClone' (the export) only
      const svgClone = originalSvg.cloneNode(true) as SVGSVGElement;

      // 2. DIMENSIONS: Measure the original (visible) element for accuracy
      const originalRect: DOMRect = originalSvg.getBoundingClientRect();
      const extraSpace: number = 12;
      const newHeight: number = originalRect.height + extraSpace;
      const width: number = originalRect.width;

      // 3. SET ATTRIBUTES & VIEWBOX: Essential for Word scaling and layout
      svgClone.setAttribute('width', width.toString());
      svgClone.setAttribute('height', newHeight.toString());
      svgClone.setAttribute('viewBox', `0 0 ${width} ${newHeight}`);
      svgClone.setAttribute('overflow', 'visible');

      // 4. STYLE AXIS TITLES: Using Presentational Attributes for Word compatibility
      const axisTitles = svgClone.querySelectorAll<SVGTextElement>('g.axis > g:last-child > text');
      axisTitles.forEach((el: SVGTextElement) => {
        el.setAttribute('font-size', '32');
        el.setAttribute('font-family', 'Times New Roman');
        el.style.fontSize = '32px';
        el.style.fontFamily = '"Times New Roman", Times, serif';
      });

      // 5. DROP X-AXIS TITLE: Moves the label down into the new height buffer
      const xAxisTitle = svgClone.querySelector<SVGTextElement>('g.x.axis > g:last-child > text');
      if (xAxisTitle) {
        xAxisTitle.setAttribute('dy', '0.4em'); 
      }

      // 6. STYLE TICKS (Numbers/Dates)
      const ticks = svgClone.querySelectorAll<SVGTextElement>('.tick text');
      ticks.forEach((el: SVGTextElement) => {
        el.setAttribute('font-size', '24');
        el.setAttribute('font-family', 'Times New Roman');
        el.style.fontSize = '24px';
        el.style.fontFamily = '"Times New Roman", Times, serif';
      });

      // 7. GRIDLINES: Target specifically within the clone to avoid UI flickering
      const gridLines = svgClone.querySelectorAll<SVGPathElement>('.gridline-path-vertical, .gridline-path-horizontal');
      gridLines.forEach((line: SVGPathElement) => {
        line.setAttribute('stroke', '#ccc');
        line.setAttribute('stroke-width', '1');
        line.setAttribute('opacity', '1');
        line.style.display = 'inline';
      });

      // 8. CLEANUP: Remove interactive layers that shouldn't be in a static export
      const hoverLayers = svgClone.querySelectorAll('.tooltip, .active, .line-highlight, .circle');
      hoverLayers.forEach((el: Element) => el.remove());

      // 9. SERIALIZE & DOWNLOAD
      const serializer = new XMLSerializer();
      const svgData: string = serializer.serializeToString(svgClone);
      const blob: Blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url: string = URL.createObjectURL(blob);

      const link: HTMLAnchorElement = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);
    }, 0);
  }

  displayData(): void
  {
    let startYear: number = 1935;
    this.numberOfHours = this.period;
    // Compute anomaly distribution for 9 10 year periods
    for ( let m: number = 0; m < 9; m++)
    {
      //console.log("Compute deviations from " + this.startIndex + " to " + this.numberOfHours)
      this.startIndex = this.weatherDataService.getIndexFromDate(startYear.toString() + '-1-1');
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
      return 'Anomaly Amplitudes from ' + (-this.weatherDataService.deviationRange + this.lowerCount) + '°F to ' + 
                                          + (-this.weatherDataService.deviationRange + this.upperCount) + ' °F';
    }
    if (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS)
    {
      return 'Departures from normal distribution';
    }
    if (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_AVE_DIFFS_30_YRS )
    {
      return this.noOfBins + '-bin average diffs in departures from normal dist between last and first 30 years'
    }
    if (this.dataType === this.weatherDataService.PLOT_MONTHLY_MEANS) return 'Monthly means from 1935 to 2024';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS) return this.noOfYears.toString() + '-year temperature means';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS) return this.noOfYears.toString() + '-year temperature mean departures';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES) return this.noOfYears.toString() + '-year temperature variances';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCE_DEVS) return this.noOfYears.toString() + '-year temperature variance departures';
    if (this.dataType === this.weatherDataService.PLOT_MONTHLY_MEAN_WINDS) return 'Mean winds from 1935 to 2024';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS) return this.noOfYears.toString() + '-year wind speed means';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS) return this.noOfYears.toString() + '-year wind speed variances';
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_90YR) return '90-year Anomaly Duration Distributions';
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR) return '30-year Anomaly Duration Distributions';
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR) return '90-year Anomaly Duration Distributions by Season';
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR) return '30-year Anomaly Duration Distributions by Season';
    if (this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES) return 'Seasonal Temperature Cycles';
    if (this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND) return 'Seasonal Wind Speed Cycles';

    return '';
  }

  loadAnomalyAmplitudes(): void
  {
    this.lowerCount = this.findIndexOfFirstY2D(this.weatherDataService.deviations, 1);
    this.upperCount = this.findIndexOfLastY2D(this.weatherDataService.deviations, 1);
    console.log('Range:' + this.lowerCount + ' to ' + this.upperCount);

    const labels: string[] = [
      '1935-1945', '1945-1955', '1955-1965', 
      '1965-1975', '1975-1985', '1985-1995',
      '1995-2005', '2005-2015', '2015-2025'
    ];

    const colors: string[] = [
      'rgb(255, 50, 0)', 'rgb(255, 100, 0)', 'rgb(255, 200, 0)',
      'rgb(100, 200, 0)', 'rgb(0, 150, 0)', 'rgb(0, 100, 100)',
      'rgb(0, 100, 200)', 'rgb(0, 0, 255)', 'rgb(0, 0, 150)'
    ];

    const count = Math.min(this.weatherDataService.deviations.length, labels.length, colors.length);

    // Do only if the original arrays have not been populated. Create both the original and
    // filtered which at the start will be the same. Once created, we work on just the filtered arrays
    if (this.deviationLineData.length === 0)
    {
      this.initializeDeviationArrays(labels, colors, this.weatherDataService.deviations, count);
    }
    this.xAxisLabel = 'Anomaly Amplitude °F';
    this.yAxisLabel = 'Number of Occurances';
    this.cdr.detectChanges();
  }

  initializeDeviationArrays(labels: string[], colors: string[], devs: Point[][], count: number)
  {
    this.deviationLineData = Array.from({ length: count }, (_, i) =>
        this.convertDeviationSeriesWithLog(
          labels[i],
          devs[i].slice(this.lowerCount, this.upperCount),
          true
        )
      );
    // Copy the deviation array into the filtered array
    this.deviationLineDataFiltered = this.copyDeviationArray(this.deviationLineData);
    // 2. Add it to the end of the data arrays so it will always be plotted (last) regardless of filter.
    this.deviationLineDataFiltered.push(this.addBoldYAxisAtOrigin(this.deviationLineDataFiltered))

    this.deviationCustomColors = Array.from({ length: count }, (_, i) => ({
        name: labels[i],
        value: colors[i],
        enabled: true
      }));
    this.deviationCustomColorsFiltered = this.deviationCustomColors.slice();
    this.deviationCustomColorsFiltered.push({
                    name: 'Y-AXIS-BOLD',
                    value: '#000000',
                    enabled: true
                  });

  }

  // Creates a line that is a bold y axis at x=0
  private addBoldYAxisAtOrigin(filteredData: NgxSeries[]): NgxSeries {
    // 1. Calculate dynamic Y-axis range (Strictly typed)
    // We use flatMap to get all 'value' properties from all series
    const allYValues: number[] = filteredData.flatMap((s: NgxSeries) => 
      s.series.map((p: any) => p.value as number)
    );

    // 2. Fallback values if data is empty (Prevents -Infinity/+Infinity)
    const minY: number = allYValues.length > 0 ? Math.min(...allYValues) : -100;
    const maxY: number = allYValues.length > 0 ? Math.max(...allYValues) : 100;

    // 3. Create the object to return
    const yAxisBoldLine: NgxSeries = {
      name: 'Y-AXIS-BOLD',
      series: [
        { name: 0, value: minY },
        { name: 0, value: maxY }
      ]
    };

    return yAxisBoldLine;
  }

  copyDeviationArray(ngxSeriesArray: NgxSeries[]): NgxSeries[]
  {
    let copy: NgxSeries[] = []
    for (let i = 0; i < ngxSeriesArray.length; i++)
    {
      let ngxSeries: NgxSeries = {name: ngxSeriesArray[i].name, series: []};
      ngxSeries.series = ngxSeriesArray[i].series.slice();
      copy.push(ngxSeries);
    }
    // Watch for NaNs
    let lastValue: number = 0;
    for (let i: number = 0; i < copy.length; i++)
    {
      for (let j: number = 0; j < copy[i].series.length; j++ )
      {
        if (Number.isNaN(copy[i].series[j].value))
        {
          copy[i].series[j].value = lastValue;
        }
        else
        {
          lastValue = copy[i].series[j].value
        }
      }
    }
    return copy;
  }
  
  toggleSeries(name: string, index: number): void 
  {
    //console.log("Deviation Series name: " + name + " index: " + index);
    this.deviationCustomColors[index].enabled = !this.deviationCustomColors[index].enabled;

    // Create a filtered data array based upon the button state
    this.deviationLineDataFiltered = this.deviationLineData.filter((_, i) =>
      this.deviationCustomColors[i].enabled
    );
    this.deviationLineDataFiltered.push(this.addBoldYAxisAtOrigin(this.deviationLineDataFiltered))
    // Create a filtered color list based upon the button state
    this.deviationCustomColorsFiltered = this.deviationCustomColors.filter(c => c.enabled);
    this.deviationCustomColorsFiltered.push({
                    name: 'Y-AXIS-BOLD',
                    value: '#000000',
                    enabled: true
                  });
    this.cdr.detectChanges();
  }

  toggleAverageSeries(name: string, index: number): void 
  {
    //console.log("Average Series name: " + name + " index: " + index);
    this.averageCustomColors[index].enabled = !this.averageCustomColors[index].enabled;

    // Create a filtered data array based upon the button state
    this.averageLineDataFiltered = this.averageLineData.filter((_, i) =>
      this.averageCustomColors[i].enabled
    );
    // Create a filtered color list based upon the button state
    this.averageCustomColorsFiltered = this.averageCustomColors.filter(c => c.enabled);
    this.cdr.detectChanges();
  }

  // This serves to plot only whole number values for things like counts
  // on the y-axis. A forced workaround to ngx-charts inability to do log 
  // plot scales. If a value to be plotted is between x.9 and (x+1).1 we
  // return just x. It's not exact, but its close.
  yAxisTickFormatting = (val: number): string => 
    {
      if (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_AVE_DIFFS_30_YRS) return val.toLocaleString();
      let actVal: number =  Math.pow(10, val);  // Undo the log value
      let frac: number = actVal - Math.floor(actVal);
      if (frac <= 0.1) actVal = actVal - frac;
      if (frac >= 0.9) actVal = actVal - frac + 1;
      //console.log('frac: ' + frac + " val: " + actVal)
      if (frac > 0.1 && frac < 0.9) return ''; // If the value is between x.1 and x.9 dont show (return empty string)
      return actVal.toLocaleString();
    };

  xAxisTickFormatting = (value: number): string => // Has to be an arrow function to use 'this' in the body
    {
      if(this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES ||
         this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_AVE_DIFFS_30_YRS ||
         this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS)
      {
        this.tickCounter++;
        if (this.tickCounter % 2 !== 0) return ''; // Skip every other label to make room for larger text
        let centigrade: string = (value * 5 / 9).toFixed(1);
        return `${value}°F (${centigrade}°C)`;
      }
      else
      {
        this.tickCounter++;
        if (this.tickCounter % 3 !== 0) return ''; // Skip every other label to make room for larger text
        return `${value}`;
      }
    };

  yAxisAveTickFormatting = (value: number): string => // Has to be an arrow function to use 'this' in the body
    {
      if (this.dataType === this.weatherDataService.PLOT_MONTHLY_MEANS ||
          this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS ||
          this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS ||
          this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES ||
          this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCE_DEVS)
      {
        let centigrade: string = (this.dataType !== this.weatherDataService.PLOT_N_YEAR_VARIANCES &&
                                  this.dataType !== this.weatherDataService.PLOT_N_YEAR_VARIANCE_DEVS) ? ((value - 32) * 5 / 9).toFixed(1) :
                                                      (value * 5 / 9).toFixed(2);
        return `${value}°F (${centigrade}°C)`;
      }
      else
      {
        let mpersec: string = (value * 0.44704).toFixed(0);
        return `${value}mph (${mpersec}m/s)`;
      }
    };


  loadAnomalyAmplitudesSeasons(): void
  {
    // This populates 'this.weatherDataService.seasonalDevs'
    this.weatherDataService.getSeasonal30YrDeviations();

    // Normalizing for missing data
    // seasonalDevs contains 12 arrays, 0-2 are the periods, early to late, for the winter. 3 leap years early
    //                                  3-5 are the periods, early to late, for the spring. 2 leap years
    //                                  6-8 are the periods, early to late, for the summer. 
    //                                  9-11 are the periods, early to late, for the fall
    let totalPossibleObs: number = 30 * MSMTS_PER_DAY * 365 + MSMTS_PER_DAY * 8; // Account for the 8 Leap years each period
    // 8 leap years first 30 years
    // 8 leap years second 30 years
    // 8 leap years last 30 years
    let missingRatio: number[] = 
      [ 
        totalPossibleObs / (totalPossibleObs - this.weatherDataService.missing[0] - 
          this.weatherDataService.missing[1] - 
          this.weatherDataService.missing[2]),
  
        totalPossibleObs / (totalPossibleObs - this.weatherDataService.missing[3] - 
          this.weatherDataService.missing[4] - 
          this.weatherDataService.missing[5]),

        totalPossibleObs / (totalPossibleObs - this.weatherDataService.missing[6] - 
          this.weatherDataService.missing[7] - 
          this.weatherDataService.missing[8])
      ]
    console.log("EnhancementFactor Early: " + missingRatio[0] +  " Middle: " + missingRatio[1] +  " Late: " + missingRatio[2]);

    let seasonalDevs: Point[][] = Array.from({ length: 12 }, () => []);

    // 0-3 are winter period 0-2, 3-5 are spring period 0-2, 6-8 are summer period 0-2, 9-11 are fall period 0-2
    let sum: number[] = [0, 0, 0];
    let sum2: number[] = [0, 0, 0];
    for (let i: number = 0; i < 4; i++)  // For each season
    {
      for (let j: number = 0; j < 3; j++) // Do each period
      {
        for (let k: number = 0; k < this.weatherDataService.seasonalDevs[0].length; k++) // For all values in that series
        {
          let point: Point = {
            x: this.weatherDataService.seasonalDevs[0][k].x, // x-values same for everybody
            y: this.weatherDataService.seasonalDevs[i * 3 + j][k].y !== 0.8 ? this.weatherDataService.seasonalDevs[i * 3 + j][k].y * missingRatio[j] : 0.8
          }
          sum[j] = sum[j] + (point.y !== 0.8 ? point.y : 0);
          sum2[j] = sum2[j] + (this.weatherDataService.seasonalDevs[i * 3 + j][k].y !== 0.8 ? this.weatherDataService.seasonalDevs[i * 3 + j][k].y : 0);
          seasonalDevs[i * 3 + j].push(point);
        }
      }
    }
    console.log("Period 1: " + sum[0] + " period 2: " + sum[1] + " period 3: " + sum[2]);
    console.log("Period 1: " + sum2[0] + " period 2: " + sum2[1] + " period 3: " + sum2[2]);

    // This method finds the greatest negative anomaly that has at least one occurance in the entire set of arrays
    // That value will be the start of the x-axis
    this.lowerCount = this.findIndexOfFirstY2D(this.weatherDataService.seasonalDevs, 1);
    // This method finds the greatest postive anomaly that has at least one occurance in the entire set of arrays
    // That value will be the end of the x-axis.
    this.upperCount = this.findIndexOfLastY2D(this.weatherDataService.seasonalDevs, 1);
    console.log('Range:' + this.lowerCount + ' to ' + this.upperCount);
    const labels = [
      'Winter 1935-1965', 'Winter 1965-1995', 'Winter 1995-2025', 
      'Spring 1935-1965', 'Spring 1965-1995', 'Spring 1995-2025',
      'Summer 1935-1965', 'Summer 1965-1995', 'Summer 1995-2025', 
      'Fall 1935-1965',   'Fall 1965-1995',   'Fall 1995-2025'
    ];

    const colors = [
      'rgb(0, 0, 150)', 'rgb(0, 90, 255)', 'rgb(0, 170, 255)',
      'rgb(0, 70, 0)', 'rgb(50, 130, 0)', 'rgb(100, 200, 0)',
      'rgb(255, 0, 0)', 'rgb(255, 100, 0)','rgb(255, 150, 0)',
      'rgb(150, 0, 100)', 'rgb(255, 0, 255)', 'rgb(255, 150, 200)'
    ];

    const count = Math.min(this.weatherDataService.seasonalDevs.length, labels.length, colors.length);

    // Do only if the original arrays have not been populated. Create both the original and
    // filtered which at the start will be the same. Once created, we work on just the filtered arrays
    if (this.deviationLineData.length === 0)
    {
      this.initializeDeviationArrays(labels, colors, seasonalDevs, count);
    }
    this.xAxisLabel = 'Anomaly Amplitude °F';
    this.yAxisLabel = 'Number of Occurances';
    this.cdr.detectChanges();
  }

  loadAnomalyAmplitudesDifferences(): void
  {
    this.weatherDataService.getSeasonal30YrDeviations();
    let diffs: Point[][] = Array.from({ length: 5 }, () => []);

    // This method finds the greatest negative anomaly that has at least one occurance in the entire set of arrays
    // That value will be the start of the x-axis
    this.lowerCount = this.findIndexOfFirstY2D(this.weatherDataService.seasonalDevs, 1);
    // This method finds the greatest postive anomaly that has at least one occurance in the entire set of arrays
    // That value will be the end of the x-axis.
    this.upperCount = this.findIndexOfLastY2D(this.weatherDataService.seasonalDevs, 1);
    console.log('Range:' + this.lowerCount + ' to ' + this.upperCount);

    // Normalizing for missing data
    // seasonalDevs contains 12 arrays, 0-2 are the periods, early to late, for the winter. 3 leap years early
    //                                  3-5 are the periods, early to late, for the spring. 2 leap years
    //                                  6-8 are the periods, early to late, for the summer. 
    //                                  9-11 are the periods, early to late, for the fall
    let totalPossibleObs: number = 30 * MSMTS_PER_DAY * 365 + MSMTS_PER_DAY * 8; // Account for the 8 Leap years each period
    // 8 leap years first 30 years
    // 8 leap years second 30 years
    // 8 leap years last 30 years
    let missingRatioFirstPeriod: number = 
      totalPossibleObs / (totalPossibleObs - this.weatherDataService.missing[0] - 
          this.weatherDataService.missing[1] - 
          this.weatherDataService.missing[2]);
    let missingRatioLastPeriod: number = 
      totalPossibleObs / (totalPossibleObs - this.weatherDataService.missing[6] - 
          this.weatherDataService.missing[7] - 
          this.weatherDataService.missing[8]);
    console.log("EnhancementFactor Early: " + missingRatioFirstPeriod + " Late: " + missingRatioLastPeriod);

    for (let i = 0; i < this.weatherDataService.seasonalDevs[0].length; i++)
    {
      let point1: Point = {x: 0, y: 0, key: 0};
      let point2: Point = {x: 0, y: 0, key: 0};
      // Winter
      let y2: number = this.weatherDataService.seasonalDevs[2][i].y
      let y: number = this.weatherDataService.seasonalDevs[0][i].y
      point1.x = this.weatherDataService.seasonalDevs[0][i].x;
      point1.y = (y2 !== 0.8 ? y2 * missingRatioLastPeriod : 0) - (y !== 0.8 ? y * missingRatioFirstPeriod : 0);
      //console.log("Late: " + y2 + " modified: " + y2 * missingRatioLastPeriod + "Early: " + y + " modified: " + y * missingRatioFirstPeriod );
      diffs[0].push(point1);

      // Summer
      y2 = this.weatherDataService.seasonalDevs[8][i].y
      y = this.weatherDataService.seasonalDevs[6][i].y
      point2.x = this.weatherDataService.seasonalDevs[6][i].x;
      point2.y = (y2 !== 0.8 ? y2 * missingRatioLastPeriod : 0) - (y !== 0.8 ? y * missingRatioFirstPeriod : 0);
      diffs[1].push(point2);

      let point3: Point = {x: 0, y: 0, key: 0};
      let point4: Point = {x: 0, y: 0, key: 0};
      // Spring
      y2 = this.weatherDataService.seasonalDevs[5][i].y
      y = this.weatherDataService.seasonalDevs[3][i].y
      point3.x = this.weatherDataService.seasonalDevs[5][i].x;
      point3.y = (y2 !== 0.8 ? y2 * missingRatioLastPeriod : 0) - (y !== 0.8 ? y * missingRatioFirstPeriod : 0);
      diffs[2].push(point3);

      // Fall
      y2 = this.weatherDataService.seasonalDevs[11][i].y
      y = this.weatherDataService.seasonalDevs[9][i].y
      point4.x = this.weatherDataService.seasonalDevs[11][i].x;
      point4.y = (y2 !== 0.8 ? y2 * missingRatioLastPeriod : 0) - (y !== 0.8 ? y * missingRatioFirstPeriod : 0);
      diffs[3].push(point4);

      let point5:  Point = {x: this.weatherDataService.seasonalDevs[11][i].x, y: 0, key: 0};

      diffs[4].push(point5)
    }
    //console.log("Doing average over " + this.noOfBins + " bins");
    for (let i: number = 0; i < 4; i++)
    {
      this.doRunningAverage(diffs[i], this.noOfBins);
    }
    const labels = [
      'Winter (1995-2025) - (1935-1965)', 'Summer (1995-2025) - (1935-1965)', 
      'Spring (1995-2025) - (1935-1965)', 'Fall (1995-2025) - (1935-1965)',
      '0-axis'
    ];

    // const colors = [
    //   'rgb(0, 0, 150)', 'rgb(255, 50, 0)',
    //   'rgb(0, 150, 0)', 'rgb(200, 120, 0)',
    //   'rgb(0, 0, 0)'
    // ];

    const colors = [
      'rgb(0, 0, 0)', 'rgb(150, 150, 150)',
      'rgb(0, 150, 0)', 'rgb(200, 120, 0)',
      'rgb(0, 0, 0)'
    ];

    const count = 5;
    console.log("lower: " + this.lowerCount + " upper: " + this.upperCount);
    // Do only if the original arrays have not been populated. Create both the original and
    // filtered which at the start will be the same. Once created, we work on just the filtered arrays
    if (this.deviationLineData.length === 0)
    {
      this.deviationLineData = Array.from({ length: count }, (_, i) =>
          this.convertDeviationSeries(
            labels[i],
            diffs[i].slice(this.lowerCount, this.upperCount)
          )
        );
      // Copy the deviation array into the filtered array
      this.deviationLineDataFiltered = this.copyDeviationArray(this.deviationLineData);
      this.deviationLineDataFiltered.push(this.addBoldYAxisAtOrigin(this.deviationLineDataFiltered))

      this.deviationCustomColors = Array.from({ length: count }, (_, i) => ({
          name: labels[i],
          value: colors[i],
          enabled: true
        }));
      this.deviationCustomColorsFiltered = this.deviationCustomColors.slice();
      this.deviationCustomColorsFiltered.push({
                      name: 'Y-AXIS-BOLD',
                      value: '#000000',
                      enabled: true
                    });
    }
    this.xAxisLabel = 'Anomaly Amplitude °F';
    this.yAxisLabel = 'Difference: Last 30 yrs - First 30 yrs';
    this.cdr.detectChanges();
  }
  /**
   * Do a running average of size x points over a Point array
   * This is a little different. The first entry will contain 1 point, the
   * next 2 points, etc. until size points, then all others will be size points.
   * @param diffs The Point array
   * @param size The number of point in the running average. Must be greater than 0
   */
  doRunningAverage(diffs: Point[], size: number)
  {
    for (let i: number = 0; i < diffs.length; i++)
    {
      let sum: number = 0;
      let upper: number = i < size ? i : size - 1;
      for (let j: number = 0; j <= upper; j++)
      {
        let index: number = i + j;
        if (index >= diffs.length) continue;
        //console.log("i: " + i + " j: " + j + " upper: " + upper + " index: " + index);
        sum = sum + diffs[index].y
      }
      diffs[i].y = sum / size;
    }
  }

  initializeAverageArrays(count: number, colors: string[], labels: string[], monthSeries: MonthlySeries[], isTemperature: boolean)
  {
    const lineData: NgxSeries[] = [];
    const colorData: { name: string; value: string; enabled: boolean }[] = [];

    console.log("Length of monthSeries " + monthSeries.length)

    for (let i: number = 0; i < count; i++) 
    {
      const label: string = labels[i];
      const color: string = colors[i];
      const averages: MonthlyAverage[] = monthSeries[i].averages;

      let sum: number = 0;
      let count: number = 0;

      console.log("Length of monthSeries[i] for i " + i + " for month " + monthSeries[i].month + " is " + monthSeries[i].averages.length)

      for (let j: number = 0; j < monthSeries[i].averages.length; j++)
      {
        if (isNaN(monthSeries[i].averages[j].aveValue))
        {
          //console.log ("average value for month " + i + " for year " + monthSeries[i].averages[j].year + " is NaN (missing)");
        }
        else
        {
          sum = sum + monthSeries[i].averages[j].aveValue;
          count++;
        }

      }
      if (count > 0) sum = sum / count;
      if (count === 0)
      {
        console.log ("monthSeries[i] for i " + i + " is  zero")
      }
      const series: NgxPoint[] = averages.map((avg: MonthlyAverage): NgxPoint => ({
        name: avg.year, // or new Date(avg.year) if using time scale
        value: isTemperature ? (isNaN(avg.aveValue) ? sum : avg.aveValue) : 0
      }));

      lineData.push({
        name: label,
        series: series
      });

      colorData.push({
        name: label,
        value: color,
        enabled: true
      });
    }

    this.averageLineData = lineData;
    this.averageCustomColors = colorData;

    this.averageLineDataFiltered = [...lineData];
    this.averageCustomColorsFiltered = [...colorData];
  }

  loadMonthlyAverages(isTemperature: boolean): void
  {
    // Count = 17 which is JAN to ANN
    this.initializeAverageArrays(17, this.weatherDataService.COLORS, 
                             this.weatherDataService.LABELS, 
                             this.weatherDataService.monthlySeries, isTemperature);
    this.xAxisLabel = 'Year';
    this.yAxisLabel = isTemperature ? 'Temperature' : 'Wind Speed';
    this.cdr.detectChanges();
  }

  loadNYearMonthlyAverages(isTemperature: boolean): void
  {
    this.weatherDataService.computeNYearRunningMeans(this.noOfYears);
    this.plotAverageArrays(this.weatherDataService.monthlyRunningMeanSeries, isTemperature);
  }

  loadNYearMonthlyAverageDepartures(isTemperature: boolean): void
  {
    this.weatherDataService.computeNYearRunningMeans(this.noOfYears);

    // But now we want to subtract the average value of each of these 17 time series so all the final time series will 
    // vary about the 0-value. 
    let monthlyAveDevSeries: MonthlySeries[] = [];
    for (let month: number = this.weatherDataService.JAN; month <= this.weatherDataService.ANN; month++)
    {
      let monthlyAveDev: MonthlySeries = {
        // This method removes the average value of a MonthlyAverage[]. It keeps the year value for each MonthlyAverage entry
        averages: this.weatherDataService.removeMeanFromAMonthlyAverageSeries(this.weatherDataService.monthlyRunningMeanSeries[month].averages),
        month: month
      };
      monthlyAveDevSeries.push(monthlyAveDev);
    }
    this.plotAverageArrays(monthlyAveDevSeries, isTemperature);
  }

  plotAverageArrays(monthlyAveSeries: MonthlySeries[], isTemperature: boolean)
  {
    // Compute the best fit curves for the first 17 series and add them to the end of our array of MonthlySeries structs
    for(let i: number = 0; i < 17; i++)
    {
      let fitData: MonthlyAverage[] = this.weatherDataService.computeBestFitCubic(monthlyAveSeries[i].averages, true);
      let monSeries: MonthlySeries = {
        averages: fitData,
        month: 17 + i
      }
      monthlyAveSeries.push(monSeries);
    }
    // Now we graph
    this.initializeAverageArrays(34, this.weatherDataService.COLORS, this.weatherDataService.LABELS, 
        monthlyAveSeries, isTemperature);
    this.xAxisLabel = 'Period';
    this.yAxisLabel = isTemperature ? 'Temperature' : 'Wind Speed';
    this.cdr.detectChanges();
  }

  loadNYearVariances(isTemperature: boolean): void
  {
    this.weatherDataService.computeSeasonalRunningMeanVariances(this.noOfYears);
    this.plotVarianceArrays(this.weatherDataService.seasonalRunningMeanVariances, isTemperature);
  }

  loadNYearVarianceDevs(isTemperature: boolean): void
  {
    this.weatherDataService.computeSeasonalRunningMeanVariances(this.noOfYears);
    // But now we want to subtract the average value of each of these 17 time series so all the final time series will 
    // vary about the 0-value. 
    let monthlyAveDevSeries: MonthlySeries[] = [];
    for (let season: number = this.weatherDataService.WINTER; season <= this.weatherDataService.ANNUAL; season++)
    {
      let monthlyAveDev: MonthlySeries = {
        // This method removes the average value of a MonthlyAverage[]. It keeps the year value for each MonthlyAverage entry
        averages: this.weatherDataService.removeMeanFromAMonthlyAverageSeries(this.weatherDataService.seasonalRunningMeanVariances[season].averages),
        month: season
      };
      monthlyAveDevSeries.push(monthlyAveDev);
    }
    //this.weatherDataService.exportToJson(monthlyAveDevSeries, ('Variance_devs_' + this.weatherDataService.stationName));
    this.plotVarianceArrays(monthlyAveDevSeries, isTemperature);
  }

  plotVarianceArrays(monthlyAveDevSeries: MonthlySeries[], isTemperature: boolean)
  {
    for(let i: number = 0; i < 5; i++)
    {
      let fitData: MonthlyAverage[] = this.weatherDataService.computeBestFitQuartic(monthlyAveDevSeries[i].averages, true);
      let monSeries: MonthlySeries = {
        averages: fitData,
        month: 5 + i
      }
      monthlyAveDevSeries.push(monSeries);
    }
    let colorsSubset: string[] = this.weatherDataService.COLORS.slice(this.weatherDataService.WIN, (this.weatherDataService.WIN + 5));
    colorsSubset.push('rgb(0, 200, 255)');
    colorsSubset.push('rgb(0, 220, 50)');
    colorsSubset.push('rgb(255, 150, 0)');
    colorsSubset.push('rgb(150, 100, 0)'); 
    colorsSubset.push('rgb(0, 0, 0)');
    let labelSubset: string[] = this.weatherDataService.LABELS.slice(this.weatherDataService.WIN, (this.weatherDataService.WIN + 5));
    labelSubset.push('Win Fit');
    labelSubset.push('Spr Fit');
    labelSubset.push('Sum Fit');
    labelSubset.push('Aut Fit'); 
    labelSubset.push('Ann Fit');
    this.initializeAverageArrays(10, colorsSubset, labelSubset, monthlyAveDevSeries, isTemperature);
    this.xAxisLabel = 'Period';
    this.yAxisLabel = isTemperature ? 'Temperature Standard Deviation' : 'Wind Speed Standard Deviation';
    this.cdr.detectChanges();
  }

  load30yrSeasonalCycles(): void
  {
    this.weatherDataService.compute30YearSeasonalCycles();
    let seasonalCycles: MonthlySeries[] = [];
    for (let i: number = 0; i < 3; i++)
    {
      seasonalCycles.push(this.loadSeasonalCycle(this.weatherDataService.seasonalTemp30[i]));
    }
    this.weatherDataService.compute90YearSeasonalCycle();
    seasonalCycles.push(this.loadSeasonalCycle(this.weatherDataService.seasonalTemp90));

    if (this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES)
    {
      this.addAverageLineSeries('rgb(255, 0, 0)', 'Seasonal Temperature cycle 1935-1965', seasonalCycles[0].averages, true);
      this.addAverageLineSeries('rgb(255, 100, 0)', 'Seasonal Temperature cycle 1965-1995', seasonalCycles[1].averages, true);
      this.addAverageLineSeries('rgb(255, 150, 0)', 'Seasonal Temperature cycle 1995-2025', seasonalCycles[2].averages, true);
      this.addAverageLineSeries('rgb(0, 0, 0)', 'Seasonal Temperature cycle 1935-2025', seasonalCycles[3].averages, true);
    }
    if (this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND)
    {
      this.addAverageLineSeries('rgb(0, 0, 255)', 'Seasonal Windspeeds 1935-1965', seasonalCycles[0].averages, false);
      this.addAverageLineSeries('rgb(0, 100, 255)', 'Seasonal Windspeeds  1965-1995', seasonalCycles[1].averages, false);
      this.addAverageLineSeries('rgb(0, 150, 255)', 'Seasonal Windspeeds  1995-2025', seasonalCycles[2].averages, false);
      this.addAverageLineSeries('rgb(0, 0, 0)', 'Seasonal Windspeeds cycle 1935-2025', seasonalCycles[3].averages, false);
    }
  }

  loadSeasonalCycle(seasonalData: FieldData[]): MonthlySeries
  {
    let averages: MonthlyAverage[] = new Array(365);
    for ( let j: number = 0; j < 365; j++)
    {
      let average: MonthlyAverage = {
        aveValue: seasonalData[j].value,
        year: this.weatherDataService.getDate(j + 1)
      }
      averages[j] = average;
    }
    let series: MonthlySeries = {
      averages: averages,
      month: this.weatherDataService.ANN
    }
    //console.log(series.averages);
    return series
  }

  load90yrAnomalyDurations(): void
  {
    this.weatherDataService.computeAnomalyDurations(this.threshold, '1935-1-1', '2025-3-18');
    this.weatherDataService.computeAnomalyDurationDistribution(this.weatherDataService.anomalyLen90.anomalies);
    // These have already been scoped to go out to the maximum

    let upper: number = this.findIndexOfLastY(this.weatherDataService.positiveAnomalyDistribution, 1);
    let upperN: number = this.findIndexOfLastY(this.weatherDataService.negativeAnomalyDistribution, 1);
    upper = upperN > upper ? upperN : upper;
    if (this.upperRange === 0 ) this.upperRange = upper;

    const labels: string[] = [
      'Positive Events', 'Negative Events'
    ];

    const colors: string[] = [
      'rgb(255, 50, 0)', 'rgb(0, 50, 255)'
    ];
    this.weatherDataService.persistentAnomalyDistribution[0] = this.weatherDataService.positiveAnomalyDistribution.slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistribution[1] = this.weatherDataService.negativeAnomalyDistribution.slice(1, this.upperRange);
    if (this.deviationLineData.length === 0)
    {
      this.initializeDeviationArrays(labels, colors, this.weatherDataService.persistentAnomalyDistribution, 2);
    }
    this.xAxisLabel = 'Anomaly Duration in Hrs with threshold ' + this.threshold + ' °F';
    this.yAxisLabel = 'Number of Occurances';
  }

  load30yrAnomalyDurations(): void
  {
    let startDates: string[] = ['1935-1-1', '1965-1-1', '1995-1-1'];
    let endDates: string[] = ['1965-1-1', '1995-1-1', '2025-1-1'];
    this.weatherDataService.getAnomalyDistributions(this.threshold, startDates, endDates);
    let upper: number = this.findIndexOfLastY2D(this.weatherDataService.positiveAnomalyDistributions, 1);
    let upperN: number = this.findIndexOfLastY2D(this.weatherDataService.negativeAnomalyDistributions, 1);
    upper = upperN > upper ? upperN : upper;
    if (this.upperRange === 0) this.upperRange = upper;

    const labels: string[] = [
      'Positive Events 1935-1965', 'Positive Events 1965-1995', 'Positive Events 1995-2025',
      'Negative Events 1935-1965', 'Negative Events 1965-1995', 'Negative Events 1995-2025'
    ];

    const colors: string[] = [
      'rgb(255, 0, 0)', 'rgb(255, 100, 0)', 'rgb(255, 150, 0)',
      'rgb(0, 0, 255)', 'rgb(0, 100, 255)', 'rgb(0, 150, 255)'
    ];

    this.weatherDataService.persistentAnomalyDistributions[0] = this.weatherDataService.positiveAnomalyDistributions[0].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributions[1] = this.weatherDataService.positiveAnomalyDistributions[1].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributions[2] = this.weatherDataService.positiveAnomalyDistributions[2].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributions[3] = this.weatherDataService.negativeAnomalyDistributions[0].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributions[4] = this.weatherDataService.negativeAnomalyDistributions[1].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributions[5] = this.weatherDataService.negativeAnomalyDistributions[2].slice(1, this.upperRange);
    if (this.deviationLineData.length === 0)
    {
      this.initializeDeviationArrays(labels, colors, this.weatherDataService.persistentAnomalyDistributions, 6);
    }
    this.xAxisLabel = 'Anomaly Duration in Hrs with threshold ' + this.threshold + ' °F';
    this.yAxisLabel = 'Number of Occurances';
  }

  load90yrAnomalyDurationsBySeason(): void
  {
    this.weatherDataService.computeAnomalyDurations(this.threshold, '1935-1-1', '2025-3-18');
    this.weatherDataService.computeAnomalyDurationDistribution(this.weatherDataService.anomalyLen90.anomalies);
    let upper: number = this.findIndexOfLastY2D(this.weatherDataService.positiveAnomalyDistributionSeason, 1);
    let upperN: number = this.findIndexOfLastY2D(this.weatherDataService.negativeAnomalyDistributionSeason, 1);
    upper = upperN > upper ? upperN : upper;

    if (this.upperRange === 0 ) this.upperRange = upper;

    const labels: string[] = [
      'Winter Positive Events', 'Spring Positive Events', 'Summer Positive Events', 'Fall Positive Events',
      'Winter Negative Events', 'Spring Negative Events', 'Summer Negative Events', 'Fall Negative Events'
    ];

    const colors: string[] = [
      'rgb(255, 50, 0)', 'rgb(255, 100, 0)', 'rgb(255, 150, 0)', 'rgb(150, 150, 0)',
      'rgb(0, 50, 255)', 'rgb(0, 100, 255)', 'rgb(0, 150, 255)', 'rgb(0, 200, 255)'
    ];

    this.weatherDataService.persistentAnomalyDistributionSeason[0] = this.weatherDataService.positiveAnomalyDistributionSeason[0].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[1] = this.weatherDataService.positiveAnomalyDistributionSeason[1].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[2] = this.weatherDataService.positiveAnomalyDistributionSeason[2].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[3] = this.weatherDataService.positiveAnomalyDistributionSeason[3].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[4] = this.weatherDataService.negativeAnomalyDistributionSeason[0].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[5] = this.weatherDataService.negativeAnomalyDistributionSeason[1].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[6] = this.weatherDataService.negativeAnomalyDistributionSeason[2].slice(1, this.upperRange);
    this.weatherDataService.persistentAnomalyDistributionSeason[7] = this.weatherDataService.negativeAnomalyDistributionSeason[3].slice(1, this.upperRange);
    if (this.deviationLineData.length === 0)
    {
      this.initializeDeviationArrays(labels, colors, this.weatherDataService.persistentAnomalyDistributionSeason, 8);
    }
    this.xAxisLabel = 'Anomaly Duration in Hrs with threshold ' + this.threshold + ' °F';
    this.yAxisLabel = 'Number of Occurances';
  }

  load30yrAnomalyDurationsBySeason(): void
  {
    let startDates: string[] = ['1935-1-1', '1965-1-1', '1995-1-1'];
    let endDates: string[] = ['1965-1-1', '1995-1-1', '2025-1-1'];
    this.weatherDataService.getAnomalyDistributionsBySeason(this.threshold, startDates, endDates);
    let upper: number = 0;
    //console.log ('Upper: ' + upper + ' Upper Range: ' + this.upperRange)

    for (let i: number = 0; i < this.selectSeason.length; i++)
    {
      if (this.selectSeason[i]) 
      {
        upper = this.findUpperRangeForAnomalyDurations(upper, i);
        console.log("Upper: " + upper + " season: " + i + " Selected: " + this.selectSeason[i]);
      }
    }
    //console.log ('Upper: ' + upper + ' Upper Range: ' + this.upperRange)
    if (this.upperRange === 0)this.upperRange = upper;
    //console.log ('After if -- Upper: ' + upper + ' Upper Range: ' + this.upperRange)


    let labels: string[] = [];
    let colors: string[] = [];
    let count: number = 0;
    for (let i: number = 0; i < this.selectSeason.length; i++)
    {
      if (this.selectSeason[i])
      {
        count = this.plotDurationsForSeason(i, labels, colors, count);
        console.log('Plotting 30-year anomaly distributions for season ' + this.weatherDataService.LABELS[12 + i]);
        console.log("Number of persistence anomaly arrays loaded " + count);
      }
    }
    this.initializeDeviationArrays(labels, colors, this.weatherDataService.persistentAnomalyDistributionSeason, count);
    this.xAxisLabel = 'Anomaly Duration in Hrs with threshold ' + this.threshold + ' °F';
    this.yAxisLabel = 'Number of Occurances';
  }

  private plotDurationsForSeason(season: number, labels: string[], colors: string[], count: number): number
  {
    for (let i: number = 0; i < 3; i++)
    {
      this.weatherDataService.positiveAnomalyDistributionsSeason[season][i] = 
              this.extendPointArray(this.weatherDataService.positiveAnomalyDistributionsSeason[season][i], this.upperRange);
      labels.push(this.weatherDataService.SEASON_LABELS[i + season * 6]);
      colors.push(this.weatherDataService.SEASONS_COLORS[i + season * 6]);
      this.weatherDataService.persistentAnomalyDistributionSeason[count] = 
            this.weatherDataService.positiveAnomalyDistributionsSeason[season][i].slice(1, this.upperRange)
      count = count + 1;
    }
    for (let i: number = 0; i < 3; i++)
    {
      this.weatherDataService.negativeAnomalyDistributionsSeason[season][i] = 
              this.extendPointArray(this.weatherDataService.negativeAnomalyDistributionsSeason[season][i], this.upperRange);
      labels.push(this.weatherDataService.SEASON_LABELS[i + season * 6 + 3]);
      colors.push(this.weatherDataService.SEASONS_COLORS[i + season * 6 + 3]);
      this.weatherDataService.persistentAnomalyDistributionSeason[count] = 
            this.weatherDataService.negativeAnomalyDistributionsSeason[season][i].slice(1, this.upperRange)
      count = count + 1;
    }
    return count
  }

  private extendPointArray(points: Point[], extent: number)
  {
    let extended: Point[] = [...points]; // copy original
    for (let m: number = points.length; m < extent; m++)
    {
      extended.push({x: m, y: 0.8});
    }
    return extended;
  }

  private findUpperRangeForAnomalyDurations(upper: number, season: number): number
  {
    let upperP = this.findIndexOfLastY2D(this.weatherDataService.positiveAnomalyDistributionsSeason[season], 1);
    let upperN = this.findIndexOfLastY2D(this.weatherDataService.negativeAnomalyDistributionsSeason[season], 1);
    upper = upperN > upper ? upperN : upper;
    upper = upperP > upper ? upperP : upper;
    return upper
  }

  /**
   * Method searchs through a Point array and finds x-coordinate with the last value 
   * of y that is greater than or equal to value. We use this method, for example, before
   * displaying the distribution of deviations. The default range is from -70F to +70F. The
   * actual distribution array may have no values > 0 after x = +50. This method would
   * return 50. That way we can have the graph terminate at x=50. We will have a similar
   * method for the start (lower) limit. 
   * @param point 
   * @param value 
   */
  findIndexOfLastY(points: Point[], value: number): number
  {
    //console.log("Array length: " + points.length);
    let x: number = 0 
    for (let i: number = 0; i < points.length; i++)
    {
      if (points[i].y >= value) x = i;
    }
    return x + 1 === points.length ? points.length : x + 2; // using slice. THe upper limit is one over the index
                                                                                       // We want to add one more for an extra if there is enough
  }

  findIndexOfFirstY(points: Point[], value: number): number
  {
    for (let i: number = 0; i < points.length; i++)
    {
      if (points[i].y >= value)
      {
          return i > 0 ? i - 1 : 0;
      }
    }
    return 0;
  }

  /**
   * This method is similar to the findIndexOfLastY() method except here
   * we look through an array of arrays. In this case we are plotting multiple
   * lines and want to cover the that line that has a value at the highest x.
   * @param points 
   * @param value 
   * @returns 
   */
  findIndexOfLastY2D(points: Point[][], value: number): number
  {
    let x: number = 0 
    for (let m: number = 0; m < points.length; m++)
    {
      let tempX = this.findIndexOfLastY(points[m], value);
      if (tempX > x) x = tempX;
    }
    return x;
  }

  findIndexOfFirstY2D(points: Point[][], value: number): number
  {
    let x: number = points[0].length;
    for (let m: number = 0; m < points.length; m++)
    {
      for (let i: number = 0; i < points[m].length; i++)
      {
        let tempX = this.findIndexOfFirstY(points[m], value);
        if (tempX < x) x = tempX;
      }
    }
    return x;
  }

  findIndexOfLastY3D(points: Point[][][], value: number): number
  {
    let x: number = 0 
    for (let m: number = 0; m < points.length; m++)
    {
      let tempX = this.findIndexOfLastY2D(points[m], value);
      if (tempX > x) x = tempX;
    }
    return x;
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
        this.deviationLineData = [];
        this.loadAnomalyAmplitudes();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS)
      {
        this.deviationLineData = [];
        this.loadAnomalyAmplitudesSeasons();
        // We can disable some of the lines initially here
        this.toggleSeries("Fall", 11);
        this.toggleSeries("Fall", 10);
        this.toggleSeries("Fall", 9);
        this.toggleSeries("Spring", 5);
        this.toggleSeries("Spring", 4);
        this.toggleSeries("Spring", 3);
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_AMPLITUDES_AVE_DIFFS_30_YRS)
      {
        this.deviationLineData = [];
        this.loadAnomalyAmplitudesDifferences();
      }
      else if (selectedValue === this.weatherDataService.PLOT_MONTHLY_MEANS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        console.log('Plotting monthly averages')
        this.loadMonthlyAverages(true);
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadNYearMonthlyAverages(true);
        // We disable all the lines initially here and enable one
        this.disableLines();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadNYearMonthlyAverageDepartures(true);
        // We disable all the lines initially here and then enable one
        this.disableLines();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_VARIANCES)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadNYearVariances(true);
        for (let i: number = 1; i < 5; i++)
        {
          this.toggleAverageSeries(this.weatherDataService.LABELS[12 + i], i);
        }
        for (let i: number = 1; i < 5; i++)
        {
          this.toggleAverageSeries(this.weatherDataService.LABELS[29 + i], i + 5);
        }
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_VARIANCE_DEVS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadNYearVarianceDevs(true);
        for (let i: number = 1; i < 5; i++)
        {
          this.toggleAverageSeries(this.weatherDataService.LABELS[12 + i], i);
        }
        for (let i: number = 1; i < 5; i++)
        {
          this.toggleAverageSeries(this.weatherDataService.LABELS[29 + i], i + 5);
        }
      }
      else if (selectedValue === this.weatherDataService.PLOT_MONTHLY_MEAN_WINDS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadMonthlyAverages(false);
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadNYearMonthlyAverages(false);
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS)
      {
        this.deviationLineData = [];
        this.averageLineData = [];
        this.loadNYearVariances(false);
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_90YR)
      {
        this.deviationLineData = []
        this.upperRange = 0;
        this.load90yrAnomalyDurations();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_30YR)
      {
        this.deviationLineData = []
        this.upperRange = 0;
        this.load30yrAnomalyDurations();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR)
      {
        this.deviationLineData = []
        this.upperRange = 0;
        this.load90yrAnomalyDurationsBySeason();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR)
      {
        this.deviationLineData = []
        this.upperRange = 0;
        this.load30yrAnomalyDurationsBySeason();
      }
      else if (selectedValue === this.weatherDataService.PLOT_SEASONAL_CYCLES || selectedValue === this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND)
      {
        this.load30yrSeasonalCycles();
      }
      else if (selectedValue === this.weatherDataService.RAW_DATA)
      {
        this.router.navigate(['/ngx-graph-data']);
      }

    }
  }

  private disableLines()
  {
    // We disable all the lines initially here
    for (let i: number = 0; i < this.weatherDataService.LABELS.length; i++)
    {
      this.toggleAverageSeries(this.weatherDataService.LABELS[i], i);
    }
    this.toggleAverageSeries(this.weatherDataService.LABELS[12], 12);
  }

  onChangeOfBinAvesUpdate(event: Event): void
  {
    console.log ("Updating running average to " + this.noOfBins + " bins");
    this.deviationLineData = [];
    this.loadAnomalyAmplitudesDifferences();
  }

  onChangeOfYearsUpdate(event: Event): void
  {
    if (this.noOfYears > 45) this.noOfYears = 45;
    if (this.noOfYears < 1) this.noOfYears = 1;
	  
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS) this.loadNYearMonthlyAverages(true);
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS) this.loadNYearMonthlyAverageDepartures(true);
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS) this.loadNYearMonthlyAverages(false);
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES || this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCE_DEVS)
    {
      this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES ? this.loadNYearVariances(true) : this.loadNYearVarianceDevs(true);
      for (let i: number = 1; i < 5; i++)
      {
        this.toggleAverageSeries(this.weatherDataService.LABELS[i + 12], i);
      }
      for (let i: number = 1; i < 5; i++)
      {
        this.toggleAverageSeries(this.weatherDataService.LABELS[i + 29], i + 5);
      }
      return;
    }
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS) this.loadNYearVariances(false);
    // We disable all the lines initially here
    for (let i: number = 0; i < this.weatherDataService.LABELS.length; i++)
    {
      this.toggleAverageSeries(this.weatherDataService.LABELS[i], i);
    }
    this.toggleAverageSeries(this.weatherDataService.LABELS[12], 12);

  }

  onChangeOfThresholdUpdate(event: Event): void
  {
    if (this.threshold < 0) this.threshold = 0;
    this.deviationLineData = [];
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR)this.load30yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_90YR) this.load90yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR) this.load90yrAnomalyDurationsBySeason();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR) this.load30yrAnomalyDurationsBySeason();
  }

  onChangeOfRangeUpdate(event: Event): void
  {
    if (this.upperRange < 0) this.upperRange = 0;
    this.deviationLineData = [];
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR)this.load30yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_90YR) this.load90yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR) this.load90yrAnomalyDurationsBySeason();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR) this.load30yrAnomalyDurationsBySeason();
  }

  onChangeOfSeasonUpdate(event: Event): void
  {
    this.upperRange = 0;
    this.deviationLineData = [];
    this.load30yrAnomalyDurationsBySeason();
  }

  addDeviationLineSeries(color: string, seriesName: string, newData: Point[]): void
  {
    console.log('Adding lines series with new Data length: ' + newData.length);
  }

  convertDeviationSeriesWithLog(label: string, points: Point[], useLog: boolean): NgxSeries 
  {
    if (!useLog) return this.convertDeviationSeries(label, points);

    const transformed: Point[] = [];

    for (const p of points) 
    {
      const y = p.y > 0 ? Math.log10(p.y) : 1;
      transformed.push(
        {
          x: p.x,
          y,
        });
    }
    return this.convertDeviationSeries(label, transformed);
  }

  convertDeviationSeries(label: string, points: Point[]): NgxSeries
  {
    return {    // One HAS to have the brace on the same line. If not, a semi-colon is automatically inserted. Happens only with the return.
      name: label,
      series: points.map(p => ({
          name: p.x,   // or formatDate(p.x) if it's a timestamp
          value: p.y
        }))
    };
  }

  addAverageLineSeries(color: string, seriesName: string, newData: MonthlyAverage[], isTemperature: boolean): void
  {
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void 
  {
    const chartContainer2 = this.document.getElementById('chartContainer2');
    if (chartContainer2) 
    {

        //width: chartContainer2.offsetWidth,
        //height: chartContainer2.offsetHeight

    }
  }

}
