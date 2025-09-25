import { Injectable } from '@angular/core';

export enum WindDirection
{
  West = 'W',
  WestSouthWest = 'WSW',
  SouthWest = 'SW',
  SouthSouthWest = 'SSW',
  South = 'S',
  SouthSouthEast = 'SSE',
  SouthEast = 'SE',
  EastSouthEast = 'ESE',
  East = 'E',
  EastNorthEast = 'ENE',
  NorthEast = 'NE',
  NorthNorthEast = 'NNE',
  North = 'N',
  NorthNorthWest = 'NNW',
  NorthWest = 'NW',
  WestNorthWest = 'WNW',
  Calm = 'DI',
  Unknown = 'UNK'
}

export enum WeatherType
{
  Snow = 'S',
  SnowShowers = 'SW',
  SnowPellets = 'SP',
  SnowPelletShowers = 'SPW',
  SnowGrains = 'SG',
  Fog = 'F',
  GroundFog = 'GF',
  BlowingSnow = 'BS',
  Rain = 'R',
  RainShowers = 'RW',
  FreezingRain = 'ZR',
  Thunder = 'T',
  Drizzle = 'L',
  FreezingDrizzle = 'ZL',
  IcePellets = 'IP',
  IcePelletShowers = 'IPW',
  Haze = 'H',
  Smoke = 'K',
  Nothing = 'NULL',
  Unknown = 'Unknown'
}

export interface HourlyData
{
  date: string;
  temperature: number;
  windDirection: WindDirection;
  windSpeed: number;
  weather: WeatherType[];
  season: number;
}

export interface DailyData
{
  date: string;
  maxTemp: number;
  minTemp: number;
  precip: number;
  snowfall: number;
  snowDepth: number;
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

export interface MonthlyAverage
{
  temperature: number;
  windSpeed: number;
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
export const daysToStartOfSeason: number[] = [354, 82, 158, 220];


@Injectable({
  providedIn: 'root'
})
export class WeatherDataService {

  // Seasons definitions:
  // Winter: Dec 20 - Mar 22  92
  // Spring: Mar 23 - Jun 6   
  // Summer: Jun 7 - Sept 7   92
  // Fall: Sept 8 - Dec 19
  readonly WINTER_START: string = "12/20"// "12/3" //"12/20"
  readonly SPRING_START: string = "3/23" // "3/15" //"3/23"
  readonly SUMMER_START: string = "6/7" // "6/5" //"6/7"
  readonly FALL_START: string = "9/17" // "9/17" //"9/8"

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
  readonly ANOMALY_AMPLITUDES_DIFFS_30_YRS = 'plotDevDiffs30';
  readonly PLOT_MONTHLY_MEANS: string = 'plotMonthlyMeans';
  readonly PLOT_N_YEAR_MONTHLY_MEANS: string = 'plotNyearMonthlyMeans';
  readonly PLOT_N_YEAR_MONTHLY_MEAN_DEVS: string = 'plotNyearMonthlyMeanDevs';
  readonly PLOT_N_YEAR_VARIANCES: string = 'plotNyearVar';
  readonly PLOT_MONTHLY_MEAN_WINDS: string = 'plotMonthlyMeanWinds';
  readonly PLOT_N_YEAR_MONTHLY_MEAN_WINDS: string = 'plotNyearMonthlyMeanWinds';
  readonly PLOT_N_YEAR_VARIANCES_WINDS: string = 'plotNyearVarWinds';
  readonly ANOMALY_DURATIONS_90YR: string = 'anomalyLen90';
  readonly ANOMALY_DURATIONS_30YR: string = 'anomalyLen30';
  readonly ANOMALY_DURATIONS_SEASON_90YR: string = 'anomalyLenSeason90';
  readonly ANOMALY_DURATIONS_SEASON_30YR: string = 'anomalyLenSeason30';
  readonly RAW_DATA: string = 'rawData';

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
    'rgb(0, 200, 255)',
    'rgb(0, 220, 50)',
    'rgb(255, 150, 0)',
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

  rawDailyData: DailyData[] = [];
  dailyData: DailyData[] = [];

  rawHourlyData: HourlyData[] = [];  // raw data untrended imported from the cvs file
  hourlyData: HourlyData[] = [];  // This is the raw data with a deterending option applied. There may be no deterending.
  hourlyAnomalies: HourlyData[] = []; // This is the raw data with the 90-year seasonal cycle removed

  weatherData: HourlyData[] = []; // This array is only used when generating a plot

  seasonalData90: HourlyData[] = [];  // This is the 90-year seasonal cycle
  seasonalData90Offset: HourlyData[] = [];  // This array is only used when generating a plot of the 90-year seasonal cycle
  seasonalData90Done: boolean = false; // Indicates whether the seasonal cycle has been calculated

  seasonalData30: HourlyData[][] =  Array.from({ length: 3 }, () => []);  // This is the 30-year seasonal cycles
  seasonalData30Offset: HourlyData[][] = Array.from({ length: 3 }, () => []); // This array is only used when generating a plot.
  seasonalData30Done: boolean = false; // Indicates whether the 30-year seasonal cycles have been calculated

  deviationRange: number = 70;   // This is the range of the deviations shown in the plot (range from -deviationRange to +deviationRange)
  monthlySeries: MonthlySeries[] = [];  // This is the array of values of averages by month, season, and year
  monthlyRunningMeanSeries: MonthlySeries[] = []; // This is the array of values of running mean averages by month, season, and year
                                                  // Calculation of n-year running means uses the monthlySeries array and is calculated
                                                  // on the fly when a value of N is selected.
  averageOfAverages: MonthlySeries = {
    averages: [],
    month: 0
  };
  average: number[] = [0, 0, 0, 0, 0];   // Array to store seasonal/annual variances for a given period
  variance: number[] = [0, 0, 0, 0, 0];  // Array to store the season/annual averages for a given period to compute the variance. In theory
                                      // the average should be zero since we use the hourlAnomalies array. However, that is for the
                                      // 90-year period so subsets of that array will have non-zero averages. We know that the average
                                      // temperature increases in the last years so that average over the last 30 years of the 90 year
                                      // period will be > 0. We will need to subtract these averages in order to compute a reasonable variance.
  averageWind: number[] = [0, 0, 0, 0, 0];   // Array to store seasonal/annual variances windSpeed
  varianceWind: number[] = [0, 0, 0, 0, 0];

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

