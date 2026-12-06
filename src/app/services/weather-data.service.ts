import { Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import Swal from 'sweetalert2';


export interface CsvData
{
  date: string;
  maxTemp: number;
  minTemp: number;
  precip: number;
  snowfall: number;
  snowDepth: number;
  season: number;
}

export interface FieldData
{
  date: string;
  value: number;
  season: number;
}

export interface Point
{
  x: number; // whatever is being plotted on x
  y: number; // whatever is being plotted on y
  [key: string]: number | undefined; // For graphing nightmares
}

export interface SplineCoefficients 
{
  a: number[]; // Coefficient for constant terms
  b: number[]; // Coefficient for linear terms
  c: number[]; // Coefficient for quadratic terms
  d: number[]; // Coefficient for cubic terms
}

export interface QuadraticCoefficients 
{
  a: number;    // For Getting best fit of data to a*t*t + b*t + c = y(t)
  b: number;
  c: number;
}

export interface CubicCoefficients 
{
  a: number; // Coefficient for t³
  b: number; // Coefficient for t²
  c: number; // Coefficient for t
  d: number; // Constant term
}

interface QuarticCoefficients {
  a: number; // Coefficient for x^4
  b: number; // Coefficient for x^3
  c: number; // Coefficient for x^2
  d: number; // Coefficient for x
  e: number; // Constant term
}

export interface MonthlyAverage
{
  aveValue: number;
  year: string;
}

export interface MonthlySeries
{
  averages: MonthlyAverage[];   // contains the monthly average
  month: number;                // which month (0-11). 12-15 are the seasons and 16 is annual
}

export interface PersistentAnomaly
{
  duration: number;   // The duration of the anomaly in hours above/below a certain degree/speed threshold
  sign: boolean;      // true = positive anomaly false = negative anomaly
  startIndex: number; // The index of the anomaly start
  startDate: string;  // The date of the anomaly start
  season: number;     // What season the anomaly is in:
                      //    WINTER: number = 0; 
                      //    SPRING: number = 1;
                      //    SUMMER: number = 2;
                      //    FALL: number = 3;
}

export interface PersistentAnomalies
{
  anomalies: PersistentAnomaly[];
  threshold: number;
}

export const daysToStartOfMonth: number[] = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const daysPerMonth: number[] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export let MSMTS_PER_DAY: number = 1;


@Injectable({
  providedIn: 'root'
})
export class WeatherDataService {

  // Seasons definitions:
  // Winter: Dec 20 - Mar 22  93-94 days
  // Spring: Mar 23 - Jun 6   76 days
  // Summer: Jun 7 - Sept 16  102 days
  // Fall: Sept 17 - Dec 19  94 days

  // WINTER_START: string = "-12-20";// "-12-03" //"-12-20"
  // SPRING_START: string = "-03-23"; // "-03-15" //"-03-23"
  // SUMMER_START: string = "-06-07"; // "-06-05" //"-06-07"
  // FALL_START: string = "-09-17"; // "-09-17" //"-09-08"

  WINTER_START: string = "-12-15"// "12/3" //"12/20"
  SPRING_START: string = "-03-15" // "3/15" //"3/23"
  SUMMER_START: string = "-06-15" // "6/5" //"6/7"
  FALL_START: string = "-9-15" // "9/17" //"9/8"

  daysToStartOfSeason: number[] = [354, 82, 158, 220];
  daysToEndOfSeason: number[] = [82, 158, 220, 354];

  // Seasons codes used in hourly data
  readonly WINTER: number = 0;    // Effectively makes it a 'const'
  readonly SPRING: number = 1;
  readonly SUMMER: number = 2;
  readonly FALL: number = 3;
  readonly ANNUAL: number = 4;

  readonly JAN: number = 0;
  readonly FEB: number = 1;
  readonly MAR: number = 2;
  readonly APR: number = 3;
  readonly MAY: number = 4;
  readonly JUN: number = 5;
  readonly JUL: number = 6;
  readonly AUG: number = 7;
  readonly SEP: number = 8;
  readonly OCT: number = 9;
  readonly NOV: number = 10;
  readonly DEC: number = 11;
  readonly WIN: number = 12;
  readonly SPR: number = 13;
  readonly SUM: number = 14;
  readonly AUT: number = 15;
  readonly ANN: number = 16;

  readonly ANOMALY_AMPLITUDES: string = 'plotDeviations';
  readonly ANOMALY_AMPLITUDES_30_YR_SEASONS = 'plotSeasonalDevs30';
  readonly ANOMALY_AMPLITUDES_AVE_DIFFS_30_YRS = 'plotDevAveDiffs30';
  readonly PLOT_MONTHLY_MEANS: string = 'plotMonthlyMeans';
  readonly PLOT_N_YEAR_MONTHLY_MEANS: string = 'plotNyearMonthlyMeans';
  readonly PLOT_N_YEAR_MONTHLY_MEAN_DEVS: string = 'plotNyearMonthlyMeanDevs';
  readonly PLOT_N_YEAR_VARIANCES: string = 'plotNyearVar';
  readonly PLOT_N_YEAR_VARIANCE_DEVS: string = 'plotNyearVarDevs';
  readonly PLOT_MONTHLY_MEAN_WINDS: string = 'plotMonthlyMeanWinds';
  readonly PLOT_N_YEAR_MONTHLY_MEAN_WINDS: string = 'plotNyearMonthlyMeanWinds';
  readonly PLOT_N_YEAR_VARIANCES_WINDS: string = 'plotNyearVarWinds';
  readonly ANOMALY_DURATIONS_90YR: string = 'anomalyLen90';
  readonly ANOMALY_DURATIONS_30YR: string = 'anomalyLen30';
  readonly ANOMALY_DURATIONS_SEASON_90YR: string = 'anomalyLenSeason90';
  readonly ANOMALY_DURATIONS_SEASON_30YR: string = 'anomalyLenSeason30';
  readonly RAW_DATA: string = 'rawData';
  readonly NEW_FILE: string = 'newFile';

  readonly RAW_DATA_WIND: string = 'rawDataWind';
  readonly PLOT_90_YEAR_SEASONAL_CYCLE_WIND: string = 'plot90cycleWind';
  readonly REMOVE_90_YEAR_SEASONAL_CYCLE_WIND: string = 'remove90cycleWind';
  

  readonly NGX_CHARTS: string = 'ngxCharts'
  readonly AG_CHARTS: string = 'agCharts'

  readonly REMOVE_90_YEAR_SEASONAL_CYCLE: string = 'remove90cycle';
  readonly PLOT_90_YEAR_SEASONAL_CYCLE: string = 'plot90cycle';
  readonly PLOT_SEASONAL_CYCLES: string = 'plot30cycle';
  readonly PLOT_SEASONAL_CYCLES_WIND: string = 'plot30cycleWind';

  readonly COLORS: string[] = [
    'rgb(0, 120, 255)',
    'rgb(0, 0, 255)', 
    'rgb(0, 120, 170)',
    'rgb(0, 120, 100)',
    'rgb(0, 180, 0)',
    'rgb(200, 200, 0)',
    'rgb(255, 100, 0)',
    'rgb(255, 50, 0)',
    'rgb(255, 50, 150)',
    'rgb(150, 100, 200)',
    'rgb(60, 115, 170)',
    'rgb(100, 0, 170)',
    'rgb(0, 0, 0)',       //  'rgb(0, 200, 255)',
    'rgb(0, 220, 50)',
    'rgb(150, 150, 150)', // 'rgb(255, 150, 0)',
    'rgb(150, 100, 0)',
    'rgb(0, 0, 0)',
    'rgb(0, 120, 255)',
    'rgb(0, 0, 255)', 
    'rgb(0, 120, 170)',
    'rgb(0, 120, 100)',
    'rgb(0, 180, 0)',
    'rgb(200, 200, 0)',
    'rgb(255, 100, 0)',
    'rgb(255, 50, 0)',
    'rgb(255, 50, 150)',
    'rgb(150, 100, 200)',
    'rgb(60, 115, 170)',
    'rgb(100, 0, 170)',
    'rgb(0, 200, 255)',
    'rgb(0, 220, 50)',
    'rgb(255, 150, 0)',
    'rgb(150, 100, 0)',
    'rgb(0, 0, 0)',
  ];

  readonly SEASONS_COLORS: string[] = [
    'rgb(255, 0, 0)', 
    'rgb(255, 100, 0)',
    'rgb(255, 150, 0)', 
    'rgb(0, 0, 255)', 
    'rgb(0, 100, 255)',
    'rgb(0, 150, 255)',

    'rgb(255, 0, 0)', 
    'rgb(255, 100, 0)',
    'rgb(255, 150, 0)', 
    'rgb(0, 0, 255)', 
    'rgb(0, 100, 255)',
    'rgb(0, 150, 255)',
    
    'rgb(255, 0, 0)', 
    'rgb(255, 100, 0)',
    'rgb(255, 150, 0)', 
    'rgb(0, 0, 255)', 
    'rgb(0, 100, 255)',
    'rgb(0, 150, 255)',

    'rgb(255, 0, 0)', 
    'rgb(255, 100, 0)',
    'rgb(255, 150, 0)', 
    'rgb(0, 0, 255)', 
    'rgb(0, 100, 255)',
    'rgb(0, 150, 255)',
  ]

  readonly SEASON_LABELS: string[] = [
    'Positive Events Winter 1935-1965',
    'Positive Events Winter 1965-1995',
    'Positive Events Winter 1995-2025',
    'Negative Events Winter 1935-1965',
    'Negative Events Winter 1965-1995',
    'Negative Events Winter 1995-2025',

    'Positive Events Spring 1935-1965',
    'Positive Events Spring 1965-1995',
    'Positive Events Spring 1995-2025',
    'Negative Events Spring 1935-1965',
    'Negative Events Spring 1965-1995',
    'Negative Events Spring 1995-2025',

    'Positive Events Summer 1935-1965',
    'Positive Events Summer 1965-1995',
    'Positive Events Summer 1995-2025',
    'Negative Events Summer 1935-1965',
    'Negative Events Summer 1965-1995',
    'Negative Events Summer 1995-2025',

    'Positive Events Fall 1935-1965',
    'Positive Events Fall 1965-1995',
    'Positive Events Fall 1995-2025',
    'Negative Events Fall 1935-1965',
    'Negative Events Fall 1965-1995',
    'Negative Events Fall 1995-2025',
  ]

  readonly LABELS: string[] = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
    'Winter',
    'Spring',
    'Summer',
    'Fall', 
    'Annual',
    'Jan Fit',
    'Feb Fit',
    'Mar Fit',
    'Apr Fit',
    'May Fit',
    'Jun Fit',
    'Jul Fit',
    'Aug Fit',
    'Sep Fit',
    'Oct Fit',
    'Nov Fit',
    'Dec Fit',
    'Win Fit',
    'Spr Fit',
    'Sum Fit',
    'Aut Fit', 
    'Ann Fit'
  ]

  readonly PERIODS: string[] = [
    '1935-1944',
    '1945-1954',
    '1955-1964',
    '1965-1974',
    '1975-1984',
    '1985-1994',
    '1995-2004',
    '2005-2014',
    '2015-2024',
    '2025-'
  ]

  stationName: string = "";

  rawCsvData: CsvData[] = [];  // raw data untrended imported from the cvs file
  tempField: FieldData[] = [];  // This is the raw temperature data with a deterending option applied. There may be no deterending.
  tempAnomalies: FieldData[] = []; // This is the raw tempereature data with the 90-year seasonal cycle removed

  weatherField: FieldData[] = []; // This array is only used when generating a plot

  seasonalTemp90: FieldData[] = [];  // This is the 90-year temperature seasonal cycle
  seasonalTemp90Offset: FieldData[] = [];  // This array is only used when generating a plot of the 90-year seasonal cycle
  seasonalTemp90Done: boolean = false; // Indicates whether the temperature seasonal cycle has been calculated

  seasonalTemp30: FieldData[][] =  Array.from({ length: 3 }, () => []);  // This is the 30-year temperature seasonal cycles
  seasonalTemp30Offset: FieldData[][] = Array.from({ length: 3 }, () => []); // This array is only used when generating a plot.
  seasonalTemp30Done: boolean = false; // Indicates whether the 30-year seasonal cycles have been calculated

  deviationRange: number = 70;   // This is the range of the deviations shown in the plot (range from -deviationRange to +deviationRange)
  monthlySeries: MonthlySeries[] = [];  // This is the array of values of averages by month, season, and year
  monthlyRunningMeanSeries: MonthlySeries[] = []; // This is the array of values of running mean averages by month, season, and year
                                                  // Calculation of n-year running means uses the monthlySeries array and is calculated
                                                  // on the fly when a value of N is selected.
  averageOfAverages: MonthlySeries = {
    averages: [],
    month: 0
  };

  tempAverage: number[] = [0, 0, 0, 0, 0];   // Array to store the season/annual averages for a given period to compute the variance. In theory
                                      // the average should be zero since we use the tempAnomalies array. However, that is for the
                                      // 90-year period so subsets of that array will have non-zero averages. We know that the average
                                      // temperature increases in the last years so that average over the last 30 years of the 90 year
                                      // period will be > 0. We will need to subtract these averages in order to compute a reasonable variance.
  tempVariance: number[] = [0, 0, 0, 0, 0];   // Array to store seasonal/annual averagess for a given perio

  seasonalRunningMeanVariances: MonthlySeries[] = []

  deviations: Point[][] = Array.from({ length: 9 }, () => []);  // Array of the count of deviations for 10 year periods. The array has
                                                                 // 9 elements, one for each 10-year period.
  // The first [] indexes the array of Point objects. The second [] addresses a given Point object
  // There will be  an odd number of Point objects giving the deviations: -3, -2, -1, 0, 1, 2, 3  Note the center value!

  seasonalDevs: Point[][] = Array.from({ length: 12 }, () => []);  // Array of the count of deviations for 30 year periods by season.
  // The array has 12 elements, four seasons each having 3 30-year periods.
  // The first [] indexes the array of Point objects. The second [] addresses a given Point object
  // There will be  an odd number of Point objects giving the deviations: -3, -2, -1, 0, 1, 2, 3  Note the center value!

  anomalyLen90: PersistentAnomalies = {
    anomalies: [],
    threshold: 0
  };

  // For 90-year period
  positiveAnomalyDistribution: Point[] = [];
  negativeAnomalyDistribution: Point[] = [];
  persistentAnomalyDistribution: Point[][] = Array.from({ length: 2 }, () => []); // For ngx-charts
  positiveAnomalyDistributionSeason: Point[][] = Array.from({ length: 4 }, () => []);
  negativeAnomalyDistributionSeason: Point[][] = Array.from({ length: 4 }, () => []);
  persistentAnomalyDistributionSeason: Point[][] = Array.from({ length: 8 }, () => []); // For ngx-charts

  // For 30 year periods
  positiveAnomalyDistributions: Point[][] = Array.from({ length: 3 }, () => []);
  negativeAnomalyDistributions: Point[][] = Array.from({ length: 3 }, () => []);
  persistentAnomalyDistributions: Point[][] = Array.from({ length: 6 }, () => []);  // For ngx-charts
  positiveAnomalyDistributionsSeason: Point[][][] = new Array(4).fill(null).map(() => new Array(3).fill(null).map(() => []));
  negativeAnomalyDistributionsSeason: Point[][][] = new Array(4).fill(null).map(() => new Array(3).fill(null).map(() => []));
  persistentAnomalyDistributionsSeason: Point[][] = Array.from({ length: 24 }, () => []);  // For ngx-charts

  anomalyLen90Season: PersistentAnomalies[] = [{anomalies: [], threshold: 0}, 
                                         {anomalies: [], threshold: 0}, 
                                         {anomalies: [], threshold: 0}, 
                                         {anomalies: [], threshold: 0}];
  fileName: string = '';
  detrended: boolean = false;
  useMaxMin: boolean = false;
  missing: number[] = new Array(10).fill(0);

  constructor() 
  {
    this.computeDaysToStartOfSeason();
    // Initialize the array for the season cycle. There is a value calculated for each day over the 90 years.
    // Thus for each day in the year the mean of the MSMTS_PER_DAY values are taken for each of the 90 years.
    for (let i: number = 0; i < 365; i++)
    {
      let seasonalDataDay: FieldData = 
      {
        date: '',
        value: 0,
        season: this.getSeasonForDayOfYear(i),
      }
      this.seasonalTemp90.push(seasonalDataDay);  // Load 365 'empty' daily data structures.
                                                  // To be populated with the 90 year mean for each day of the year.
    }
    for (let j: number = 0; j < 3; j++) // loop over the four seasons
    {
      for (let i: number = 0; i < 365; i++)
      {
        let seasonalDataDay: FieldData = 
        {
          date: '',
          value: 0,
          season: this.getSeasonForDayOfYear(i)
        }
        this.seasonalTemp30[j].push(seasonalDataDay); // Load 365 'empty' daily data structures
                                                      // to be populated with 30 year means 
      }
    }
  }

  computeDaysToStartOfSeason()
  {
    let winDateStrs: string[] = this.WINTER_START.split('-');
    let sprDateStrs: string[] = this.SPRING_START.split('-');
    let sumDateStrs: string[] = this.SUMMER_START.split('-');
    let autDateStrs: string[] = this.FALL_START.split('-');
    let month: number = parseInt(winDateStrs[1]);
    let day: number = parseInt(winDateStrs[2]);
    this.daysToStartOfSeason[0] = daysToStartOfMonth[month - 1] + day;
    month = parseInt(sprDateStrs[1]);
    day = parseInt(sprDateStrs[2]);
    this.daysToStartOfSeason[1] = daysToStartOfMonth[month - 1] + day;
    month = parseInt(sumDateStrs[1]);
    day = parseInt(sumDateStrs[2]);
    this.daysToStartOfSeason[2] = daysToStartOfMonth[month - 1] + day;
    month = parseInt(autDateStrs[1]);
    day = parseInt(autDateStrs[2]);
    this.daysToStartOfSeason[3] = daysToStartOfMonth[month - 1] + day;
    this.daysToEndOfSeason = [this.daysToStartOfSeason[1], this.daysToStartOfSeason[2], this.daysToStartOfSeason[3], this.daysToStartOfSeason[0]];
  }

  getSeasonForDayOfYear(index: number): number
  {
    for (let i: number = 0; i < 4; i++)
    {
      // If the season crosses the year boundary 
      if (this.daysToStartOfSeason[i] > this.daysToEndOfSeason[i])
      {
        if (index >= this.daysToStartOfSeason[i] || index < this.daysToEndOfSeason[i]) return i;
      }
      else
      {
        if (index >= this.daysToStartOfSeason[i] && index < this.daysToEndOfSeason[i]) return i;
      }
    }
    return 0;  // This should never happen
  }

  //================================= READING DATA FROM CVS FILE and LOADING RAW DATA
  /**
   * Read the raw data from the cvs file. 
   * This method was originally made async since the file was read programmatically. 
   * However, CORS restrictions would not allow that unless this application was served.
   * Now we have the user select the file at program start which avoids the CORS and now we
   * can run the program locally from the index.html file. It is no longer necessary to
   * use async methods, but it doesn't hurt either.
   * @param file: Name of the file
   */
  async loadCSVFileFromUserSelection(file: File): Promise<void> 
  {
    this.stationName = file.name.replace('.csv', '');
    console.log(this.stationName);
    try 
    {
      const reader = new FileReader();
  
      const csvData = await this.readFileAsText(file); // Wait for the file to be read
      const rows = csvData.split('\n');

      if (file.name.includes('.csv'))
      {
        this.fileName = file.name;
        let period: number = 0;
        rows.forEach((row:string, index:number) => 
        {
          // index > 0 to skip file info row
          // index > 1 to skip header row; row.length > 0 to ignore empty rows
          if (index > 1 && row.length > 0) 
          {
            const columns: string[] = row.replaceAll('"', '').split(',');
            if (row.includes('/'))
            {
              console.log ("File has incorrect format ");
              return;
            }
            const data: CsvData = 
            {
              date: columns[0],
              maxTemp: this.parseWeatherValue(columns[1]),
              minTemp: this.parseWeatherValue(columns[2]),
              precip: this.parseWeatherValue(columns[3]),
              snowfall: this.parseWeatherValue(columns[4]),
              snowDepth: this.parseWeatherValue(columns[5]),
              season: 0
            };
            // To plot a time series of temperature, we need take the max and min and make two tempField array entries.
            // We will put the minimum temperature first and add to the time stamp 6:00 for 6 AM
            // For the max temperature we will add to the time stamp 18:00 for 6 PM
            // So far the csv data time stamp has only MM/DD/YYYY. To make it consistent with the MWO format we separate the
            // hour and minute with a space and no leading zero.

            // Turns out other files have used YYYY-MM-DD. We have changed that to YYYY/MM/DD.
            // Now we need to reverse that. And not only that it is padding single digits with 
            // a leading 0. WHAT A GODDAMN PAIN!!!
            this.rawCsvData.push(data);
            // let date: string = data.date;
            // let parsedDate: string[] = date.split("/");
            // if (parsedDate[0].length === 4)
            // {
            //   // Damn inconsistent file formats .... Takes out the leading 0's
            //   date = Number(parsedDate[1]).toString() + "/" + Number(parsedDate[2]).toString() + "/" + parsedDate[0];
            // }
            if (columns[0].includes('1945-01-01'))period = period + 1;
            if (columns[0].includes('1955-01-01'))period = period + 1;
            if (columns[0].includes('1965-01-01'))period = period + 1;
            if (columns[0].includes('1975-01-01'))period = period + 1;
            if (columns[0].includes('1985-01-01'))period = period + 1;
            if (columns[0].includes('1995-01-01'))period = period + 1;
            if (columns[0].includes('2005-01-01'))period = period + 1;
            if (columns[0].includes('2015-01-01'))period = period + 1;
            if (columns[0].includes('2025-01-01'))period = period + 1;
            if (this.useMaxMin)
            {
              MSMTS_PER_DAY = 2;
              const tempData: FieldData =
              {
                date: data.date + '-6:00',
                value: data.minTemp,
                season: 0
              }
              this.tempField.push(tempData);
              const tempData2: FieldData =
              {
                date: data.date + '-18:00',
                value: data.maxTemp,
                season: 0
              }
              this.tempField.push(tempData2);
              // Count missing
              if (isNaN(data.minTemp))
              {
                this.missing[period]++; 
              }
              if (isNaN(data.maxTemp))
              {
                this.missing[period]++; 
              }
            }
            else
            {
              MSMTS_PER_DAY = 1;
              const tempData: FieldData =
              {
                date: data.date + '-12:00',
                value: (data.minTemp + data.maxTemp) / 2,
                season: 0
              }
              this.tempField.push(tempData);
              // Count missing
              if (isNaN((data.maxTemp + data.minTemp)))
              {
                this.missing[period]++;
              }
            }
          }
        });
        console.log(`Weather Data Loaded. ${this.rawCsvData.length} days loaded.`);
        let sum: number = 0
        let str: string = ''
        for (let i: number = 0; i < 10; i++)
        {
          // Supposidly more efficient using backticks and ${variable} than using the + concatenation method
          const periodMsg = `Number of missing days for the period ${this.PERIODS[i]}: ${this.missing[i]}`;
          console.log(periodMsg);
          str += periodMsg + '\n';
          sum += this.missing[i];
        }
        const totalMsg = `Total amount of missing days: ${sum} out of ${this.rawCsvData.length}`;
        console.log(totalMsg);
        Swal.fire({
          title: "Station integrity record",
          html: (str + totalMsg).replace(/\n/g, '<br>'),
          icon: 'info'
        });
      }
  
      reader.onerror = (error) => 
      {
        console.error('Error reading file:', error);
      };
    } 
    catch (error) 
    {
      console.error('Error loading CSV file:', error);
    }
  }

  private parseWeatherValue(value: string | undefined): number
  {
    if (value === undefined || value.includes('-9999') || value.includes('M')) return NaN;
    if (value.includes('T')) return 0;
    return Number(value);
  }

  private readFileAsText(file: File): Promise<string> 
  {
    return new Promise((resolve, reject) => 
    {
      const reader = new FileReader();
  
      reader.onload = (event: ProgressEvent<FileReader>) => 
      {
        const result = event.target?.result as string;
        if (result) 
        {
          resolve(result); // Resolve with file content
        } 
        else 
        {
          reject(new Error('Failed to read file.'));
        }
      };
  
      reader.onerror = (error) => 
      {
        reject(error); // Reject on error
      };
  
      reader.readAsText(file);
    });
  }

  exportToJson(dataArray: any, fileName: string) 
  {
    const jsonString = JSON.stringify(dataArray, null, 2); // Prettify JSON
    const blob = new Blob([jsonString], { type: 'application/json' });
    saveAs(blob, fileName + '.json');
    console.log("File " + fileName + '.json saved.');
  }
    
  //======================================== END OF READING RAW DATA

  //============ Best fit quadratic equation to time series data
  //============ Best fit quadratic equation to time series data
  fitQuadratic(timeSeries: Point[]): QuadraticCoefficients 
  {
    const n: number = timeSeries.length;

    let sumT = 0;
    let sumT2 = 0;
    let sumT3 = 0;
    let sumT4 = 0;
    let sumY = 0;
    let sumTY = 0;
    let sumT2Y = 0;

    for (const point of timeSeries) 
    {
      const t = point.x;
      const y = point.y;
      sumT += t;
      sumT2 += t * t;
      sumT3 += t * t * t;
      sumT4 += t * t * t * t;
      sumY += y;
      sumTY += t * y;
      sumT2Y += t * t * y;
    }

    const A: number[][] = [
      [n, sumT, sumT2],
      [sumT, sumT2, sumT3],
      [sumT2, sumT3, sumT4]
    ];

    const Bc: number[][] = [
      [sumY, sumT, sumT2],
      [sumTY, sumT2, sumT3],
      [sumT2Y, sumT3, sumT4]
    ];

    const Bb: number[][] = [
      [n, sumY, sumT2],
      [sumT, sumTY, sumT3],
      [sumT2, sumT2Y, sumT4]
    ];

    const Ba: number[][] = [
      [n, sumT, sumY],
      [sumT, sumT2, sumTY],
      [sumT2, sumT3, sumT2Y]
    ];

    const detA: number = this.determinant3x3(A);
    const detC: number = this.determinant3x3(Bc);
    const detB: number = this.determinant3x3(Bb);
    const detA2: number = this.determinant3x3(Ba);

    return {
      a: detA2 / detA,
      b: detB / detA,
      c: detC / detA
    };
  }

  determinant3x3(m: number[][]): number 
  {
    return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
        - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
        + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  }

  //============ Best fit cubic equation to time series data
  fitCubicLeastSquares(points: Point[]): CubicCoefficients 
  {
    const validPoints = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));

    if (validPoints.length < 5) {
      throw new Error("At least 5 valid points are required for a quartic fit.");
    }

    const X: number[][] = [];
    const Y: number[][] = [];

    for (const p of validPoints) {
      const x2 = p.x * p.x;
      X.push([x2 * x2, x2 * p.x, x2, p.x, 1]);
      Y.push([p.y]);
    }

    const XT: number[][] = this.transpose(X);
    const XT_X: number[][] = this.multiplyMatrix(XT, X);
    const XT_Y: number[][] = this.multiplyMatrix(XT, Y);
    const XT_X_inv: number[][] = this.invertMatrix(XT_X);
    const coeffsMatrix: number[][] = this.multiplyMatrix(XT_X_inv, XT_Y);

    return {
      a: coeffsMatrix[0][0],
      b: coeffsMatrix[1][0],
      c: coeffsMatrix[2][0],
      d: coeffsMatrix[3][0]
    };
  }

  fitCubicLeastSquaresOld(points: Point[]): CubicCoefficients 
  {
    const X: number[][] = [];
    const Y: number[][] = [];

    for (let i: number = 0; i < points.length; i++) 
    {
      const x: number = points[i].x;
      let y: number = points[i].y;
      if (isNaN(y))
      {
        console.log("Point.x,y at i = " + i + ": " + y + " is NaN");
        if (i > 0)
        {
          y = points[i - 1].y
        }
        else
        {
          y = points[i + 1].y
        }
      }
      console.log("Point.x,y at i = " + i + ": " + points[i].x + ", " + y)
      X.push([x * x * x, x * x, x, 1]);
      Y.push([y]);
    }

    const XT: number[][] = this.transpose(X);
    const XT_X: number[][] = this.multiplyMatrix(XT, X);
    const XT_Y: number[][] = this.multiplyMatrix(XT, Y);
    const XT_X_inv: number[][] = this.invertMatrix(XT_X);
    const coeffsMatrix: number[][] = this.multiplyMatrix(XT_X_inv, XT_Y);

    return {
      a: coeffsMatrix[0][0],
      b: coeffsMatrix[1][0],
      c: coeffsMatrix[2][0],
      d: coeffsMatrix[3][0]
    };
  }

