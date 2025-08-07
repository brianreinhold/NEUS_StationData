import { AfterViewInit, ChangeDetectorRef, Component, HostListener, Inject, DOCUMENT } from '@angular/core';
import { CubicCoefficients, HourlyData, MonthlyAverage, MonthlySeries, Point, QuadraticCoefficients, WeatherDataService } from '../services/weather-data.service';
import { Router } from '@angular/router';
import { AgChartsModule } from 'ag-charts-angular';
import { AgCartesianChartOptions, 
          AgLineSeriesOptions, AgLineSeriesTooltipRendererParams} from 'ag-charts-community';

import { FormsModule } from '@angular/forms';


@Component({
  selector: 'app-graph-deviations',
  imports: [AgChartsModule, FormsModule],
  templateUrl: './graph-deviations.component.html',
  styleUrl: './graph-deviations.component.css'
})
export class GraphDeviationsComponent implements AfterViewInit
{
  public chartOptions = {} as AgCartesianChartOptions;

  period: number = 365 * 24 * 10 + 2 * 24; // 10 365-day years + 2 extra days for two leap years. There COULD be three if the start year is a leap year.
  lowerCount: number = -70;
  upperCount: number = 70;
  startIndex: number = 0;
  numberOfHours: number = this.period;
  dataType: string = '';
  noOfYears: number = 1;
  threshold: number = 20;   // 20-degree default threshold for persistent anomalies
  upperRange: number = 0;
  selectSeason: boolean[] = [true, false, false, false]; // winter, spring, summer, fall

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
      { value: this.weatherDataService.PLOT_MONTHLY_MEANS, label: 'Mean temperature over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS, label: 'N-year running mean temperature over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS, label: 'N-year running mean temperature over time minus 90-yr average' },
      { value: this.weatherDataService.PLOT_N_YEAR_VARIANCES, label: 'N-year running mean temperature variances over time' },
      { value: this.weatherDataService.PLOT_MONTHLY_MEAN_WINDS, label: 'Mean wind over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS, label: 'N-year running mean wind over time' },
      { value: this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS, label: 'N-year running mean wind variances over time' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_90YR, label: '90-year Anomaly Duration Distributions' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_30YR, label: '30-year Anomaly Duration Distributions' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR, label: '90-year Anomaly Duration Distributions by season' },
      { value: this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR, label: '30-year Anomaly Duration Distributions by season' },
      { value: this.weatherDataService.PLOT_SEASONAL_CYCLES, label: 'Seasonal temperature cycles' },
      { value: this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND, label: 'Seasonal wind speed cycles' },
      { value: this.weatherDataService.RAW_DATA, label: 'Data plots' },
    ];
  }

  ngAfterViewInit(): void 
  {
    this.displayData();
  }

  displayData(): void
  {
    let startYear: number = 1935;
    this.numberOfHours = this.period;
    // Compute anomaly distribution for 9 10 year periods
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
    if (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS )
    {
      return 'Anomaly Amplitudes from ' + (-this.weatherDataService.deviationRange + this.lowerCount) + '°F to ' + 
                                          + (-this.weatherDataService.deviationRange + this.upperCount) + ' °F';
    }
    if (this.dataType === this.weatherDataService.PLOT_MONTHLY_MEANS) return 'Monthly means from 1935 to 2024';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS) return this.noOfYears.toString() + '-year temperature means';
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES) return this.noOfYears.toString() + '-year temperature variances';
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
    this.generateDeviationChart();
    console.log('Range:' + this.lowerCount + ' to ' + this.upperCount);
    this.addDeviationLineSeries('rgb(255, 50, 0)', '1935-1945', this.weatherDataService.deviations[0].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 100, 0)', '1945-1955', this.weatherDataService.deviations[1].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 200, 0)', '1955-1965', this.weatherDataService.deviations[2].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(100, 200, 0)', '1965-1975', this.weatherDataService.deviations[3].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 150, 0)', '1975-1985', this.weatherDataService.deviations[4].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 100, 100)', '1985-1995', this.weatherDataService.deviations[5].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 100, 200)', '1995-2005', this.weatherDataService.deviations[6].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 0, 255)', '2005-2015', this.weatherDataService.deviations[7].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 0, 150)', '2015-2025', this.weatherDataService.deviations[8].slice(this.lowerCount, this.upperCount));
    this.cdr.detectChanges();
  }

  loadAnomalyAmplitudesSeasons(): void
  {
    this.weatherDataService.getSeasonal30YrDeviations();

    // This method finds the greatest negative anomaly that has at least one occurance in the entire set of arrays
    // That value will be the start of the x-axis
    this.lowerCount = this.findIndexOfFirstY2D(this.weatherDataService.seasonalDevs, 1);
    // This method finds the greatest postive anomaly that has at least one occurance in the entire set of arrays
    // That value will be the end of the x-axis.
    this.upperCount = this.findIndexOfLastY2D(this.weatherDataService.seasonalDevs, 1);
    this.generateDeviationChart();
    console.log('Range:' + this.lowerCount + ' to ' + this.upperCount);

    this.addDeviationLineSeries('rgb(0, 0, 150)', 'Winter 1935-1965', this.weatherDataService.seasonalDevs[0].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 0, 255)', 'Winter 1965-1995', this.weatherDataService.seasonalDevs[1].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 100, 255)', 'Winter 1995-2025', this.weatherDataService.seasonalDevs[2].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 150, 100)', 'Spring 1935-1965', this.weatherDataService.seasonalDevs[3].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(0, 150, 0)', 'Spring 1965-1995', this.weatherDataService.seasonalDevs[4].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(100, 200, 0)', 'Spring 1995-2025', this.weatherDataService.seasonalDevs[5].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 150, 0)', 'Summer 1935-1965', this.weatherDataService.seasonalDevs[6].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 100, 0)', 'Summer 1965-1995', this.weatherDataService.seasonalDevs[7].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 50, 0)', 'Summer 1995-2025', this.weatherDataService.seasonalDevs[8].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(150, 0, 200)', 'Fall 1935-1965', this.weatherDataService.seasonalDevs[9].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 0, 255)', 'Fall 1965-1995', this.weatherDataService.seasonalDevs[10].slice(this.lowerCount, this.upperCount));
    this.addDeviationLineSeries('rgb(255, 100, 200)', 'Fall 1995-2025', this.weatherDataService.seasonalDevs[11].slice(this.lowerCount, this.upperCount));
    this.cdr.detectChanges();
  }

  loadMonthlyAverages(): void
  {
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Temperature °F';
    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                this.weatherDataService.LABELS[i], 
                                this.weatherDataService.monthlySeries[i].averages, true);
    }
  }

  loadNYearMonthlyAverages(): void
  {
    this.weatherDataService.computeNYearRunningMeans(this.noOfYears);
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Temperature °F';
    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                this.weatherDataService.LABELS[i], 
                                this.weatherDataService.monthlyRunningMeanSeries[i].averages, true);
      let fitData: MonthlyAverage[] = this.weatherDataService.computeBestFit(this.weatherDataService.monthlyRunningMeanSeries[i].averages, true);
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                  this.weatherDataService.LABELS[i + 17], 
                                  fitData, true);
     }
  }

  loadNYearMonthlyAverageDepartures(): void
  {
    this.weatherDataService.computeNYearRunningMeans(this.noOfYears);
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Temperature °F';

    this.weatherDataService.averageOfAverages.averages = []; // Clear array
    for (let month: number = this.weatherDataService.JAN; month <= this.weatherDataService.ANN; month++)
    {
      let temp: number = 0;
      let wind: number = 0;
      for (let i: number = 0; i < this.weatherDataService.monthlyRunningMeanSeries[month].averages.length; i++)
      {
          temp = temp + this.weatherDataService.monthlyRunningMeanSeries[month].averages[i].temperature;
          wind = wind + this.weatherDataService.monthlyRunningMeanSeries[month].averages[i].windSpeed;
      }
      let ave: MonthlyAverage = 
        {
          temperature: temp / this.weatherDataService.monthlyRunningMeanSeries[month].averages.length,
          windSpeed: wind / this.weatherDataService.monthlyRunningMeanSeries[month].averages.length,
          year: month.toString()
        }
      this.weatherDataService.averageOfAverages.averages.push(ave);
      this.weatherDataService.averageOfAverages.month = month;
    }

    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      let devs: MonthlyAverage[] = [];
      console.log("Average for period " + this.weatherDataService.monthlyRunningMeanSeries[i].month + " is " +
                  this.weatherDataService.averageOfAverages.averages[i].temperature);
      let tempSum: number = 0
      for (let j: number = 0; j < this.weatherDataService.monthlyRunningMeanSeries[i].averages.length; j++)
      {
        let dev: MonthlyAverage = {
          temperature: this.weatherDataService.monthlyRunningMeanSeries[i].averages[j].temperature -
                      this.weatherDataService.averageOfAverages.averages[i].temperature,
          windSpeed: this.weatherDataService.monthlyRunningMeanSeries[i].averages[j].windSpeed -
                      this.weatherDataService.averageOfAverages.averages[i].windSpeed,
          year: this.weatherDataService.monthlyRunningMeanSeries[i].averages[j].year
        }
        tempSum = tempSum + dev.temperature;
        devs.push(dev);
      }
      console.log("Sum of devs " + tempSum);
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], this.weatherDataService.LABELS[i], devs, true);
      let fitData: MonthlyAverage[] = this.weatherDataService.computeBestFit(devs, true);
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                  this.weatherDataService.LABELS[i + 17], 
                                  fitData, true);
    }
  }

  loadNYearVariances(): void
  {
    this.weatherDataService.computeSeasonalRunningMeanVariances(this.noOfYears);
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Temperature °F';
    for (let i: number = this.weatherDataService.WINTER; i <= this.weatherDataService.ANNUAL; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i + this.weatherDataService.WIN], 
                                this.weatherDataService.LABELS[i + this.weatherDataService.WIN], 
                                this.weatherDataService.seasonalRunningMeanVariances[i].averages, true);
    }
  }

  loadMonthlyAverageWinds(): void
  {
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Wind Speed mph';
    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                this.weatherDataService.LABELS[i], 
                                this.weatherDataService.monthlySeries[i].averages, false);
    }
  }

  loadNYearMonthlyAverageWinds(): void
  {
    this.weatherDataService.computeNYearRunningMeans(this.noOfYears);
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Wind Speed; mph';
    for (let i: number = this.weatherDataService.JAN; i <= this.weatherDataService.ANN; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i], 
                                this.weatherDataService.LABELS[i], 
                                this.weatherDataService.monthlyRunningMeanSeries[i].averages, false);
    }
  }

  loadNYearVariancesWinds(): void
  {
    this.weatherDataService.computeSeasonalRunningMeanVariances(this.noOfYears);
    this.generateAveragesChart();
    if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Wind Speed; mph';
    for (let i: number = this.weatherDataService.WINTER; i <= this.weatherDataService.ANNUAL; i++)
    {
      this.addAverageLineSeries(this.weatherDataService.COLORS[i + this.weatherDataService.WIN], 
                                this.weatherDataService.LABELS[i + this.weatherDataService.WIN], 
                                this.weatherDataService.seasonalRunningMeanVariances[i].averages, false);
    }
  }

  load30yrSeasonalCycles(): void
  {
    this.weatherDataService.compute30YearSeasonalCycles();
    let seasonalCycles: MonthlySeries[] = [];
    for (let i: number = 0; i < 3; i++)
    {
      seasonalCycles.push(this.loadSeasonalCycle(this.weatherDataService.seasonalData30[i]));
    }
    this.weatherDataService.compute90YearSeasonalCycle();
    seasonalCycles.push(this.loadSeasonalCycle(this.weatherDataService.seasonalData90));

    this.generateAveragesChart();
    if (this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES)
    {
      if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Temperature °F';
      this.addAverageLineSeries('rgb(255, 0, 0)', 'Seasonal Temperature cycle 1935-1965', seasonalCycles[0].averages, true);
      this.addAverageLineSeries('rgb(255, 100, 0)', 'Seasonal Temperature cycle 1965-1995', seasonalCycles[1].averages, true);
      this.addAverageLineSeries('rgb(255, 150, 0)', 'Seasonal Temperature cycle 1995-2025', seasonalCycles[2].averages, true);
      this.addAverageLineSeries('rgb(0, 0, 0)', 'Seasonal Temperature cycle 1935-2025', seasonalCycles[3].averages, true);
    }
    if (this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND)
    {
      if (this.chartOptions.axes && this.chartOptions.axes[1] && this.chartOptions.axes[1].title) this.chartOptions.axes[1].title.text = 'Wind Speed mph';
      this.addAverageLineSeries('rgb(0, 0, 255)', 'Seasonal Windspeeds 1935-1965', seasonalCycles[0].averages, false);
      this.addAverageLineSeries('rgb(0, 100, 255)', 'Seasonal Windspeeds  1965-1995', seasonalCycles[1].averages, false);
      this.addAverageLineSeries('rgb(0, 150, 255)', 'Seasonal Windspeeds  1995-2025', seasonalCycles[2].averages, false);
      this.addAverageLineSeries('rgb(0, 0, 0)', 'Seasonal Windspeeds cycle 1935-2025', seasonalCycles[3].averages, false);
    }
  }

  loadSeasonalCycle(seasonalData: HourlyData[]): MonthlySeries
  {
    let averages: MonthlyAverage[] = new Array(365);
    for ( let j: number = 0; j < 365; j++)
    {
      let average: MonthlyAverage = {
        temperature: seasonalData[j].temperature,
        windSpeed: seasonalData[j].windSpeed,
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
    this.weatherDataService.computeAnomalyDurations(this.threshold, '1/1/1935', '3/18/2025');
    this.weatherDataService.computeAnomalyDurationDistribution(this.weatherDataService.anomalyLen90.anomalies);
    // These have already been scoped to go out to the maximum

    let upper: number = this.findIndexOfLastY(this.weatherDataService.positiveAnomalyDistribution, 1);
    let upperN: number = this.findIndexOfLastY(this.weatherDataService.negativeAnomalyDistribution, 1);
    upper = upperN > upper ? upperN : upper;
    if (this.upperRange === 0 ) this.upperRange = upper;

    this.generateDeviationChart();
    this.addDeviationLineSeries('rgb(255, 50, 0)', 'Positive Events', this.weatherDataService.positiveAnomalyDistribution.slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 50, 255)', 'Negative Events', this.weatherDataService.negativeAnomalyDistribution.slice(1, this.upperRange));
  }

  load30yrAnomalyDurations(): void
  {
    let startDates: string[] = ['1/1/1935', '1/1/1965', '1/1/1995'];
    let endDates: string[] = ['1/1/1965', '1/1/1995', '1/1/2025'];
    this.weatherDataService.getAnomalyDistributions(this.threshold, startDates, endDates);
    this.generateDeviationChart();
    let upper: number = this.findIndexOfLastY2D(this.weatherDataService.positiveAnomalyDistributions, 1);
    let upperN: number = this.findIndexOfLastY2D(this.weatherDataService.negativeAnomalyDistributions, 1);
    upper = upperN > upper ? upperN : upper;
    if (this.upperRange === 0) this.upperRange = upper;

    this.addDeviationLineSeries('rgb(255, 0, 0)', 'Positive Events 1935-1965', this.weatherDataService.positiveAnomalyDistributions[0].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(255, 100, 0)', 'Positive Events 1965-1995', this.weatherDataService.positiveAnomalyDistributions[1].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(255, 150, 0)', 'Positive Events 1995-2025', this.weatherDataService.positiveAnomalyDistributions[2].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 0, 255)', 'Negative Events 1935-1965', this.weatherDataService.negativeAnomalyDistributions[0].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 100, 255)', 'Negative Events 1965-1995', this.weatherDataService.negativeAnomalyDistributions[1].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 150, 255)', 'Negative Events 1995-2025', this.weatherDataService.negativeAnomalyDistributions[2].slice(1, this.upperRange));
  }

  load90yrAnomalyDurationsBySeason(): void
  {
    this.weatherDataService.computeAnomalyDurations(this.threshold, '1/1/1935', '3/18/2025');
    this.weatherDataService.computeAnomalyDurationDistribution(this.weatherDataService.anomalyLen90.anomalies);
    this.generateDeviationChart();
    let upper: number = this.findIndexOfLastY2D(this.weatherDataService.positiveAnomalyDistributionSeason, 1);
    let upperN: number = this.findIndexOfLastY2D(this.weatherDataService.negativeAnomalyDistributionSeason, 1);
    upper = upperN > upper ? upperN : upper;

    if (this.upperRange === 0 ) this.upperRange = upper;

    this.addDeviationLineSeries('rgb(255, 50, 0)', 'Winter Positive Events', this.weatherDataService.positiveAnomalyDistributionSeason[0].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(255, 100, 0)', 'Spring Positive Events', this.weatherDataService.positiveAnomalyDistributionSeason[1].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(255, 150, 0)', 'Summer Positive Events', this.weatherDataService.positiveAnomalyDistributionSeason[2].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(150, 150, 0)', 'Fall Positive Events', this.weatherDataService.positiveAnomalyDistributionSeason[3].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 50, 255)', 'Winter Negative Events', this.weatherDataService.negativeAnomalyDistributionSeason[0].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 100, 255)', 'Spring Negative Events', this.weatherDataService.negativeAnomalyDistributionSeason[1].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 150, 255)', 'Summer Negative Events', this.weatherDataService.negativeAnomalyDistributionSeason[2].slice(1, this.upperRange));
    this.addDeviationLineSeries('rgb(0, 200, 255)', 'Fall Negative Events', this.weatherDataService.negativeAnomalyDistributionSeason[3].slice(1, this.upperRange));
  }

  load30yrAnomalyDurationsBySeason(): void
  {
    let startDates: string[] = ['1/1/1935', '1/1/1965', '1/1/1995'];
    let endDates: string[] = ['1/1/1965', '1/1/1995', '1/1/2025'];
    this.weatherDataService.getAnomalyDistributionsBySeason(this.threshold, startDates, endDates);
    this.generateDeviationChart();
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


    for (let i: number = 0; i < this.selectSeason.length; i++)
    {
      if (this.selectSeason[i]) this.plotDurationsForSeason(i);
    }
  }

  private plotDurationsForSeason(season: number): void
  {
    // DOne in two separate for loops so the postive and negative anomalies are grouped together in the legend
    for (let i: number = 0; i < 3; i++)
    {
      // Lengthen the shorter arrays to this.upperRange
      this.weatherDataService.positiveAnomalyDistributionsSeason[season][i] = 
              this.extendPointArray(this.weatherDataService.positiveAnomalyDistributionsSeason[season][i], this.upperRange);
      this.addDeviationLineSeries(this.weatherDataService.SEASONS_COLORS[i + season * 6], this.weatherDataService.SEASON_LABELS[i + season * 6], 
              this.weatherDataService.positiveAnomalyDistributionsSeason[season][i].slice(1, this.upperRange));
    }
    for (let i: number = 0; i < 3; i++)
    {
      this.weatherDataService.negativeAnomalyDistributionsSeason[season][i] = 
              this.extendPointArray(this.weatherDataService.negativeAnomalyDistributionsSeason[season][i], this.upperRange);
      this.addDeviationLineSeries(this.weatherDataService.SEASONS_COLORS[i + season * 6 + 3], this.weatherDataService.SEASON_LABELS[i + season * 6 + 3], 
              this.weatherDataService.negativeAnomalyDistributionsSeason[season][i].slice(1, this.upperRange));
    }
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
        this.loadAnomalyAmplitudes();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS)
      {
        this.loadAnomalyAmplitudesSeasons();
      }
      else if (selectedValue === this.weatherDataService.PLOT_MONTHLY_MEANS)
      {
        this.loadMonthlyAverages();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS)
      {
        this.loadNYearMonthlyAverages();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS)
      {
        this.loadNYearMonthlyAverageDepartures();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_VARIANCES)
      {
        this.loadNYearVariances();
      }
      else if (selectedValue === this.weatherDataService.PLOT_MONTHLY_MEAN_WINDS)
      {
        this.loadMonthlyAverageWinds();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS)
      {
        this.loadNYearMonthlyAverageWinds();
      }
      else if (selectedValue === this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS)
      {
        this.loadNYearVariancesWinds();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_90YR)
      {
        this.upperRange = 0;
        this.load90yrAnomalyDurations();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_30YR)
      {
        this.upperRange = 0;
        this.load30yrAnomalyDurations();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR)
      {
        this.upperRange = 0;
        this.load90yrAnomalyDurationsBySeason();
      }
      else if (selectedValue === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR)
      {
        this.upperRange = 0;
        this.load30yrAnomalyDurationsBySeason();
      }
      else if (selectedValue === this.weatherDataService.PLOT_SEASONAL_CYCLES || selectedValue === this.weatherDataService.PLOT_SEASONAL_CYCLES_WIND)
      {
        this.load30yrSeasonalCycles();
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
    if (this.noOfYears < 1) this.noOfYears = 1;
	  
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEANS) this.loadNYearMonthlyAverages();
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_DEVS) this.loadNYearMonthlyAverageDepartures();
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_MONTHLY_MEAN_WINDS) this.loadNYearMonthlyAverageWinds();
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES) this.loadNYearVariances();
    if (this.dataType === this.weatherDataService.PLOT_N_YEAR_VARIANCES_WINDS) this.loadNYearVariancesWinds();

  }

  onChangeOfThresholdUpdate(event: Event): void
  {
    if (this.threshold < 0) this.threshold = 0;
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR)this.load30yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_90YR) this.load90yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR) this.load90yrAnomalyDurationsBySeason();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR) this.load30yrAnomalyDurationsBySeason();
  }

  onChangeOfRangeUpdate(event: Event): void
  {
    if (this.upperRange < 0) this.upperRange = 0;
    if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_30YR)this.load30yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_90YR) this.load90yrAnomalyDurations();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_90YR) this.load90yrAnomalyDurationsBySeason();
    else if (this.dataType === this.weatherDataService.ANOMALY_DURATIONS_SEASON_30YR) this.load30yrAnomalyDurationsBySeason();
  }

  onChangeOfSeasonUpdate(event: Event): void
  {
    this.upperRange = 0;
    this.load30yrAnomalyDurationsBySeason();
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
            text: (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES || 
                   this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS) ? 'Anomaly Amplitude °F' : 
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
    console.log('Adding lines series with new Data length: ' + newData.length);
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
          return (this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES ||
                  this.dataType === this.weatherDataService.ANOMALY_AMPLITUDES_30_YR_SEASONS) ?
               `Number of anomalies ${value} during <br>${seriesName} with departure: ${params.datum[params.xKey]} °F` :
               //`Anomaly Amplitude: ${params.datum[params.xKey]} °F<br>${seriesName}: ${value}` :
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
            text: this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES ? 'Day of Year' : 'Year', // Label for the bottom (x-axis)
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

  addAverageLineSeries(color: string, seriesName: string, newData: MonthlyAverage[], isTemperature: boolean): void
  {
    const seriesKey: string = `series${this.chartOptions.series!.length + 1}`; // Create a unique key dynamically
  
    if (!this.chartOptions.data || this.chartOptions.data.length === 0) 
    {
      this.chartOptions.data = newData.map(average => ({
        year: average.year, // Ensure xKey exists
        [seriesKey]: isTemperature ? average.temperature : average.windSpeed, // Create the dynamic key for the series
      }));
    } 
    else 
    {
      this.chartOptions.data = this.chartOptions.data.map((existingAverage, index) => ({
        ...existingAverage,
        [seriesKey]: isTemperature ? newData[index]?.temperature : newData[index]?.windSpeed, // Safely map the new data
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
        size: this.dataType === this.weatherDataService.PLOT_SEASONAL_CYCLES ? 3 : 6, // Size of the marker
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