  constructor() 
  {
    // Initialize the array for the season cycle. There is a value calculated for each day over the 90 years.
    // Thus for each day in the year the mean of the 24 hour values are taken for each of the 90 years.
    for (let i: number = 0; i < 365; i++)
    {
      let seasonalDataDay: HourlyData = 
      {
        date: '',
        temperature: 0,
        windDirection: WindDirection.West,
        windSpeed: 0,
        weather: [],
        season: this.getSeasonForDayOfYear(i)
      }
      this.seasonalData90.push(seasonalDataDay);  // Load 365 'empty' hourly data structures.
                                                  // To be populated with the 90 year mean for each day of the year.
    }
    for (let j: number = 0; j < 3; j++) // loop over the four seasons
    {
      for (let i: number = 0; i < 365; i++)
      {
        let seasonalDataDay: HourlyData = 
        {
          date: '',
          temperature: 0,
          windDirection: WindDirection.West,
          windSpeed: 0,
          weather: [],
          season: this.getSeasonForDayOfYear(i)
        }
        this.seasonalData30[j].push(seasonalDataDay); // Load 365 'empty' houly data structures
                                                      // to be populated with 30 year means 
      }
    }
  }

  getSeasonForDayOfYear(index: number): number
  {
    return index >= daysToStartOfSeason[this.WINTER] ? this.WINTER : 
              index >= daysToStartOfSeason[this.FALL] ? this.FALL :
                index >= daysToStartOfSeason[this.SUMMER] ? this.SUMMER :
                  index >= daysToStartOfSeason[this.SPRING] ? this.SPRING : this.WINTER;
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
    try 
    {
      const reader = new FileReader();
  
      const csvData = await this.readFileAsText(file); // Wait for the file to be read
      const rows = csvData.split('\n');

      if (file.name === 'MWOBS Hourly temp_wind_PW 1935_2025.csv')
      {        
        rows.forEach((row, index) => 
        {
          if (index > 0 && row.length > 0) 
          { // index > 0 to skip header row; row.length > 0 to ignore empty rows
            const columns: string[] = row.split(',');
            const data: HourlyData = 
            {
              date: columns[0],
              temperature: Number(columns[1]) !== undefined ? Number(columns[1]) : NaN,
              windDirection: this.getWindDirection(columns[2]),
              windSpeed: (columns[3] !== 'NULL' || columns[3] !== undefined) ? Number(columns[3]) : (columns[3] === 'NULL') ? 0 : NaN,
              weather: this.getWeatherTypes(columns[4]),
              season : 0
            };
            this.rawHourlyData.push(data);
            this.hourlyData.push(data);     // Load ahead of time if we apply no detrending
          }
        });
        console.log(`Weather Data Loaded. ${this.rawHourlyData.length} hourlies loaded.`);
        
      }
      else
      {
        rows.forEach((row, index) => 
        {
          if (index > 0 && row.length > 0) 
          { // index > 0 to skip header row; row.length > 0 to ignore empty rows
            const columns: string[] = row.split(',');
            const data: DailyData = 
            {
              date: columns[0],
              maxTemp: Number(columns[1]) !== undefined ? Number(columns[1]) : NaN,
              minTemp: Number(columns[2]) !== undefined ? Number(columns[2]) : NaN,
              precip: columns[3].includes('M') || columns[3].includes('T') ? 0 : Number(columns[3]) !== undefined ? Number(columns[3]) : NaN,
              snowfall: columns[4].includes('M') || columns[3].includes('T') ? 0 : Number(columns[4]) !== undefined ? Number(columns[4]) : NaN,
              snowDepth: columns[5].includes('M') || columns[3].includes('T') ? 0 : Number(columns[5]) !== undefined ? Number(columns[5]) : NaN,
              season: 0
            };
            this.rawDailyData.push(data);
            this.dailyData.push(data);     // Load ahead of time if we apply no detrending
          }
        });
        console.log(`Weather Data Loaded. ${this.rawDailyData.length} days loaded.`);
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
    
  getWindDirection(windDirection: string): WindDirection
  {
    const windDirectionMap: { [key: string]: WindDirection } = {
      'N': WindDirection.North,
      'S': WindDirection.South,
      'E': WindDirection.East,
      'W': WindDirection.West,
      'NE': WindDirection.NorthEast,
      'NW': WindDirection.NorthWest,
      'SE': WindDirection.SouthEast,
      'SW': WindDirection.SouthWest,
      'DI': WindDirection.Calm,
      'NNE': WindDirection.NorthNorthEast,
      'NNW': WindDirection.NorthNorthWest,
      'SSE': WindDirection.SouthSouthEast,
      'SSW': WindDirection.SouthSouthWest,
      'ENE': WindDirection.EastNorthEast,
      'WNW': WindDirection.WestNorthWest,
      'ESE': WindDirection.EastSouthEast,
      'WSW': WindDirection.WestSouthWest
    };
    return windDirectionMap[windDirection] ?? WindDirection.Unknown; // ?? nullish coalescing operator: used to return the right-hand value only if theleft-hand value is null or undefined
  }

  getWeatherTypes(weatherTypes: string | undefined): WeatherType[]
  {
    let weather: WeatherType[] = [];
    if (weatherTypes === undefined)
    {
      weather.push(WeatherType.Unknown); // This returns the length of the array so I need a separate line
      return weather;
    }
    //console.log("Weather types: " + weatherTypes);

    weatherTypes = weatherTypes.replace('\r', '');
    let types: string[] = weatherTypes.split(' ');

    for (let type of types)
    {
      const weatherTypeMap: { [key: string]: WeatherType } = {
        'BS': WeatherType.BlowingSnow,
        'S': WeatherType.Snow,
        'F': WeatherType.Fog,
        'GF': WeatherType.GroundFog,
        'L': WeatherType.Drizzle,
        'ZL': WeatherType.FreezingDrizzle,
        'ZR': WeatherType.FreezingRain,
        'H': WeatherType.Haze,
        'SW': WeatherType.SnowShowers,
        'IPW': WeatherType.IcePelletShowers,
        'IP': WeatherType.IcePellets,
        'NULL': WeatherType.Nothing,
        'R': WeatherType.Rain,
        'RW': WeatherType.RainShowers,
        'K': WeatherType.Smoke,
        'SG': WeatherType.SnowGrains,
        'SPW': WeatherType.SnowPelletShowers,
        'SP': WeatherType.SnowPellets,
        'T': WeatherType.Thunder
      };
      weather.push(weatherTypeMap[type] ?? WeatherType.Unknown)
    }
    return weather;
  }
  //======================================== END OF READING RAW DATA

  //============ CUBIC SPLINE INTERPOLATIONS for future vertical temperature profiles
  /**
   * 
   * @param points 
   * @returns 
   */
  computeSplineCoefficients(points: Point[]): SplineCoefficients 
  {
    const n: number = points.length - 1;
    const h: number[] = new Array(n);
    const alpha: number[] = new Array(n);
    const l: number[] = new Array(n + 1);
    const mu: number[] = new Array(n + 1);
    const z: number[] = new Array(n + 1);
    const a: number[] = points.map((p) => p.y);
    const b: number[] = new Array(n);
    const c: number[] = new Array(n + 1).fill(0);
    const d: number[] = new Array(n);

    for (let i = 0; i < n; i++) 
    {
      h[i] = points[i + 1].x - points[i].x;
    }

    for (let i = 1; i < n; i++) 
    {
      alpha[i] = (3 * (a[i + 1] - a[i])) / h[i] - (3 * (a[i] - a[i - 1])) / h[i - 1];
    }

    l[0] = 1;
    mu[0] = 0;
    z[0] = 0;

    for (let i = 1; i < n; i++) 
    {
      l[i] = 2 * (points[i + 1].x - points[i - 1].x) - h[i - 1] * mu[i - 1];
      mu[i] = h[i] / l[i];
      z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
    }

    l[n] = 1;
    z[n] = 0;
    c[n] = 0;

    for (let j = n - 1; j >= 0; j--) 
    {
      c[j] = z[j] - mu[j] * c[j + 1];
      b[j] =
        (a[j + 1] - a[j]) / h[j] -
        (h[j] * (c[j + 1] + 2 * c[j])) / 3;
      d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
    }

    return { a, b, c, d }; // This will return an object with these properties and values
  }

  /**
   * 
   * @param x 
   * @param points 
   * @param coeffs 
   * @returns 
   */
  interpolate( x: number, points: Point[], coeffs: SplineCoefficients): number 
  {
    const { a, b, c, d } = coeffs;
    let i = points.findIndex((p, idx) => x >= p.x && x < points[idx + 1]?.x );
    if (i === -1) i = points.length - 2; // Clamp to the last interval

    const dx = x - points[i].x;
    return ( a[i] + b[i] * dx +  c[i] * dx ** 2 +  d[i] * dx ** 3 );
  }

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

  fitCubicLeastSquares(points: Point[]): CubicCoefficients 
  {
    const X: number[][] = [];
    const Y: number[][] = [];

    for (let i: number = 0; i < points.length; i++) 
    {
      const x: number = points[i].x;
      const y: number = points[i].y;
      X.push([x * x * x, x * x, x, 1]);
      Y.push([y]);
    }

    const XT: number[][] = this.transpose(X);
    const XT_X: number[][] = this.multiplyMatrix(XT, X);
    const XT_Y: number[][] = this.multiplyMatrix(XT, Y);
    const XT_X_inv: number[][] = this.invertMatrix4x4(XT_X);
    const coeffsMatrix: number[][] = this.multiplyMatrix(XT_X_inv, XT_Y);

    return {
      a: coeffsMatrix[0][0],
      b: coeffsMatrix[1][0],
      c: coeffsMatrix[2][0],
      d: coeffsMatrix[3][0]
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


  invertMatrix4x4(m: number[][]): number[][] 
  {
    const size: number = 4;
    const augmented: number[][] = [];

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
        if (k !== i) 
        {
          const factor = augmented[k][i];
          for (let j: number = 0; j < 2 * size; j++) 
          {
            augmented[k][j] -= factor * augmented[i][j];
          }
        }
      }
    }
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



  //=============================== COMPUTING DEVIATIONS, MEANS, ETC.
  /**
   * 
   * @returns nothing
   */
  compute90YearSeasonalCycle(): void
  {
    if (this.seasonalData90Done) return;  // Already computed!
    // There are 8760 hrs in a year and 8784 hrs in a leap year
    // A leap year is given by a year where mod(year, 4) = 0 (the year is evenly divisible by 4)
    if (this.hourlyData.length === 0) return;   // Data file has not yet been loaded

    let seriesIndex: number = 0;
    let year: number = 1935;  // First year of data
    let dayIndex: number = 0; // First day of the year

    let tempCount: number[] = new Array(365).fill(0);
    let windCount: number[] = new Array(365).fill(0);
  
    for ( let m: number = 0; m < 90; m++)
    {
      // Diagnostic to check that everything is still in sync  - gotta handle leap years and missing data
      //console.log("Doing year " + m + " Start date: " + this.hourlyData[seriesIndex].date);
      let isLeapYear: boolean = (year % 4) === 0 ? true : false;
      for (dayIndex = 0; dayIndex < 365; dayIndex++)
      {
        let sum_over_hrs_per_day_temp: number = 0;
        let sum_over_hrs_per_day_wind: number = 0;
        for ( let j: number  = 0; j < 24; j++)
        {
          if (!isNaN( this.hourlyData[seriesIndex].temperature)) 
          {
            sum_over_hrs_per_day_temp = sum_over_hrs_per_day_temp + this.hourlyData[seriesIndex].temperature;
            tempCount[dayIndex]++;
          }
          if (!isNaN( this.hourlyData[seriesIndex].windSpeed)) 
          {
            sum_over_hrs_per_day_wind = sum_over_hrs_per_day_wind + this.hourlyData[seriesIndex].windSpeed;
            windCount[dayIndex]++;
          }
          seriesIndex = seriesIndex + 1;
        }
        this.seasonalData90[dayIndex].date = String(dayIndex + 1);
        this.seasonalData90[dayIndex].temperature = this.seasonalData90[dayIndex].temperature + sum_over_hrs_per_day_temp;
        this.seasonalData90[dayIndex].windSpeed = this.seasonalData90[dayIndex].windSpeed + sum_over_hrs_per_day_wind;
        //console.log('sum_over_hrs_per_day for day ' + dayIndex + ": " + sum_over_hrs_per_day + ' ' + this.seasonalData90[dayIndex]);
      }
      if (isLeapYear) // If a leap year skip the last day of the year
      {
        seriesIndex = seriesIndex + 24;
      }
      year = year + 1;
    }
    // Computing the average
    let tempArray: number[] = [];
    let windArray: number[] = [];
    for (dayIndex = 0; dayIndex < 365; dayIndex++)
    {
      this.seasonalData90[dayIndex].temperature = this.seasonalData90[dayIndex].temperature / tempCount[dayIndex];  // 24 * 90 if all hrs present each day
      this.seasonalData90[dayIndex].windSpeed = this.seasonalData90[dayIndex].windSpeed / windCount[dayIndex];
      tempArray.push(this.seasonalData90[dayIndex].temperature);
      windArray.push(this.seasonalData90[dayIndex].windSpeed);
      //console.log("Average temperature for day " + this.seasonalData90[dayIndex].date + ": " + this.seasonalData90[dayIndex].temperature);
    }
    tempArray = this.periodicRunningAverage(tempArray, 365, 20);
    windArray = this.periodicRunningAverage(windArray, 365, 30);
    for (dayIndex = 0; dayIndex < 365; dayIndex++)
    {
      this.seasonalData90[dayIndex].temperature = tempArray[dayIndex];
      this.seasonalData90[dayIndex].windSpeed = windArray[dayIndex];
    }
    this.seasonalData90Done = true;
    console.log("Seasonal cycle computed");
  }


  compute30YearSeasonalCycles(): void
  {
    if (this.seasonalData30Done) return;  // Already computed!
    // There are 8760 hrs in a year and 8784 hrs in a leap year
    // A leap year is given by a year where mod(year, 4) = 0 (the year is evenly divisible by 4)
    if (this.hourlyData.length === 0) return;   // Data file has not yet been loaded

    let startYear: number[] = [1935, 1965, 1995];
    let startDate: string[] = ['1/1/1935', '1/1/1965', '1/1/1995'];

    let seriesIndex: number = 0;
    let year: number = 1935;  // First year of data
    let dayIndex: number = 0; // First day of the year
 
    for (let cycle: number = 0; cycle < 3; cycle++)
    {
      let tempCount: number[] = new Array(365).fill(0);
      let windCount: number[] = new Array(365).fill(0);
      seriesIndex = this.getIndexFromDate(startDate[cycle]);
      year = startYear[cycle];
      for ( let m: number = 0; m < 30; m++)
      {
        // Diagnostic to check that everything is still in sync  - gotta handle leap years and missing data
        //console.log("Doing year " + m + " Start date: " + this.hourlyData[seriesIndex].date);
        let isLeapYear: boolean = (year % 4) === 0 ? true : false;
        for (dayIndex = 0; dayIndex < 365; dayIndex++)
        {
          let sum_over_hrs_per_day_temp: number = 0;
          let sum_over_hrs_per_day_wind: number = 0;
          for ( let j: number  = 0; j < 24; j++)
          {
            if (!isNaN( this.hourlyData[seriesIndex].temperature)) 
            {
              sum_over_hrs_per_day_temp = sum_over_hrs_per_day_temp + this.hourlyData[seriesIndex].temperature;
              tempCount[dayIndex]++;
            }
            if (!isNaN( this.hourlyData[seriesIndex].windSpeed)) 
            {
              sum_over_hrs_per_day_wind = sum_over_hrs_per_day_wind + this.hourlyData[seriesIndex].windSpeed;
              windCount[dayIndex]++;
            }
            seriesIndex = seriesIndex + 1;
          }
          this.seasonalData30[cycle][dayIndex].date = String(dayIndex + 1);
          this.seasonalData30[cycle][dayIndex].temperature = this.seasonalData30[cycle][dayIndex].temperature + sum_over_hrs_per_day_temp;
          this.seasonalData30[cycle][dayIndex].windSpeed = this.seasonalData30[cycle][dayIndex].windSpeed + sum_over_hrs_per_day_wind;
        }
        if (isLeapYear) // If a leap year skip the last day of the year
        {
          seriesIndex = seriesIndex + 24;
        }
        year = year + 1;
      }

      // Computing the average
      let tempArray: number[] = [];
      let windArray: number[] = [];
      for (dayIndex = 0; dayIndex < 365; dayIndex++)
      {
        this.seasonalData30[cycle][dayIndex].temperature = this.seasonalData30[cycle][dayIndex].temperature / tempCount[dayIndex];  // 24 * 30 if all hrs present each day
        this.seasonalData30[cycle][dayIndex].windSpeed = this.seasonalData30[cycle][dayIndex].windSpeed / windCount[dayIndex];
        tempArray.push(this.seasonalData30[cycle][dayIndex].temperature);
        windArray.push(this.seasonalData30[cycle][dayIndex].windSpeed);
        //console.log("Average temperature for day " + this.seasonalData30[cycle][dayIndex].date + ": " + this.seasonalData30[cycle][dayIndex].temperature);
        
      }
      tempArray = this.periodicRunningAverage(tempArray, 365, 20);
      windArray = this.periodicRunningAverage(windArray, 365, 30);
      for (dayIndex = 0; dayIndex < 365; dayIndex++)
      {
        this.seasonalData30[cycle][dayIndex].temperature = tempArray[dayIndex];
        this.seasonalData30[cycle][dayIndex].windSpeed = windArray[dayIndex];
        //console.log("Average temperature for day " + this.seasonalData30[cycle][dayIndex].date + ": " + this.seasonalData30[cycle][dayIndex].temperature);
      }
    }
    this.seasonalData30Done = true;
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
      if (dayOfYear <= daysToStartOfMonth[i + 1]) return (i + 1) + '/' + (dayOfYear -  daysToStartOfMonth[i]);
    }
    // Do December
    return '12/' +  (dayOfYear -  daysToStartOfMonth[11]) ;
  }

  getIndexFromDate(date: string): number
  {
    const dateStrs: string[] = date.split('/');
    const day: number = Number(dateStrs[1]) - 1;
    const month: number = Number(dateStrs[0]) - 1;
    const year: number = Number(dateStrs[2].substring(0, 4));
    const numberOfLeapYears: number = (year - 1933) >> 2;
    let index: number = ((year - 1935) * 365 + daysToStartOfMonth[month] + day + numberOfLeapYears) * 24;
    //console.log(index);
    while(true)
    {
      let date2: string = this.hourlyData[index].date;
      //console.log(date2);
      const dateStrs2: string[] = date2.split('/');
      const day2: number = Number(dateStrs2[1]) - 1;
      const month2: number = Number(dateStrs2[0]) - 1;
      const year2: number = Number(dateStrs2[2].substring(0, 4));
      if (day2 === day && month2 === month && year2 === year)
      {
        return index;
      }
      index = index + 24;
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
        let date: string = (month + 1).toString() + '/1/' + year.toString(); // Start at first of month
        let index = this.getIndexFromDate(date);
        // For each day in month
        let tempCount: number = 0;
        let windCount: number = 0;
        for (let day: number = 0; day < daysPerMonth[month]; day++)
        {
          // For each hour in day
          for ( let hour: number = 0; hour < 24; hour++)
          {
            if (!isNaN(this.hourlyData[index].temperature))
            {
              tempCount++;
              temperatureSum = temperatureSum + this.hourlyData[index].temperature;
            }
            if (!isNaN(this.hourlyData[index].windSpeed))
            {
              windCount++;
              windSpeedSum = windSpeedSum + this.hourlyData[index].windSpeed;
            }
            index++;
          }
        }
        let monthlyAverage: MonthlyAverage = {
          temperature: temperatureSum / tempCount,
          windSpeed: windSpeedSum / windCount,
          year: year.toString()
        }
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
    let season: number = this.WINTER;
    let temperatureSum: number[] = [0, 0, 0, 0];
    let windSpeedSum: number[] = [0, 0, 0, 0];
    let missing: number[] = [0, 0, 0, 0];
    let missingWind: number[] = [0, 0, 0, 0];
    let count: number[] = [0, 0, 0, 0];
    let countWind: number[] = [0, 0, 0, 0];
    let year: number = 1935;

    for (let index = 0; index < this.hourlyData.length; index++)
    {
      let date: string = this.hourlyData[index].date;
      if (date.startsWith(this.WINTER_START) && season != this.WINTER)
      {
        for (let i: number = this.WINTER; i <= this.FALL; i++)
        {
          let monthlyAverage: MonthlyAverage = {
            temperature: temperatureSum[i] / (count[i]),
            windSpeed: windSpeedSum[i] / (countWind[i]),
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
        countWind = [0, 0, 0, 0];
        year++;        
        season = this.WINTER;
      }
      else if (date.startsWith(this.SPRING_START) && season != this.SPRING)
      {
        //console.log("Start spring: " + date)
        season = this.SPRING;
      }
      else if (date.startsWith(this.SUMMER_START) && season != this.SUMMER)
      {
        //console.log("Start summer: " + date)
        season = this.SUMMER;
      }
      else if (date.startsWith(this.FALL_START) && season != this.FALL)
      {
        //console.log("Start fall: " + date)
        season = this.FALL;
      }
      if (!isNaN(this.hourlyData[index].temperature))
      {
        count[season]++;
        temperatureSum[season] = temperatureSum[season] + this.hourlyData[index].temperature;
      }
      if (!isNaN(this.hourlyData[index].windSpeed))
      {
        countWind[season]++;
        windSpeedSum[season] = windSpeedSum[season] + this.hourlyData[index].windSpeed;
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
    for (let year = 1935; year < 2025; year++)
    {
      let temperatureSum: number = 0;
      let windSpeedSum: number = 0;
      for (let month: number = this.JAN; month <= this.DEC; month++)
      {
        temperatureSum = temperatureSum + this.monthlySeries[month].averages[year - 1935].temperature;
        windSpeedSum = windSpeedSum + this.monthlySeries[month].averages[year - 1935].windSpeed;
      }
      let monthlyAverage: MonthlyAverage = {
        temperature: temperatureSum / 12,
        windSpeed: windSpeedSum / 12,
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
    this.monthlyRunningMeanSeries = [];
    for (let month: number = this.JAN; month <= this.AUT; month++)
    {
      let monthlyAverages: MonthlyAverage[] = [];
      for (let year: number = 1935; year < (2026 - noOfYears); year++)
      {
        let temperatureSum: number = 0;
        let windSpeedSum: number = 0;
        for (let i: number = 0; i < noOfYears; i++)
        {
          //console.log("Month: " + month + " year: " + (year + i))
          temperatureSum = temperatureSum + this.monthlySeries[month].averages[year + i - 1935].temperature;
          windSpeedSum = windSpeedSum + this.monthlySeries[month].averages[year + i - 1935].windSpeed;
        }
        let average: MonthlyAverage = {
          temperature: temperatureSum / noOfYears,
          windSpeed: windSpeedSum / noOfYears,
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
    let monthlyAverages: MonthlyAverage[] = [];
    for (let year = 1935; year < (2026 - noOfYears); year++)
    {
      let temperatureSum: number = 0;
      let windSpeedSum: number = 0;
      for (let month: number = this.JAN; month <= this.DEC; month++)
      {
        for (let i: number = 0; i < noOfYears; i++)
        {
          temperatureSum = temperatureSum + this.monthlySeries[month].averages[year + i - 1935].temperature;
          windSpeedSum = windSpeedSum + this.monthlySeries[month].averages[year + i - 1935].windSpeed;
        }
      }
      let monthlyAverage: MonthlyAverage = {
        temperature: temperatureSum / (12 * noOfYears),
        windSpeed: windSpeedSum / (12 * noOfYears),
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
      let startDate: string = '1/1/' + year.toString();
      let startIndex: number = this.getIndexFromDate(startDate);
      let endDate: string = '1/1/' + (year + noOfYears).toString();
      let endIndex: number = this.getIndexFromDate(endDate);
      this.computeVariances(startIndex, endIndex);
      for (let i: number = 0; i < 5; i++)
      {
        let variance: MonthlyAverage = {
          temperature: this.variance[i],
          windSpeed: this.varianceWind[i],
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
  getDeviations(startIndex: number, numberOfHours: number, arrayIndex: number): number
  {
    if (!this.seasonalData90Done) return 0;
    if (this.deviations[arrayIndex].length > 0) return 0; // Already done
    if (startIndex >= this.hourlyData.length) return 0;
    if (startIndex + numberOfHours >= this.hourlyData.length)
    {
      numberOfHours = this.hourlyData.length - startIndex;
    }
    // Compute average
    let average: number = 0
    let nans: number = 0
    for (let i = startIndex; i < startIndex + numberOfHours; i++)
    {
      if (isNaN(this.hourlyData[i].temperature))
      {
        nans = nans + 1
        continue
      }
      const dateStrs: string[] = this.hourlyData[i].date.split('/');
      //console.log("Date strings: " + dateStrs);
      const day: number = Number(dateStrs[1]) - 1;
      const month: number = Number(dateStrs[0]) - 1;
      const dayOfYear: number = day + daysToStartOfMonth[month];
      average = average + this.hourlyData[i].temperature - this.seasonalData90[dayOfYear].temperature
    }
    average = average /(numberOfHours - nans)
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
    for (let i = 0; i < numberOfHours; i++)
    {
      let index: number = i + startIndex;
      const dateStrs: string[] = this.hourlyData[index].date.split('/');
      //console.log("Date strings: " + dateStrs);
      const day: number = Number(dateStrs[1]) - 1;
      const month: number = Number(dateStrs[0]) - 1;
      const dayOfYear: number = day + daysToStartOfMonth[month];
      let anomaly: number = this.hourlyData[index].temperature - this.seasonalData90[dayOfYear].temperature - average;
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
    return numberOfHours;
  }

    //==================================== ANOMALY AMPLITUDES BY SEASON
  getSeasonal30YrDeviations(): void
  {
    let startIndex: number = 0
    let endIndex: number = 0
    if (!this.seasonalData90Done) return;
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
        // 1/1/1935 - 1/1/1965
        // 1/1/1965 - 1/1/1995
        // 1/1/1995 - end of data
        if (m === 0) 
        {
          startIndex = this.getIndexFromDate('1/1/1935');
          endIndex = this.getIndexFromDate('12/31/1964');
        }
        else if (m === 1) 
        {
          startIndex = this.getIndexFromDate('1/1/1965');
          endIndex = this.getIndexFromDate('12/31/1994');
        }
        else if (m === 2) 
        {
          startIndex = this.getIndexFromDate('1/1/1995');
          endIndex = this.getIndexFromDate('3/17/2025');
        }
        let average: number = 0;
        let nonNans: number = 0;
        for (let i = startIndex; i < endIndex; i++)
        {
          if (k === 0 && this.hourlyData[i].season !== this.WINTER ||
              k === 1 && this.hourlyData[i].season !== this.SPRING ||
              k === 2 && this.hourlyData[i].season !== this.SUMMER ||
              k === 3 && this.hourlyData[i].season !== this.FALL)
          {
            continue;
          }
          if (!isNaN(this.hourlyData[i].temperature))
          {
            nonNans = nonNans + 1;
            const dateStrs: string[] = this.hourlyData[i].date.split('/');
            //console.log("Date strings: " + dateStrs);
            const day: number = Number(dateStrs[1]) - 1;
            const month: number = Number(dateStrs[0]) - 1;
            const dayOfYear: number = day + daysToStartOfMonth[month];
            average = average + this.hourlyData[i].temperature - this.seasonalData90[dayOfYear].temperature;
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
          if (k === 0 && this.hourlyData[i].season !== this.WINTER ||
              k === 1 && this.hourlyData[i].season !== this.SPRING ||
              k === 2 && this.hourlyData[i].season !== this.SUMMER ||
              k === 3 && this.hourlyData[i].season !== this.FALL)
          {
            continue;
          }
          if (!isNaN(this.hourlyData[i].temperature))
          {
            // We need to find the correct seasonal mean to subtract
            const dateStrs: string[] = this.hourlyData[i].date.split('/');
            //console.log("Date strings: " + dateStrs);
            const day: number = Number(dateStrs[1]) - 1;
            const month: number = Number(dateStrs[0]) - 1;
            const dayOfYear: number = day + daysToStartOfMonth[month];
            let anomaly: number = this.hourlyData[i].temperature - this.seasonalData90[dayOfYear].temperature - average;

            anomaly = Math.floor(anomaly) + this.deviationRange;
            if (anomaly > (this.deviationRange + this.deviationRange) || anomaly < 0)
            {
              console.log("Out of bounds. Anomaly has value: " + anomaly);
              continue;
            }
            this.seasonalDevs[arrayIndex][anomaly].y = this.seasonalDevs[arrayIndex][anomaly].y + 1;
          }
        }
        console.log("Season " + k + " 30-yr period " + m + " array index: " + arrayIndex);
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
    if (this.hourlyAnomalies.length === 0)
    {
      console.log("Calling computeHourlyDataSeasonalMeanRemoved");
      this.hourlyAnomalies = new Array(this.hourlyData.length); // Create the new array of objects
      for (let index: number = 0; index < this.hourlyData.length; index++)
      {
        const dateStrs: string[] = this.hourlyData[index].date.split('/');
        //console.log("Date strings: " + dateStrs);
        const day: number = Number(dateStrs[1]);
        const month: number = Number(dateStrs[0]);
        const dayOfYear: number = day + daysToStartOfMonth[month - 1] - 1;
        //console.log("Day of year: " + (dayOfYear + 1));
        // Initialize each element of the array as an object
        this.hourlyAnomalies[index] = {} as HourlyData;
        this.hourlyAnomalies[index].date = this.hourlyData[index].date;
        if (!isNaN(this.hourlyData[index].temperature))
        {
          this.hourlyAnomalies[index].temperature = this.hourlyData[index].temperature - this.seasonalData90[dayOfYear].temperature;
        }
        else
        {
          this.hourlyAnomalies[index].temperature = NaN;
        }
        this.hourlyAnomalies[index].windDirection = this.hourlyData[index].windDirection;
        this.hourlyAnomalies[index].windSpeed = this.hourlyData[index].windSpeed - this.seasonalData90[dayOfYear].windSpeed;
        this.hourlyAnomalies[index].weather = this.hourlyData[index].weather;
        this.hourlyAnomalies[index].season = this.hourlyData[index].season;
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
    this.variance = [0, 0, 0, 0, 0];
    let averageWind: number[] = [0, 0, 0, 0, 0];
    this.varianceWind = [0, 0, 0, 0, 0];
    let sampleCount: number[] = [0, 0, 0, 0, 0];
    let sampleCountWind: number[] = [0, 0, 0, 0, 0];
    const startDate: string = this.hourlyAnomalies[startIndex].date;
    const endDate: string = this.hourlyAnomalies[endIndex].date;

    for (let i: number = startIndex; i < endIndex; i++)
    {
      let season: number = this.hourlyAnomalies[i].season;
      if (!isNaN(this.hourlyAnomalies[i].temperature))
      {
        let temperature: number = this.hourlyAnomalies[i].temperature;
        this.variance[season] = this.variance[season] + temperature * temperature;
        average[season] = average[season] + temperature;
        this.variance[this.ANNUAL] = this.variance[this.ANNUAL] + temperature * temperature;
        average[this.ANNUAL] = average[this.ANNUAL] + temperature;
        sampleCount[season]++;
        sampleCount[this.ANNUAL]++;
      }
      if (!isNaN(this.hourlyAnomalies[i].windSpeed))
      {
        let windSpeed: number = this.hourlyAnomalies[i].windSpeed;
        this.varianceWind[season] = this.varianceWind[season] + windSpeed * windSpeed;
        averageWind[season] = averageWind[season] + windSpeed;
        this.varianceWind[this.ANNUAL] = this.varianceWind[this.ANNUAL] + windSpeed * windSpeed;
        averageWind[this.ANNUAL] = averageWind[this.ANNUAL] + windSpeed;
        sampleCountWind[season]++;
        sampleCountWind[this.ANNUAL]++;
      }
    }
    for (let i: number = 0; i < 5; i++)
    {
      average[i] = average[i] / sampleCount[i];
      averageWind[i] = averageWind[i] / sampleCountWind[i];
      if(average[i] > .2 || average[i] < -.2)
      {
        console.log("Average for period: " + startDate + " to " + endDate + " and season " + this.LABELS[this.WIN + i] + ": " + average[i]);
      }
    }
    for (let i: number = 0; i < 5; i++)
    {
      //average[i] = 0.;  Keep average for non-90 year periods.
      this.variance[i] = Math.sqrt((this.variance[i] - this.average[i] * this.average[i])/ sampleCount[i]);
      this.varianceWind[i] = Math.sqrt((this.varianceWind[i] - averageWind[i] * averageWind[i])/ sampleCountWind[i]);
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
      if (isNaN(this.hourlyAnomalies[index].temperature))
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
      if (this.hourlyAnomalies[index].temperature >= threshold)
      {
        if (countingNegative)
        {
          anomalies.push(this.tallyPersistentAnomaly(negativeCount, false, eventIndex, eventDate));
          countingNegative = false;
          negativeCount = 0;
        }
        countingPositive = true;
        eventDate = this.hourlyAnomalies[index].date;
        eventIndex = index;
        positiveCount++;
      }
      else if (this.hourlyAnomalies[index].temperature <= negThreshold)
      {
        if (countingPositive)
        {
          anomalies.push(this.tallyPersistentAnomaly(positiveCount, true, eventIndex, eventDate));
          countingPositive = false;
          positiveCount = 0;
        }
        countingNegative = true;
        eventDate = this.hourlyAnomalies[index].date;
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
      season: this.hourlyAnomalies[startIndex].season
    }
    return persistentAnomaly;
  }

  // Used to add the season to the data structure when reading the raw data from a file
  addSeasons()
  {
    // WINTER_START = "12/1"// "12/3" //"12/20"
    // SPRING_START = "3/1" // "3/23"
    // SUMMER_START = "6/1" // "6/5" //"6/7"
    // FALL_START = "9/1" // "9/17" //"9/8"
    let season: number = this.WINTER;
    for (let index = 0; index < this.hourlyData.length; index++)
    {
      let date: string = this.hourlyData[index].date;
      if (date.startsWith(this.WINTER_START) && season != this.WINTER)
      {     
        season = this.WINTER;
      }
      else if (date.startsWith(this.SPRING_START) && season != this.SPRING)
      {
        //console.log("Start spring: " + date)
        season = this.SPRING;
      }
      else if (date.startsWith(this.SUMMER_START) && season != this.SUMMER)
      {
        //console.log("Start summer: " + date)
        season = this.SUMMER;
      }
      else if (date.startsWith(this.FALL_START) && season != this.FALL)
      {
        //console.log("Start fall: " + date)
        season = this.FALL;
      }
      this.hourlyData[index].season = season;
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

  computeBestFit(averages: MonthlyAverage[], keepMean: boolean): MonthlyAverage[]
  {
    let coeffs: CubicCoefficients = this.getBestFitCoefficients(averages);
    let fitData: MonthlyAverage[] = [];
    for (let t: number = 0; t < averages.length; t++)
    {
      let tn = t / (averages.length - 1);
      let fit: MonthlyAverage = {
        temperature: coeffs.a * tn * tn * tn + coeffs.b * tn * tn + coeffs.c * tn + (keepMean ? coeffs.d : 0), // keep d term for average
        //temperature: coeffs.a * tn * tn + coeffs.b * tn + coeffs.c,
        windSpeed: 0,
        year: averages[t].year
      };
      fitData.push(fit);
    }
    return fitData;
  }

  getBestFitCoefficients(averages: MonthlyAverage[]): CubicCoefficients
  {
    let timeSeries: Point[] = [];
    for (let j: number = 0; j < averages.length; j++)
    {
      let timePoint: Point = {
        x: j / (averages.length - 1),
        y: averages[j].temperature
      };
      timeSeries.push(timePoint);
    }
    //let coeffs: QuadraticCoefficients = this.fitQuadratic(timeSeries);
    let coeffs: CubicCoefficients = this.fitCubicLeastSquares(timeSeries);
    //console.log("Length of time series: " + timeSeries.length);
    //console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c);
    //console.log("Coefficients a: " + coeffs.a + " b: " + coeffs.b + " c: " + coeffs.c + " d: " + coeffs.d);
    return coeffs;
  }

  detrendRawData()
  {
    this.computeMonthlyAverages();
    // This loads the array 'this.monthlySeries' with the sequence of 90 averages as a function
    // of month, season, and year.
    let coeffs: CubicCoefficients[] = [];
    for (let i: number = 0; i <= this.ANN; i++)
    {
      coeffs.push(this.getBestFitCoefficients(this.monthlySeries[i].averages));
    }
    let t: number = 0;
    let i: number = 0;
    let trend: number = 0;
    let season: number = -1;
    let year: number = 1936;
    while( i < this.hourlyData.length)  // Remove yearly trend
    {
      if (this.hourlyData[i].season !== season)
      {
        season = this.hourlyData[i].season;
        let r: number = t / (this.monthlySeries[this.WIN + season].averages.length - 1);
        trend = coeffs[this.WIN + season].a * r * r * r + coeffs[this.WIN + season].b * r * r + coeffs[this.WIN + season].c * r; // dont use d
        if (this.hourlyData[i].date.includes(year.toString()))
        {
          t++;
          year++;
        }
        //console.log("year: " + (year - 1) + " season: " + season + " trend: " + trend);
        //console.log("Coefficients a: " + coeffs[this.WIN + season].a + " b: " + coeffs[this.WIN + season].b + " c: " + coeffs[this.WIN + season].c + " d: " + coeffs[this.WIN + season].d);
      }
      this.hourlyData[i].temperature = this.hourlyData[i].temperature - trend;
      i++;
    }
    // let year: number = 1935;
    // while( i < this.hourlyData.length)  // Remove yearly trend
    // {
    //   if (this.hourlyData[i].date.includes(year.toString()))
    //   {
    //     let r: number = t / (this.monthlySeries[this.ANN].averages.length - 1);
    //     trend = coeffs[this.ANN].a * r * r * r + coeffs[this.ANN].b * r * r + coeffs[this.ANN].c * r; // dont use d
    //     year++;
    //     t++;
    //   }
    //   this.hourlyData[i].temperature = this.hourlyData[i].temperature - trend;
    //   i++;
    // }
    // console.log("Data detrended: a: " + coeffs[this.ANN].a + " b: " + coeffs[this.ANN].b + " c: " + coeffs[this.ANN].c + " d: " + coeffs[this.ANN].d);
    // reset 
    this.monthlySeries = [];
  }

  // removeTrend()
  // {
  //   // Divide the year up into periods
  //   const periods: string[] = [
  //     "1/1/", "1/15/", "1/29/", "2/12/", "2/26/", "3/11/", "3/25/",
  //     "4/8/", "4/22/", "5/6/", "5/20/", "6/3/", "6/17/", "7/1/",
  //     "7/15/", "7/29/", "8/12/", "8/26/", "9/9/", "9/23/", "10/7/",
  //     "10/21/", "11/4/", "11/18/", "12/2/", "12/16/"
  //     ];
  //   let dataPeriods: MonthlyAverage[][] = Array.from({ length: 26 }, () => []); // Make any array of 26 empty HourlyData structs
  //   let per: number = 0;
  //   let previousPer: number = 0;
  //   let countTemp: number = 0;
  //   let countWind: number = 0;
  //   let temperature: number = 0;
  //   let wind: number = 0;
  //   let year: number = 1935;
  //   let i: number = 0;
  //   while (i < this.hourlyData.length)
  //   {
  //     let j: number = 0;
  //     while (j < 24)
  //     {
  //       if (!isNaN(this.hourlyData[i].temperature))
  //       {
  //         countTemp++;
  //         temperature = temperature + this.hourlyData[i].temperature;
  //       }
  //       if (!isNaN(this.hourlyData[i].windSpeed))
  //       {
  //         countWind++;
  //         wind = wind + this.hourlyData[i].windSpeed;
  //       }
  //       i++;
  //       j++;
  //     }
  //     for(let perIndex = 0; perIndex < periods.length; perIndex++)
  //     {
  //       if (i < this.hourlyData.length)
  //       {
  //         if (this.hourlyData[i].date.startsWith(periods[perIndex]))
  //         {
  //           //console.log("perIndex: " + perIndex + " date: " + this.hourlyData[i].date);
  //           per = perIndex;
  //           break;
  //         }
  //       }
  //       else
  //       {
  //         break;
  //       }
  //     }

  //     if (previousPer !== per)  // This takes the two-week average for that year when we switch periods
  //     {
  //       let average: MonthlyAverage = {
  //         temperature: temperature / countTemp,
  //         windSpeed: wind / countWind,
  //         year: year.toString()
  //       }
  //       dataPeriods[previousPer].push(average);
  //       previousPer = per;
  //       countTemp = 0;
  //       countWind = 0;
  //       temperature = 0;
  //       wind = 0;        
  //     }    
  //   }
  //   for(let i: number = 0; i < 26; i++)
  //   {
  //     console.log(dataPeriods[i].map(dp => dp.temperature.toFixed(1)).join(", "));
  //   }
  //   // Now we have 26 two-week period averages for all 90 years.
  //   //console.log("Number of periods: " + dataPeriods.length + " Number of years: " + dataPeriods[0].length);
  // }

}