// ============ Best fit quartic equation to time series data
  fitQuarticLeastSquares(points: Point[]): QuarticCoefficients
  {
    const validPoints = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));

    if (validPoints.length < 5) {
      throw new Error("At least 5 valid points are required for a quartic fit.");
    }

    const X: number[][] = [];
    const Y: number[][] = [];

    for (const p of validPoints) {
      const x2 = p.x * p.x;
      X.push([x2 * x2, x2 * p.x, x2, p.x, 1]);
      Y.push([p.y]);
    }

    const XT = this.transpose(X);
    const XT_X = this.multiplyMatrix(XT, X);
    const XT_Y = this.multiplyMatrix(XT, Y);
    const XT_X_inv = this.invertMatrix(XT_X);
    const coeffs = this.multiplyMatrix(XT_X_inv, XT_Y);

    return {
      a: coeffs[0][0],
      b: coeffs[1][0],
      c: coeffs[2][0],
      d: coeffs[3][0],
      e: coeffs[4][0]
    };
  }



  fitQuarticLeastSquaresOld(points: Point[]): QuarticCoefficients {
    if (points.length < 5) 
    {
      throw new Error("At least 5 points are required for a quartic fit.");
    }

    const X: number[][] = [];
    const Y: number[][] = [];

    for (let i: number = 0; i < points.length; i++) 
    {
      const x: number = points[i].x;
      let y: number = points[i].y;
      if (isNaN(y))
      {
        if (i > 0)
        {
          y = points[i - 1].y
        }
        else
        {
          y = points[i + 1].y
        }
      }
      // Construct the design matrix with x^4, x^3, x^2, x, 1
      X.push([x * x * x * x, x * x * x, x * x, x, 1]);
      Y.push([y]);
    }

    const XT: number[][] = this.transpose(X);
    const XT_X: number[][] = this.multiplyMatrix(XT, X);
    const XT_Y: number[][] = this.multiplyMatrix(XT, Y);
    
    const XT_X_inv: number[][] = this.invertMatrix(XT_X);
    
    const coeffsMatrix: number[][] = this.multiplyMatrix(XT_X_inv, XT_Y);

    return {
      a: coeffsMatrix[0][0],
      b: coeffsMatrix[1][0],
      c: coeffsMatrix[2][0],
      d: coeffsMatrix[3][0],
      e: coeffsMatrix[4][0]
    };
  }

  transpose(matrix: number[][]): number[][] 
  {
    const rows: number = matrix.length;
    const cols: number = matrix[0].length;
    const result: number[][] = [];

    for (let j: number = 0; j < cols; j++) 
    {
      const row: number[] = [];
      for (let i: number = 0; i < rows; i++) 
      {
        row.push(matrix[i][j]);
      }
      result.push(row);
    }

    return result;
  }

  multiplyMatrix(A: number[][], B: number[][]): number[][]
  {
    const rowsA: number = A.length;
    const colsA: number = A[0].length;
    const colsB: number = B[0].length;
    const result: number[][] = [];

    for (let i: number = 0; i < rowsA; i++) 
    {
      const row: number[] = [];
      for (let j: number = 0; j < colsB; j++) 
      {
        let sum: number = 0;
        for (let k: number = 0; k < colsA; k++) 
        {
          sum += A[i][k] * B[k][j];
        }
        row.push(sum);
      }
      result.push(row);
    }

    return result;
  }

  // ============ Generalized Matrix Inversion Function
  // This function can handle an NxN matrix, allowing for easy extension to higher degrees.
  invertMatrix(m: number[][]): number[][] 
  {
    const size: number = m.length;
    const augmented: number[][] = [];

    // Create the augmented matrix [m | I]
    for (let i: number = 0; i < size; i++) 
    {
      const row: number[] = [];
      for (let j: number = 0; j < size; j++) 
      {
        row.push(m[i][j]);
      }
      for (let j: number = 0; j < size; j++) 
      {
        row.push(i === j ? 1 : 0);
      }
      augmented.push(row);
    }

    // Use Gauss-Jordan elimination to compute the inverse
    for (let i: number = 0; i < size; i++) 
    {
      let pivot = augmented[i][i];
      if (pivot === 0) throw new Error("Matrix is singular");

      for (let j = 0; j < 2 * size; j++) 
      {
        augmented[i][j] /= pivot;
      }

      for (let k: number = 0; k < size; k++) 
      {
        if (k !== i) {
          const factor = augmented[k][i];
          for (let j: number = 0; j < 2 * size; j++) {
            augmented[k][j] -= factor * augmented[i][j];
          }
        }
      }
    }

    // Extract the inverse from the augmented matrix
    const inverse: number[][] = [];
    for (let i = 0; i < size; i++)
    {
      const row: number[] = [];
      for (let j: number = size; j < 2 * size; j++)
      {
        row.push(augmented[i][j]);
      }
      inverse.push(row);
    }
    return inverse;
  }

  // These use the above methods for fitting best-fit curves to time series data
  computeBestFitCubic(averages: MonthlyAverage[], keepMean: boolean): MonthlyAverage[]
  {
    let coeffs: CubicCoefficients = this.getBestFitCoefficientsCubic(averages);
    let fitData: MonthlyAverage[] = [];
    for (let t: number = 0; t < averages.length; t++)
    {
      let tn = t / (averages.length - 1);
      let fit: MonthlyAverage = {
        aveValue: coeffs.a * tn * tn * tn + coeffs.b * tn * tn + coeffs.c * tn + (keepMean ? coeffs.d : 0), // keep d term for average
        year: averages[t].year
      };
      fitData.push(fit);
    }
    return fitData;
  }

  getBestFitCoefficientsCubic(averages: MonthlyAverage[]): CubicCoefficients
  {
    let timeSeries: Point[] = [];
    console.log("Best Fit cubic. Length of averages " + averages.length);
    for (let j: number = 0; j < averages.length; j++)
    {
      let timePoint: Point = {
        x: j / (averages.length - 1),
        y: averages[j].aveValue
      };
      timeSeries.push(timePoint);
    }
    let coeffs: CubicCoefficients = this.fitCubicLeastSquares(timeSeries);
    console.log("Length of time series: " + timeSeries.length);
    console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c);
    console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c + " d: " + coeffs.d);
    return coeffs;
  }

  computeBestFitQuartic(averages: MonthlyAverage[], keepMean: boolean): MonthlyAverage[]
  {
    let coeffs: QuarticCoefficients = this.getBestFitCoefficientsQuartic(averages);
    let fitData: MonthlyAverage[] = [];
    for (let t: number = 0; t < averages.length; t++)
    {
      let tn = t / (averages.length - 1);
      let fit: MonthlyAverage = 
      {
        aveValue: coeffs.a * tn * tn * tn * tn + coeffs.b * tn * tn * tn + coeffs.c * tn * tn + 
                          coeffs.d * tn + (keepMean ? coeffs.e : 0), // keep e term for average
        year: averages[t].year
      };
      fitData.push(fit);
    }
    return fitData;
  }

  getBestFitCoefficientsQuartic(averages: MonthlyAverage[]): QuarticCoefficients
  {
    let timeSeries: Point[] = [];
    for (let j: number = 0; j < averages.length; j++)
    {
      let timePoint: Point = {
        x: j / (averages.length - 1),
        y: averages[j].aveValue
      };
      timeSeries.push(timePoint);
    }
    let coeffs: QuarticCoefficients = this.fitQuarticLeastSquares(timeSeries);
    //console.log("Length of time series: " + timeSeries.length);
    //console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c);
    //console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c + " d: " + coeffs.d);
    console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c + " d: " + coeffs.d + " e: " + coeffs.e);
    return coeffs;
  }

  //=============================== COMPUTING DEVIATIONS, MEANS, ETC.
  /**
   * 
   * @returns nothing
   */
  compute90YearSeasonalCycle(): void
  {
    if (this.seasonalTemp90Done) return;  // Already computed!
    // There are 365 * MSMTS_PER_DAY (730) msmts in a year and 366 * MSMTS_PER_DAY (732) hrs in a leap year
    // A leap year is given by a year where mod(year, 4) = 0 (the year is evenly divisible by 4)
    if (this.tempField.length === 0) return;   // Data file has not yet been loaded

    let seriesIndex: number = 0;
    let year: number = 1935;  // First year of data
    let dayIndex: number = 0; // First day of the year

    let tempCount: number[] = new Array(365).fill(0);
  
    for ( let m: number = 0; m < 90; m++)
    {
      // Diagnostic to check that everything is still in sync  - gotta handle leap years and missing data
      //console.log("Doing year " + m + " Start date: " + this.hourlyData[seriesIndex].date);
      let isLeapYear: boolean = (year % 4) === 0 ? true : false;
      for (dayIndex = 0; dayIndex < 365; dayIndex++)
      {
        let sum_over_msmts_per_day_temp: number = 0;  // There are only two; max and min
        for ( let j: number  = 0; j < MSMTS_PER_DAY; j++)
        {
          if (!isNaN( this.tempField[seriesIndex].value)) 
          {
            sum_over_msmts_per_day_temp = sum_over_msmts_per_day_temp + this.tempField[seriesIndex].value;
            tempCount[dayIndex]++;
          }
          seriesIndex = seriesIndex + 1;
        }
        this.seasonalTemp90[dayIndex].date = String(dayIndex + 1);
        this.seasonalTemp90[dayIndex].value = this.seasonalTemp90[dayIndex].value + sum_over_msmts_per_day_temp;

        //console.log('sum_over_hrs_per_day for day ' + dayIndex + ": " + sum_over_hrs_per_day + ' ' + this.seasonalData90[dayIndex]);
      }
      if (isLeapYear) // If a leap year skip the last day of the year
      {
        seriesIndex = seriesIndex + MSMTS_PER_DAY;
      }
      year = year + 1;
    }
    // Computing the average
    let tempArray: number[] = [];
    for (dayIndex = 0; dayIndex < 365; dayIndex++)
    {
      this.seasonalTemp90[dayIndex].value = this.seasonalTemp90[dayIndex].value / tempCount[dayIndex];  // MSMTS_PER_DAY * 90 if all msmts present each day

      tempArray.push(this.seasonalTemp90[dayIndex].value);
      //console.log("Average temperature for day " + this.seasonalData90[dayIndex].date + ": " + this.seasonalData90[dayIndex].temperature);
    }
    tempArray = this.periodicRunningAverage(tempArray, 365, 20);
    for (dayIndex = 0; dayIndex < 365; dayIndex++)
    {
      this.seasonalTemp90[dayIndex].value = tempArray[dayIndex];
    }
    this.seasonalTemp90Done = true;
    console.log("Seasonal cycle computed");
  }


  compute30YearSeasonalCycles(): void
  {
    if (this.seasonalTemp30Done) return;  // Already computed!
    // There are 365 * MSMTS_PER_DAY (730) msmts in a year and 366 * MSMTS_PER_DAY (732) msmts in a leap year
    // A leap year is given by a year where mod(year, 4) = 0 (the year is evenly divisible by 4)
    if (this.tempField.length === 0) return;   // Data file has not yet been loaded

    let startYear: number[] = [1935, 1965, 1995];
    let startDate: string[] = ['1935-1-1', '1965-1-1', '1995-1-1'];

    let seriesIndex: number = 0;
    let year: number = 1935;  // First year of data
    let dayIndex: number = 0; // First day of the year
 
    for (let cycle: number = 0; cycle < 3; cycle++)
    {
      let tempCount: number[] = new Array(365).fill(0);
      seriesIndex = this.getIndexFromDate(startDate[cycle]);
      year = startYear[cycle];
      for ( let m: number = 0; m < 30; m++)
      {
        // Diagnostic to check that everything is still in sync  - gotta handle leap years and missing data
        //console.log("Doing year " + m + " Start date: " + this.hourlyData[seriesIndex].date);
        let isLeapYear: boolean = (year % 4) === 0 ? true : false;
        for (dayIndex = 0; dayIndex < 365; dayIndex++)
        {
          let sum_over_msmts_per_day_temp: number = 0;
          for ( let j: number  = 0; j < MSMTS_PER_DAY; j++)
          {
            if (!isNaN( this.tempField[seriesIndex].value)) 
            {
              sum_over_msmts_per_day_temp = sum_over_msmts_per_day_temp + this.tempField[seriesIndex].value;
              tempCount[dayIndex]++;
            }
            seriesIndex = seriesIndex + 1;
          }
          this.seasonalTemp30[cycle][dayIndex].date = String(dayIndex + 1);
          this.seasonalTemp30[cycle][dayIndex].value = this.seasonalTemp30[cycle][dayIndex].value + sum_over_msmts_per_day_temp;
        }
        if (isLeapYear) // If a leap year skip the last day of the year
        {
          seriesIndex = seriesIndex + MSMTS_PER_DAY;
        }
        year = year + 1;
      }

      // Computing the average
      let tempArray: number[] = [];
      let windArray: number[] = [];
      for (dayIndex = 0; dayIndex < 365; dayIndex++)
      {
        this.seasonalTemp30[cycle][dayIndex].value = this.seasonalTemp30[cycle][dayIndex].value / tempCount[dayIndex];  // MSMTS_PER_DAY * 30 if all hrs present each day
        tempArray.push(this.seasonalTemp30[cycle][dayIndex].value);
        //console.log("Average temperature for day " + this.seasonalData30[cycle][dayIndex].date + ": " + this.seasonalData30[cycle][dayIndex].temperature);
        
      }
      tempArray = this.periodicRunningAverage(tempArray, 365, 20);
      windArray = this.periodicRunningAverage(windArray, 365, 30);
      for (dayIndex = 0; dayIndex < 365; dayIndex++)
      {
        this.seasonalTemp30[cycle][dayIndex].value = tempArray[dayIndex];
        //console.log("Average temperature for day " + this.seasonalData30[cycle][dayIndex].date + ": " + this.seasonalData30[cycle][dayIndex].temperature);
      }
    }
    this.seasonalTemp30Done = true;
    console.log("Seasonal cycle computed");
  }

  /**
   * Method to smooth the season cycle. It uses a very simple centered running mean. The input
   * data is assummed cyclic.
   * @param data
   * @param period 
   * @param windowSize 
   * @returns 
   */
  private periodicRunningAverage(data: number[], period: number, windowSize: number): number[] 
  {
    const smoothedData: number[] = [];
    const halfWindow: number = Math.floor(windowSize / 2);
    const dataLength: number = data.length;

    for (let i = 0; i < dataLength; i++) 
    {
      let sum: number = 0;
      let count: number = 0;

      for (let offset = -halfWindow; offset <= halfWindow; offset++) 
      {
        const index: number = (i + offset + dataLength) % dataLength; // Wrap around
        sum += data[index];
        count++;
      }

      smoothedData.push(sum / count);
    }

    return smoothedData;
  }

  getDate(dayOfYear: number): string
  {
    for ( let i: number = 0; i < 11; i++)
    {
      // Makes a date with month/day
      if (dayOfYear <= daysToStartOfMonth[i + 1]) return (i + 1) + '-' + (dayOfYear -  daysToStartOfMonth[i]);
    }
    // Do December
    return '12-' +  (dayOfYear -  daysToStartOfMonth[11]) ;
  }

  getIndexFromDate(date: string): number
  {
    const dateStrs: string[] = date.split('-');
    const day: number = Number(dateStrs[2]) - 1;
    const month: number = Number(dateStrs[1]) - 1;
    const year: number = Number(dateStrs[0].substring(0, 4));
    const numberOfLeapYears: number = (year - 1933) >> 2;
    let index: number = ((year - 1935) * 365 + daysToStartOfMonth[month] + day + numberOfLeapYears) * MSMTS_PER_DAY;
    //console.log(index);
    while(true)
    {
      if (this.tempField[index] === undefined) console.log("index: " + index + " Length: " + this.tempField.length + " Date: " + date);
      let date2: string = this.tempField[index].date;
      //console.log(date2);
      const dateStrs2: string[] = date2.split('-');
      const day2: number = Number(dateStrs2[2]) - 1;
      const month2: number = Number(dateStrs2[1]) - 1;
      const year2: number = Number(dateStrs2[0].substring(0, 4));
      if (day2 === day && month2 === month && year2 === year)
      {
        return index;
      }
      index = index + MSMTS_PER_DAY;
    }
  }

  //==================================== AVERAGES
  computeMonthlyAverages(): void
  {
    if (this.monthlySeries.length > 0) return;  // Already done

    for (let month: number = 0; month <= this.DEC; month++)
    {
      //For each year
      let monthlyAverages: MonthlyAverage[] = [];
      for (let year = 1935; year < 2025; year++)
      {
        let temperatureSum: number = 0;
        let windSpeedSum: number = 0;
        let date: string = year.toString() + '-' + (month + 1).toString() + '-1'; // Start at first of month
        let index = this.getIndexFromDate(date);
        // For each day in month
        let tempCount: number = 0;
        let windCount: number = 0;
        for (let day: number = 0; day < daysPerMonth[month]; day++)
        {
          // For each hour in day
          for ( let msmt: number = 0; msmt < MSMTS_PER_DAY; msmt++)
          {
            if (!isNaN(this.tempField[index].value))
            {
              temperatureSum = temperatureSum + this.tempField[index].value;
            }
            else
            {
              let dayOfYear: number = daysToStartOfMonth[month] + day;
              temperatureSum = temperatureSum + this.seasonalTemp90[dayOfYear].value;  // Put in climatology
            }
            tempCount++;
            index++;
          }
        }

        let monthlyAverage: MonthlyAverage = {
          aveValue: temperatureSum / tempCount,
          year: year.toString()
        }
        //console.log("Average for " + (month + 1) + "/" + year + " is " + monthlyAverage.aveValue + " using " + tempCount + " samples");
        monthlyAverages.push(monthlyAverage);        
      }
      let series: MonthlySeries = {
        averages: monthlyAverages,
        month: month
      }
      this.monthlySeries.push(series);
      //console.log(this.monthlySeries[month]);
    }
    this.computeSeasonalAverages();
    this.computeAnnualAverage();
  }

