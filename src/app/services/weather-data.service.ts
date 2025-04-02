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

export interface MonthlyAverage
{
  temperature: number;
  windSpeed: number;
  year: string;
}

export interface MonthlySeries
{
  averages: MonthlyAverage[];
  month: number;
}


// Winter: Dec 20 - Mar 22  92
// Spring: Mar 23 - Jun 6   
// Summer: Jun 7 - Sept 7   92
// Fall: Sept 8 - Dec 19
export const daysToStartOfMonth: number[] = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const daysPerMonth: number[] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];


@Injectable({
  providedIn: 'root'
})
export class WeatherDataService {

  hourlyData: HourlyData[] = [];
  weatherData: HourlyData[] = [];
  seasonalData90: HourlyData[] = [];
  seasonalData90Offset: HourlyData[] = [];
  seaseasonalData90Done: boolean = false;
  deviationRange: number = 70;
  monthlySeries: MonthlySeries[] = [];
  monthly10yearSeries: MonthlySeries[] = [];

  deviations: Point[][] = Array.from({ length: 10 }, () => []);  
  // The first [] indexes the array of Point objects. The second [] addresses a given Point object
  // There will be  an odd number of Point objects giving the deviations: -3, -2, -1, 0, 1, 2, 3  Note the center value!

  constructor() 
  {
    for (let i: number = 0; i < 365; i++)
    {
      let seasonalDataDay: HourlyData = 
      {
        date: '',
        temperature: 0,
        windDirection: WindDirection.West,
        windSpeed: 0,
        weather: []
      }
      this.seasonalData90.push(seasonalDataDay);
    }
  }

  async loadCSVFileFromUserSelection(file: File): Promise<void> 
  {
    try 
    {
      const reader = new FileReader();
  
      const csvData = await this.readFileAsText(file); // Wait for the file to be read
      const rows = csvData.split('\n');
        
      rows.forEach((row, index) => 
      {
        if (index > 0 && row.length > 0) 
        { // index > 0 to skip header row; row.length > 0 to ignore empty rows
          const columns = row.split(',');
          const data: HourlyData = 
          {
            date: columns[0],
            temperature: Number(columns[1]),
            windDirection: this.getWindDirection(columns[2]),
            windSpeed: (columns[3] !== 'NULL') ? Number(columns[3]) : 0,
            weather: this.getWeatherTypes(columns[4]),
          };
          this.hourlyData.push(data);
        }
      });
  
      console.log(`Weather Data Loaded. ${this.hourlyData.length} hourlies loaded.`);

  
      reader.onerror = (error) => 
      {
        console.error('Error reading file:', error);
      };
  
      reader.readAsText(file);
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

  // Method to interpolate a value
  interpolate( x: number, points: Point[], coeffs: SplineCoefficients): number 
  {
    const { a, b, c, d } = coeffs;
    let i = points.findIndex((p, idx) => x >= p.x && x < points[idx + 1]?.x );
    if (i === -1) i = points.length - 2; // Clamp to the last interval

    const dx = x - points[i].x;
    return ( a[i] + b[i] * dx +  c[i] * dx ** 2 +  d[i] * dx ** 3 );
  }

  compute90YearSeasonalCycle(): void
  {
    if (this.seaseasonalData90Done) return;  // Already computed!
    // There are 8760 hrs in a year and 8784 hrs in a leap year
    // A leap year is given by a year where mod(year, 4) = 0 (the year is evenly divisible by 4)
    if (this.hourlyData.length === 0) return;   // Data file has not yet been loaded

    let seriesIndex: number = 0;
    let year: number = 1935;  // First year of data
    let dayIndex: number = 0; // First day of the year
  
    //while( seriesIndex < this.hourlyData.length)
    //{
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
            if (isNaN( this.hourlyData[seriesIndex].temperature)) 
            {
              sum_over_hrs_per_day_wind = sum_over_hrs_per_day_wind + this.hourlyData[seriesIndex].windSpeed;
              seriesIndex = seriesIndex + 1;
              continue;
            }
            //console.log("Recorded temperature: " + this.hourlyData[seriesIndex].temperature);
            sum_over_hrs_per_day_temp = sum_over_hrs_per_day_temp + this.hourlyData[seriesIndex].temperature;
            sum_over_hrs_per_day_wind = sum_over_hrs_per_day_wind + this.hourlyData[seriesIndex].windSpeed;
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
    //}
    // Computing the average
    let tempArray: number[] = [];
    let windArray: number[] = [];
    for (dayIndex = 0; dayIndex < 365; dayIndex++)
    {
      this.seasonalData90[dayIndex].temperature = this.seasonalData90[dayIndex].temperature / 2160;
      this.seasonalData90[dayIndex].windSpeed = this.seasonalData90[dayIndex].windSpeed / 2160;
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
    this.seaseasonalData90Done = true;
    console.log("Seasonal cycle computed");
  }

  periodicRunningAverage(data: number[], period: number, windowSize: number): number[] 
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

  computeMonthlyAverages(): void
  {
    if (this.monthlySeries.length > 0) return;  // Already done

    for (let month: number = 0; month < 12; month++)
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
        let missing: number = 0;
        for (let day: number = 0; day < daysPerMonth[month]; day++)
        {
          // For each hour in day
          for ( let hour: number = 0; hour < 24; hour++)
          {
            if (isNaN(this.hourlyData[index].temperature))
            {
              missing = missing + 1;
            }
            else
            {
              temperatureSum = temperatureSum + this.hourlyData[index].temperature;
              windSpeedSum = windSpeedSum + this.hourlyData[index].windSpeed;
            }
            index++;
          }
        }
        let monthlyAverage: MonthlyAverage = {
          temperature: temperatureSum / (daysPerMonth[month] * 24 - missing),
          windSpeed: windSpeedSum / (daysPerMonth[month] * 24),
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
    this.compute10YearRunningMeans(); 
  }

  compute10YearRunningMeans(): void
  {
    for (let month: number = 0; month < 12; month++)
    {
      let monthlyAverages: MonthlyAverage[] = [];
      for (let year: number = 1935; year < 2016; year++)
      {
        let temperatureSum: number = 0;
        let windSpeedSum: number = 0;
        for (let i: number = 0; i < 10; i++)
        {
          //console.log("Month: " + month + " year: " + (year + i))
          temperatureSum = temperatureSum + this.monthlySeries[month].averages[year + i - 1935].temperature;
          windSpeedSum = windSpeedSum + this.monthlySeries[month].averages[year + i - 1935].windSpeed;
        }
        let tenYearAverage: MonthlyAverage = {
          temperature: temperatureSum / 10,
          windSpeed: windSpeedSum / 10,
          year: year.toString() + '-' + (year + 10).toString()
        }
        monthlyAverages.push(tenYearAverage);
      }
      let series: MonthlySeries = {
        averages: monthlyAverages,
        month: month
      }
      this.monthly10yearSeries.push(series);
    }
  }

  getDeviations(startIndex: number, numberOfHours: number, arrayIndex: number): number
  {
    if (!this.seaseasonalData90Done) return 0;
    if (this.deviations[arrayIndex].length > 0) return 0; // Already done
    if (startIndex >= this.hourlyData.length) return 0;
    if (startIndex + numberOfHours >= this.hourlyData.length)
    {
      numberOfHours = this.hourlyData.length - startIndex;
    }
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
      let anomaly: number = this.hourlyData[index].temperature - this.seasonalData90[dayOfYear].temperature;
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
    console.log("There were " + missing + " missing observations in the sample beginning at " + startIndex + " ending at: " + (startIndex + numberOfHours));
    for (let x = 0; x < this.deviations[arrayIndex].length; x++)
    {
      if (this.deviations[arrayIndex][x].y === 0) this.deviations[arrayIndex][x].y = 0.8; // So I can use log
    }
    return numberOfHours;
  }
}