// Winter: Dec 20 - Mar 22  92
// Spring: Mar 23 - Jun 6   
// Summer: Jun 7 - Sept 7   92
// Fall: Sept 8 - Dec 19
  computeSeasonalAverages(): void
  {
    let seasonalAverages: MonthlyAverage[][] = [[], [], [], []];
    let season: number = this.tempField[0].season;
    let temperatureSum: number[] = [0, 0, 0, 0];
    let windSpeedSum: number[] = [0, 0, 0, 0];
    let missing: number[] = [0, 0, 0, 0];
    let missingWind: number[] = [0, 0, 0, 0];
    let count: number[] = [0, 0, 0, 0];
    let year: number = 1935;
    let endIndex = this.getIndexFromDate('2025-01-01')
    for (let index = 0; index <= endIndex; index++)
    {
      season = this.tempField[index].season;

      let dates: string[] = this.tempField[index].date.split('-');
      let nextYear: number = parseInt(dates[0].substring(0, 4));
      if (nextYear !== year)
      {
        for (let i: number = this.WINTER; i <= this.FALL; i++)
        {
          let monthlyAverage: MonthlyAverage = {
            aveValue: temperatureSum[i] / (count[i]),
            year: year.toString()
          }
          //console.log("Season: " + i + " Count: " + count[i] + " temperature: " + monthlyAverage.temperature);
          seasonalAverages[i].push(monthlyAverage);
        }
        temperatureSum = [0, 0, 0, 0];
        windSpeedSum = [0, 0, 0, 0];
        missing = [0, 0, 0, 0];
        missingWind = [0, 0, 0, 0];
        count = [0, 0, 0, 0];
        year++;        
      }
      if (!isNaN(this.tempField[index].value))
      {
        count[season]++;
        temperatureSum[season] = temperatureSum[season] + this.tempField[index].value;
      }
    }
    for (let i = this.WINTER; i <= this.FALL; i++)
    {
      let seasonalSeries: MonthlySeries = {
        averages: seasonalAverages[i],
        month: i + this.WIN   // Just an index. It is months for values 0 - 11, 12, 13, 14, 15 are seasons and 16 is annual
      }
      this.monthlySeries.push(seasonalSeries);
    }
  }
  
  computeAnnualAverage(): void
  {
    let monthlyAverages: MonthlyAverage[] = [];
    console.log("Computing the Annual average");
    for (let year = 1935; year < 2025; year++)
    {
      let temperatureSum: number = 0;
      let windSpeedSum: number = 0;
      for (let month: number = this.JAN; month <= this.DEC; month++)
      {
        temperatureSum = temperatureSum + this.monthlySeries[month].averages[year - 1935].aveValue;
      }
      let monthlyAverage: MonthlyAverage = {
        aveValue: temperatureSum / 12,
        year: year.toString()
      }
      monthlyAverages.push(monthlyAverage);
    }
    let monthlySeries: MonthlySeries = {
      averages: monthlyAverages,
      month: this.ANN
    }
    this.monthlySeries.push(monthlySeries);
  }

  computeNYearRunningMeans(noOfYears: number): void
  {
    console.log("Computing the N year running means for " + noOfYears + " years");
    this.monthlyRunningMeanSeries = [];
    for (let month: number = this.JAN; month <= this.AUT; month++)
    {
      let monthlyAverages: MonthlyAverage[] = [];
      for (let year: number = 1935; year < (2026 - noOfYears); year++)
      {
        let temperatureSum: number = 0;
        for (let i: number = 0; i < noOfYears; i++)
        {
          //console.log("Month: " + month + " year: " + (year + i))
          temperatureSum = temperatureSum + this.monthlySeries[month].averages[year + i - 1935].aveValue;
        }
        let average: MonthlyAverage = {
          aveValue: temperatureSum / noOfYears,
          year: year.toString() + '-' + (year + noOfYears).toString()
        }
        monthlyAverages.push(average);
      }
      let series: MonthlySeries = {
        averages: monthlyAverages,
        month: month
      }
      this.monthlyRunningMeanSeries.push(series);
    }
    this.computeAnnualRunningMean(noOfYears);
  }

  computeAnnualRunningMean(noOfYears: number): void
  {
    console.log("Computing the Annual running means for " + noOfYears + " years");
    let monthlyAverages: MonthlyAverage[] = [];
    for (let year = 1935; year < (2026 - noOfYears); year++)
    {
      let temperatureSum: number = 0;
      for (let month: number = this.JAN; month <= this.DEC; month++)
      {
        for (let i: number = 0; i < noOfYears; i++)
        {
          temperatureSum = temperatureSum + this.monthlySeries[month].averages[year + i - 1935].aveValue;
        }
      }
      let monthlyAverage: MonthlyAverage = {
        aveValue: temperatureSum / (12 * noOfYears),
        year: year.toString() + '-' + (year + noOfYears).toString()
      }
      monthlyAverages.push(monthlyAverage);
    }
    let monthlySeries: MonthlySeries = {
      averages: monthlyAverages,
      month: this.ANN
    }
    this.monthlyRunningMeanSeries.push(monthlySeries);
  }

  computeSeasonalRunningMeanVariances(noOfYears: number): void
  {
    this.seasonalRunningMeanVariances = [{averages: [], month: this.WINTER}, {averages: [], month: this.SPRING},
                                         {averages: [], month: this.SUMMER}, {averages: [], month: this.FALL},
                                         {averages: [], month: this.ANNUAL}];
    let variances: MonthlyAverage[][] = [[], [], [], [], []];
    for (let year = 1935; year < (2026 - noOfYears); year++)
    {
      let startDate: string = year.toString() + '-01-01';
      let startIndex: number = this.getIndexFromDate(startDate);
      let endDate: string = (year + noOfYears).toString() + '-01-01';
      let endIndex: number = this.getIndexFromDate(endDate);
      this.computeVariances(startIndex, endIndex);
      for (let i: number = 0; i < 5; i++)
      {
        let variance: MonthlyAverage = {
          aveValue: this.tempVariance[i],
          year: year.toString() + '-' + (year + noOfYears).toString()
        };
        variances[i].push(variance)
      }
    }
    for (let i: number = 0; i < 5; i++)
    {
      this.seasonalRunningMeanVariances[i].averages = variances[i];
    }
  }

  //==================================== ANOMALY AMPLITUDES
  getDeviations(startIndex: number, numberOfMsmts: number, arrayIndex: number): number
  {
    if (!this.seasonalTemp90Done) return 0;
    if (this.deviations[arrayIndex].length > 0) return 0; // Already done
    if (startIndex >= this.tempField.length) return 0;
    if (startIndex + numberOfMsmts >= this.tempField.length)
    {
      numberOfMsmts = this.tempField.length - startIndex;
    }
    // Compute average
    let average: number = 0
    let nans: number = 0
    for (let i = startIndex; i < startIndex + numberOfMsmts; i++)
    {
      if (isNaN(this.tempField[i].value))
      {
        nans = nans + 1;
        continue;
      }
      const dateStrs: string[] = this.tempField[i].date.split('-');
      //console.log("Date strings: " + dateStrs);
      const day: number = Number(dateStrs[2]) - 1;
      const month: number = Number(dateStrs[1]) - 1;
      const dayOfYear: number = day + daysToStartOfMonth[month];
      average = average + (this.tempField[i].value - this.seasonalTemp90[dayOfYear].value);
    }
    average = average /(numberOfMsmts - nans)
    console.log("Average value: " + average)

    // Clear deviations array
    this.deviations[arrayIndex] = [];
    const numberOfPoints = this.deviationRange + this.deviationRange + 1; // Desired number of DataPoint objects
    const minValue = -this.deviationRange; // Starting value for the x-axis
    
    // Create and initialize the array
    // this.deviations = Array(numberOfPoints).fill(null).map((_, x) => ({
    //   x: minValue + x, // x-axis value (starts at minValue and increments by 1)
    //   y: 0, 
    // }));

    this.deviations[arrayIndex] = Array(numberOfPoints).fill(null);
    // This initialization approach is much easier to understand than the map above!
    // Initializes the y-value (the count) to 0 for all values to be plotted along the y-axis. Recall
    // the x-axis is the amplitude of the anomaly starting at the lowest (most negative) value.
    for (let x = 0; x < numberOfPoints; x++)
    {
      this.deviations[arrayIndex][x] = { x: minValue + x, y: 0 }
    }
    let missing: number = 0;
    // compute anomaly
    for (let i = 0; i < numberOfMsmts; i++)
    {
      let index: number = i + startIndex;
      const dateStrs: string[] = this.tempField[index].date.split('-');
      //console.log("Date strings: " + dateStrs);
      const day: number = Number(dateStrs[2]) - 1;
      const month: number = Number(dateStrs[1]) - 1;
      const dayOfYear: number = day + daysToStartOfMonth[month];
      let anomaly: number = this.tempField[index].value - this.seasonalTemp90[dayOfYear].value - average;
      if (isNaN(anomaly))
      {
        //console.log("Anomaly is NaN at index: " + index + " Likey missing data");
        missing = missing + 1;
        continue;
      }
      anomaly = Math.floor(anomaly) + this.deviationRange;
      if (anomaly > (this.deviationRange + this.deviationRange) || anomaly < 0)
      {
        console.log("Out of bounds. Anomaly has value: " + anomaly);
        continue;
      }
      this.deviations[arrayIndex][anomaly].y = this.deviations[arrayIndex][anomaly].y + 1;
    }
    //console.log("There were " + missing + " missing observations in the sample beginning at " + startIndex + " ending at: " + (startIndex + numberOfHours));
    for (let x = 0; x < this.deviations[arrayIndex].length; x++)
    {
      if (this.deviations[arrayIndex][x].y === 0) this.deviations[arrayIndex][x].y = 0.8; // So I can use log
    }
    //console.log('Deviation distribution for 10 year periods computed');
    return numberOfMsmts;
  }

    //==================================== ANOMALY AMPLITUDES BY SEASON
  getSeasonal30YrDeviations(): void
  {
    let startIndex: number = 0
    let endIndex: number = 0
    if (!this.seasonalTemp90Done) return; // the season cycle has been computed
    if (this.seasonalDevs[0].length > 0) return; // Already done
    // Array has 3 30 year periods for each season
    // Loop over seasons
    let arrayIndex: number = 0
    for (let k: number = 0; k < 4;  k++)
    {
      // Loop over periods
      for (let m: number = 0; m < 3; m++)
      {
        // Do for three 30 year periods
        // 1935-1-1 to 1965-1-1
        // 1965-1-1 to 1995-1-1
        // 1995-1-1 to 2025-1-1
        if (m === 0) // Period  to 1965-1-1
        {
          startIndex = this.getIndexFromDate('1935-1-1');
          endIndex = this.getIndexFromDate('1964-12-31');
        }
        else if (m === 1)  // Period 1965-1-1 to 1995-1-1
        {
          startIndex = this.getIndexFromDate('1965-1-1');
          endIndex = this.getIndexFromDate('1994-12-31');
        }
        else if (m === 2) // Period 1995-1-1 to 2025-1-1
        {
          startIndex = this.getIndexFromDate('1995-1-1');
          endIndex = this.getIndexFromDate('2024-12-31');
        }
        let average: number = 0;
        let nonNans: number = 0;
        for (let i = startIndex; i <= endIndex; i++)
        {
          if (k === 0 && this.tempField[i].season !== this.WINTER ||
              k === 1 && this.tempField[i].season !== this.SPRING ||
              k === 2 && this.tempField[i].season !== this.SUMMER ||
              k === 3 && this.tempField[i].season !== this.FALL)
          {
            continue;
          }
          if (!isNaN(this.tempField[i].value))
          {
            nonNans = nonNans + 1;
            const dateStrs: string[] = this.tempField[i].date.split('-');
            //console.log("Date strings: " + dateStrs);
            const day: number = Number(dateStrs[2]) - 1;
            const month: number = Number(dateStrs[1]) - 1;
            const dayOfYear: number = day + daysToStartOfMonth[month];
            average = average + this.tempField[i].value - this.seasonalTemp90[dayOfYear].value;
          }
        }
        // Average value for the season associated with k for 30-year period m 
        average = average / nonNans;
        console.log("Average value for season " + k + ": " + average);

        // Now for the raw anomaly data
        // Clear array
        this.seasonalDevs[arrayIndex] = [];
        const numberOfPoints = this.deviationRange + this.deviationRange + 1; // Desired number of DataPoint objects (set to 70, range -70 to 70)
        const minValue = -this.deviationRange; // Starting value for the x-axis
        this.seasonalDevs[arrayIndex] = Array(numberOfPoints).fill(null);

        // Initializes the y-value (the count) to 0 for all values to be plotted along the y-axis. Recall
        // the x-axis is the amplitude of the anomaly starting at the lowest (most negative) value.
        for (let x = 0; x < numberOfPoints; x++)
        {
          this.seasonalDevs[arrayIndex][x] = { x: minValue + x, y: 0 }
        }
        for (let i = startIndex; i < endIndex; i++)
        {
          if (k === 0 && this.tempField[i].season !== this.WINTER ||
              k === 1 && this.tempField[i].season !== this.SPRING ||
              k === 2 && this.tempField[i].season !== this.SUMMER ||
              k === 3 && this.tempField[i].season !== this.FALL)
          {
            continue;
          }
          if (!isNaN(this.tempField[i].value))
          {
            // We need to find the correct seasonal mean to subtract
            const dateStrs: string[] = this.tempField[i].date.split('-');
            //console.log("Date strings: " + dateStrs);
            const day: number = Number(dateStrs[2]) - 1;
            const month: number = Number(dateStrs[1]) - 1;
            const dayOfYear: number = day + daysToStartOfMonth[month];
            let anomaly: number = this.tempField[i].value - this.seasonalTemp90[dayOfYear].value - average;

            anomaly = Math.floor(anomaly) + this.deviationRange;
            if (anomaly > (this.deviationRange + this.deviationRange) || anomaly < 0)
            {
              console.log("Out of bounds. Anomaly has value: " + anomaly);
              continue;
            }
            this.seasonalDevs[arrayIndex][anomaly].y = this.seasonalDevs[arrayIndex][anomaly].y + 1;
          }
        }
        console.log("Season " + k + " 30-yr period " + m + " array index: " + arrayIndex + " Number of entries " + this.seasonalDevs[arrayIndex].length);
        for (let x = 0; x < this.seasonalDevs[arrayIndex].length; x++)
        {
          if (this.seasonalDevs[arrayIndex][x].y === 0) this.seasonalDevs[arrayIndex][x].y = 0.8; // So I can use log
        }
        arrayIndex = arrayIndex + 1
      }
    }
  }

  //==================================== Compute the anomaly series
  computeHourlyDataSeasonalMeanRemoved(): void
  {
    if (this.tempAnomalies.length === 0)
    {
      console.log("Calling computeHourlyDataSeasonalMeanRemoved");
      this.tempAnomalies = new Array(this.tempField.length); // Create the new array of objects
      for (let index: number = 0; index < this.tempField.length; index++)
      {
        const dateStrs: string[] = this.tempField[index].date.split('-');
        //console.log("Date strings: " + dateStrs);
        const day: number = Number(dateStrs[2]);
        const month: number = Number(dateStrs[1]);
        const dayOfYear: number = day + daysToStartOfMonth[month - 1] - 1;
        //console.log("Day of year: " + (dayOfYear + 1));
        // Initialize each element of the array as an object
        this.tempAnomalies[index] = {} as FieldData;
        this.tempAnomalies[index].date = this.tempField[index].date;
        if (!isNaN(this.tempField[index].value))
        {
          this.tempAnomalies[index].value = this.tempField[index].value - this.seasonalTemp90[dayOfYear].value;
        }
        else
        {
          this.tempAnomalies[index].value = NaN;
        }
        this.tempAnomalies[index].season = this.tempField[index].season;
      }
      console.log('Deviations from 90-year seasonal mean computed');
    }
  }

  /**
   * Computes the seasonal and annual variances during the specified period. It is assumed that the
   * hourlyAnomalies are computed.
   * @param startIndex 
   * @param endIndex 
   */
  computeVariances(startIndex: number, endIndex: number): void
  {
    this.computeHourlyDataSeasonalMeanRemoved();

    let average: number[] = [0, 0, 0, 0, 0];
    this.tempVariance = [0, 0, 0, 0, 0];
    let sampleCount: number[] = [0, 0, 0, 0, 0];
    let sampleCountWind: number[] = [0, 0, 0, 0, 0];
    const startDate: string = this.tempAnomalies[startIndex].date;
    const endDate: string = this.tempAnomalies[endIndex].date;

    for (let i: number = startIndex; i < endIndex; i++)
    {
      let season: number = this.tempAnomalies[i].season;
      if (!isNaN(this.tempAnomalies[i].value))
      {
        let temperature: number = this.tempAnomalies[i].value;
        this.tempVariance[season] = this.tempVariance[season] + temperature * temperature;
        average[season] = average[season] + temperature;
        this.tempVariance[this.ANNUAL] = this.tempVariance[this.ANNUAL] + temperature * temperature;
        average[this.ANNUAL] = average[this.ANNUAL] + temperature;
        sampleCount[season]++;
        sampleCount[this.ANNUAL]++;
      }
    }
    for (let i: number = 0; i < 5; i++)
    {
      //average[i] = 0.;  Keep average for non-90 year periods.
      this.tempVariance[i] = Math.sqrt((this.tempVariance[i] - this.tempAverage[i] * this.tempAverage[i]) / sampleCount[i]);
      //console.log("Variance for period: " + startDate + " to " + endDate + " and season " + this.LABELS[this.WIN + i] + ": " + this.variance[i]);
    }
  }

  //==================================== ANOMALY DURATIONS
  /**
   * Create an array of PersistentAnomaly structs. Each struct contains the duration of the anomaly,
   * the sign (positive or negative, the index in the deviations series and date of the start, and the
   * season.  The The final array is placed in a PersistentAnomalies struct that contains the array of
   * PersistentAnomaly structs and the threshold. The results are placed in the PersistentAnomalies 
   * struct 'anomalyLen90'.
   * 
   * If the anomalyLen90.anomalies array has already ben populated, this method returns doing nothing.
   * 
   * @param threshold: value above (or below) which an anomaly event is started
   * @param startDate: The start date in the devication series where we are going to tally anomalies
   * @param endDate: The end date in the deviation series where we are stopping the anomaly tallying.
   *                 The entire 90 years is examined if the startDate is 1/1/1935 and the endDate is 3/18/2025
   * @returns void. But the anomalyLen90 struct is populated with the above results.
   */
  computeAnomalyDurations(threshold: number, startDate: string, endDate: string): void
  {
    //if (this.anomalyLen90.anomalies.length > 0) return;  // Already computed.
    console.log("Calling computeAnomalyDurations");
    this.computeHourlyDataSeasonalMeanRemoved();
    let anomalies: PersistentAnomaly[] = [];
    let positiveCount: number = 0;
    let negativeCount: number = 0;

    let countingPositive: boolean = false;
    let countingNegative: boolean = false;
    let startIndex: number = this.getIndexFromDate(startDate);
    let endIndex: number = this.getIndexFromDate(endDate);
    let eventDate: string = '';
    let eventIndex: number = startIndex;

    //this.computeVariance(startIndex, endIndex);

    let negThreshold: number = threshold !== 0 ? -threshold : -1;

    for (let index: number = startIndex; index < endIndex; index++)
    {
      if (isNaN(this.tempAnomalies[index].value))
      {
        if (countingNegative)
        {
          anomalies.push(this.tallyPersistentAnomaly(negativeCount, false, eventIndex, eventDate));
          countingNegative = false;
          negativeCount = 0;
        }
        else if (countingPositive)
        {
          anomalies.push(this.tallyPersistentAnomaly(positiveCount, true, eventIndex, eventDate));
          countingPositive = false;
          positiveCount = 0;
        }
        continue;
      }
      // Value is greater than the threshold:
      if (this.tempAnomalies[index].value >= threshold)
      {
        if (countingNegative)
        {
          anomalies.push(this.tallyPersistentAnomaly(negativeCount, false, eventIndex, eventDate));
          countingNegative = false;
          negativeCount = 0;
        }
        countingPositive = true;
        eventDate = this.tempAnomalies[index].date;
        eventIndex = index;
        positiveCount++;
      }
      else if (this.tempAnomalies[index].value <= negThreshold)
      {
        if (countingPositive)
        {
          anomalies.push(this.tallyPersistentAnomaly(positiveCount, true, eventIndex, eventDate));
          countingPositive = false;
          positiveCount = 0;
        }
        countingNegative = true;
        eventDate = this.tempAnomalies[index].date;
        eventIndex = index;
        negativeCount++;
      }
      else
      {
        if (countingPositive)
        {
          anomalies.push(this.tallyPersistentAnomaly(positiveCount, true, eventIndex, eventDate));
          countingPositive = false;
          positiveCount = 0;
        }
        else if (countingNegative)
        {
          anomalies.push(this.tallyPersistentAnomaly(negativeCount, false, eventIndex, eventDate));
          countingNegative = false;
          negativeCount = 0;
        }
      }
    }
    this.anomalyLen90.anomalies = anomalies;
    this.anomalyLen90.threshold = threshold;
    console.log('Persistent Anomalies computed for threshold: ' + threshold);
  }

  tallyPersistentAnomaly(count: number, sign: boolean, startIndex: number, startDate: string): PersistentAnomaly
  {
    //if (count < 2) console.log("Duration: " + count + " Date: " + startDate);
    let persistentAnomaly: PersistentAnomaly = 
    {
      duration: count,
      sign: sign,
      startIndex: startIndex,
      startDate: startDate,
      season: this.tempAnomalies[startIndex].season
    }
    return persistentAnomaly;
  }

  // Used to add the season to the data structure when reading the raw data from a file
  // Used to add the season to the data structure when reading the raw data from a file
  addSeasons()
  {
    let season: number = this.WINTER;
    for (let index = 0; index < this.tempField.length; index++)
    {
      let dateStrs: string[] = this.tempField[index].date.split('-');
      let month: number = parseInt(dateStrs[1]);
      let day: number = parseInt(dateStrs[2]);

      season = this.getSeasonForDayOfYear(daysToStartOfMonth[month - 1] + day);
      this.tempField[index].season = season;
    }
  }

  computeAnomalyDurationDistribution(anomalies: PersistentAnomaly[]): void
  {
    console.log("Calling computeAnomalyDurationDistribution");

    // Find the longest duration:
    let longest: number = 0;
    for (let i: number = 0; i < anomalies.length; i++)
    {
      if (anomalies[i].duration > longest) longest = anomalies[i].duration;
    }
    longest++;
    console.log('THe longest duration is: ' + longest);
    // Initialize the arrays of Point structs so all 'longest' Point objects have a value
    this.positiveAnomalyDistribution = Array.from({ length: longest }, () => ({
      x: 0,
      y: 0
    }));
    this.negativeAnomalyDistribution = Array.from({ length: longest }, () => ({
      x: 0,
      y: 0
    }));
    // Initialize the seasonal arrays
    for (let i: number = this.WINTER; i <= this.FALL; i++)
    {
      this.positiveAnomalyDistributionSeason[i] = Array.from({ length: longest }, () => ({
        x: 0,
        y: 0
      }));
      this.negativeAnomalyDistributionSeason[i] = Array.from({ length: longest }, () => ({
        x: 0,
        y: 0
      }));
    }
    // Set the x-axis value to the anomaly duration
    for (let k: number = 0; k < longest; k++)
    {
      this.positiveAnomalyDistribution[k].x = k;
      this.negativeAnomalyDistribution[k].x = k;
      for (let i: number = 0; i < 4; i++)
      {
        this.positiveAnomalyDistributionSeason[i][k].x = k;
        this.negativeAnomalyDistributionSeason[i][k].x = k;
      }
    }
    // Now populate the y-axis value which is the number of anomalies that have duration x
    for (let i: number = 0; i < anomalies.length; i++)
    {
      let duration: number = anomalies[i].duration;
      if (anomalies[i].sign) 
      {
        this.positiveAnomalyDistribution[duration].y++;
        this.positiveAnomalyDistribution[duration].x = duration;
        this.positiveAnomalyDistributionSeason[anomalies[i].season][duration].y++;
        this.positiveAnomalyDistributionSeason[anomalies[i].season][duration].x = duration;
      }
      else
      {
        this.negativeAnomalyDistribution[duration].y++;
        this.negativeAnomalyDistribution[duration].x = duration;
        this.negativeAnomalyDistributionSeason[anomalies[i].season][duration].y++;
        this.negativeAnomalyDistributionSeason[anomalies[i].season][duration].x = duration;
      }
    }
    for (let x = 0; x < this.positiveAnomalyDistribution.length; x++)
    {
      if (this.positiveAnomalyDistribution[x].y === 0) this.positiveAnomalyDistribution[x].y = 0.8; // So I can use log
      for (let m: number = 0; m < 4; m++)
      {
        if (this.positiveAnomalyDistributionSeason[m][x].y === 0) this.positiveAnomalyDistributionSeason[m][x].y = 0.8;
      }
    }
    for (let x = 0; x < this.negativeAnomalyDistribution.length; x++)
    {
      if (this.negativeAnomalyDistribution[x].y === 0) this.negativeAnomalyDistribution[x].y = 0.8; // So I can use log
      for (let m: number = 0; m < 4; m++)
      {
        if (this.negativeAnomalyDistributionSeason[m][x].y === 0) this.negativeAnomalyDistributionSeason[m][x].y = 0.8;
      }
    }
    console.log('Persistent Anomaly Distribtions computed.');
    // console.log('Number of positive anomalies: ' + this.positiveAnomalyDistribution.length);
    // console.log('Number of negative anomalies: ' + this.negativeAnomalyDistribution.length);
    // console.log('Number of WINTER positive anomalies: ' + this.positiveAnomalyDistributionSeason[this.WINTER].length);
    // console.log('Number of WINTER negative anomalies: ' + this.negativeAnomalyDistributionSeason[this.WINTER].length);
    // console.log('Number of SUMMER positive anomalies: ' + this.positiveAnomalyDistributionSeason[this.SUMMER].length);
    // console.log('Number of SUMMER negative anomalies: ' + this.negativeAnomalyDistributionSeason[this.SUMMER].length);
  }

  getAnomalyDistributions(threshold: number, startDates: string[], endDates: string[])
  {
    console.log('Calling getAnomalyDistributions');
    let length: number = startDates.length;
    if (startDates.length > 3) length = 3; // I have only made 3 places
    
    for (let i: number = 0; i < length; i++)
    {
      this.computeAnomalyDurations(threshold, startDates[i], endDates[i]);
      this.computeAnomalyDurationDistribution(this.anomalyLen90.anomalies);
      this.positiveAnomalyDistributions[i] = this.positiveAnomalyDistribution.map(point => ({ ...point })); // Make a deep copy (clone)
      this.negativeAnomalyDistributions[i] = this.negativeAnomalyDistribution.map(point => ({ ...point }));
    }
  }

  getAnomalyDistributionsBySeason(threshold: number, startDates: string[], endDates: string[])
  {
    console.log('Calling getAnomalyDistributions');
    let length: number = startDates.length;
    if (startDates.length > 3) length = 3;
    for (let i: number = 0; i < length; i++)
    {
      this.computeAnomalyDurations(threshold, startDates[i], endDates[i]);
      this.computeAnomalyDurationDistribution(this.anomalyLen90.anomalies);
      for (let k: number = this.WINTER; k <= this.FALL; k++)
      {
        this.positiveAnomalyDistributionsSeason[k][i] = this.positiveAnomalyDistributionSeason[k].map(point => ({ ...point })); // Make a deep copy (clone)
        this.negativeAnomalyDistributionsSeason[k][i] = this.negativeAnomalyDistributionSeason[k].map(point => ({ ...point }));
      }
    }
  }

  removeMeanFromAMonthlyAverageSeries(series: MonthlyAverage[]): MonthlyAverage[]
  {
    let temp: number = 0;
    // Loop over each element in the time series
    let count: number = 0;
    for (let i: number = 0; i < series.length; i++)
    {
      if (!isNaN(series[i].aveValue))
      {
        temp = temp + series[i].aveValue;
        count++;
      }
    }
    // Compute the average
    temp = temp / count;

    // Once again loop through each element and subtract the average
    let devs: MonthlyAverage[] = [];
    for (let i: number = 0; i < series.length; i++)
    {
      let dev: MonthlyAverage =
      {
        aveValue: series[i].aveValue - temp,
        year: series[i].year
      }
      devs.push(dev);
    }
    return devs;
  }

  detrendRawData()
  {
    this.compute90YearSeasonalCycle();
    this.computeMonthlyAverages(); // Computes both monthly, seasonal, and annual means
    // This loads the array 'this.monthlySeries' with the sequence of 90 averages as a function
    // of month, season, and year.
    let coeffs: CubicCoefficients[] = [];
    for (let i: number = 0; i <= this.ANN; i++)
    {
      coeffs.push(this.getBestFitCoefficientsCubic(this.monthlySeries[i].averages));
    }
    let t: number = 0;
    let i: number = 0;
    let trend: number = 0;
    let season: number = -1;
    let year: number = 1936;
    while( i < this.tempField.length)  // Remove seasonal trend
    {
      if (this.tempField[i].season !== season) // Compute the trend only when we first switch seasons
      {
        season = this.tempField[i].season;
        let r: number = t / (this.monthlySeries[this.WIN + season].averages.length - 1);
        trend = coeffs[this.WIN + season].a * r * r * r + coeffs[this.WIN + season].b * r * r + coeffs[this.WIN + season].c * r; // dont use d
        if (isNaN(trend)) trend = 0 // If this is not done many calculations that rely on detrended data will not get done
                                    // If there are not too many missing measurements, this should not be a big problem.
        if (this.tempField[i].date.includes(year.toString()))
        {
          t++;
          year++;
        }
        //console.log("year: " + (year - 1) + " season: " + season + " trend: " + trend);
        //console.log("Coefficients a: " + coeffs[this.WIN + season].a + " b: " + coeffs[this.WIN + season].b + " c: " + coeffs[this.WIN + season].c + " d: " + coeffs[this.WIN + season].d);
      }
      if (i === 73)
      {
        this.tempField[i].value = this.tempField[i].value - trend;
      }
      this.tempField[i].value = this.tempField[i].value - trend;
      i++;
    }
    this.seasonalTemp90Done = false;    // Force a re-do now using detrended data
    this.monthlySeries = [];  // Force a redo now using detrended data
  }

  getSeasonalNormal(date: string): number
  {
    let dates: string[] = date.split('-');
    return this.seasonalTemp90[daysToStartOfMonth[Number(dates[1]) - 1] + Number(dates[2]) - 1].value;
  }

}



