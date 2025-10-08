import { Component, Inject, HostListener, AfterViewInit, ChangeDetectorRef, DOCUMENT } from '@angular/core';
import { AgChartsModule } from 'ag-charts-angular';
import { AgAxisLabelFormatterParams, AgBarSeriesOptions, AgBarSeriesTooltipRendererParams, AgCartesianChartOptions, 
          AgLineSeriesOptions, AgTooltipRendererResult} from 'ag-charts-community';
import { FieldData, MSMTS_PER_DAY, WeatherDataService, daysToStartOfMonth } from '../services/weather-data.service';


import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';


@Component({
  selector: 'app-graph-data',
  imports: [AgChartsModule, FormsModule],
  templateUrl: './graph-data.component.html',
  styleUrl: './graph-data.component.css'
})

export class GraphDataComponent implements AfterViewInit{

  public chartOptions = {} as AgCartesianChartOptions;

  // Assume these are provided by the user dynamically
  startIndex: number = 0; // Default starting index
  endIndex: number = 730;  // Default ending index
  hrs: number = 730;  // 1/4 of 365 day year
  offset: number = 32; // Set the blue color for temps under 32 instead of 0 in raw data plots
  
  // Has to appear before the getItemColor in the series definition
  getItemColor = (dataItem: any) => 
    
    {
      if (dataItem.datum.value > 0) 
      {
        return { fill: 'rgb(255, 50, 0)' };  // color of temps above 32 F for raw data. Above 0 for anomaly data
      } 
      else 
      {
        return { fill: 'rgb(0, 150, 255)' }; // Color of temps below 32 F for raw data. Below 0 for anomaly data
      }
    };

  barSeries: AgBarSeriesOptions = 
  {
    type: 'bar', 
    xKey: 'date', 
    yKey: 'value',
    yName: "Temperature",
    xName: "Date",
    itemStyler: this.getItemColor,
    tooltip: {  // The information to be displayed when one mouses over a bar in the graph
      renderer: (params: AgBarSeriesTooltipRendererParams<any>): string | AgTooltipRendererResult => {
        //console.log(params);
        const value: number = params.datum[params.yKey];
        const temp: string = 
          (value === 0 && this.dataType !== this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE) ? 
              'Temperature: 32 °F (0 °C)' : `Temperature: ${value + this.offset} °F (${((value + this.offset - 32)*5/9).toFixed(1)}) °C`;
        const dateValue: string = "Date: " + params.datum[params.xKey];
        return `<br>&nbsp;&nbsp;${dateValue}&nbsp;&nbsp;<br>&nbsp;&nbsp;${temp}&nbsp;&nbsp;<br>&nbsp;`;
      },
    },
  };

  // windSeries: AgLineSeriesOptions =     // Line series for wind data plotted on the same chart as temperature bars
  // {
  //   type: 'line', 
  //   xKey: 'date', 
  //   yKey: 'windSpeed',
  //   yName: "Wind Speed",
  //   stroke: 'rgb(0, 100, 0)',
  // };

  // Dropdown selection for data types
  options: { value: string; label: string }[] = [];

  dataType: string = '';  // Default data type is raw data

  detrend: string = "yes";
  usemean: string = 'yes';

  constructor(@Inject(DOCUMENT) private document: Document,
              private router: Router,
              private cdr: ChangeDetectorRef, 
              public weatherDataService: WeatherDataService)
  {
    this.dataType = this.weatherDataService.RAW_DATA;
    // Drop down showing plot options
    this.options = [
      { value: '', label: '-- Data Options --' },
      { value: this.weatherDataService.RAW_DATA, label: 'Raw data' },
      { value: this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE, label: 'Remove 90-year seasonal cycle' },
      { value: this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE, label: '90-year seasonal cycle' },
      { value: this.weatherDataService.ANOMALY_AMPLITUDES, label: 'Means, Anomaly amplitudes and durations' },
      { value: this.weatherDataService.NGX_CHARTS, label: 'View exportable charts (slower display)' },
    ];
  }

  // On first opening app this will be hit and the data not loaded so the tempField.length will be 0
  // When we return to the 'bar' charts sets from the line series set tempField.length will not be zero
  // since the data from the file has been loaded.
  // When the tempField.length is zero the html will only display the option to load the file.
  ngAfterViewInit(): void 
  { 
    if (this.weatherDataService.tempField.length > 0) this.displayData();
  }

  // Called when the user clicks on option to load data file
  triggerFileInput() 
  {
    const fileInput = document.getElementById('fileInput') as HTMLInputElement;
    if (fileInput) 
    {
      fileInput.click(); // Opens the file selection dialog
    }
  }

  // Here we load the data from the file.
  async onFileSelected(event: Event): Promise<void> 
  {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) 
    {
      const file = input.files[0];
      if (file.name.includes('.csv') )
      {
        if (this.usemean !== "yes")
        {
          this.weatherDataService.useMaxMin = true;
        }
        await this.weatherDataService.loadCSVFileFromUserSelection(file);
        console.log('Weather data loaded into tempField');
        // Here we add to data struct a code for what season the hourly is in
        // This turned out to be convenient since we analyized the data by season 
        // so frequently. In addition we defined our own seasonal periods.

        this.weatherDataService.addSeasons();
        if (this.detrend === "yes")
        {
          this.weatherDataService.detrended = true;
          // For missing data (and there is always missing data) we put in the
          // climatological mean. The problem is that we have not computed that yet
          // as we want to compute the cycle based upon detrended data. So we are
          // going to compute the seasonal cycle based upon the raw data and then after
          // detrending compute the new seasonal cycle.
          this.weatherDataService.detrendRawData();
        }
        this.displayData();
      }
      else
      {
        alert('Please select the correct file in csv format.');
      }
    } 
    else 
    {
      alert('No file selected.');
    }
  }

  onPageSizeUpdate(event: Event): void
  {
    this.updateRange(this.startIndex, this.startIndex + this.hrs);
  }

  /**
   * Gets the header text to appear at the top of the page depending upon what one is looking at
   * @returns header text string
   */
    getHeader(): string
    {
      if (this.dataType === this.weatherDataService.RAW_DATA)
      {
        return 'Hourlies from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
      }
      if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
      {
        return 'Deviations from normal from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
      }
      if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
      {
        return 'Days from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
      }
      return '';
    }

  displayData(): void
  {
    // Load weather data
    //await this.weatherDataService.loadCSVFile("assets/MWOBS Hourly temp_wind_PW 1935_2025.csv");
    console.log("Now graph the data");
    // Make a copy of the data since we are going to subtract an offset from it so that 32 becomes 0 and positive
    // values will be read and neagive blue.
    this.weatherDataService.weatherField = this.weatherDataService.tempField.slice(this.startIndex, this.endIndex).
                    map((entry) => ({ ...entry })); // Create a shallow copy of each object
    for (let i: number = 0; i < this.weatherDataService.weatherField.length; i++)
    {
      this.weatherDataService.weatherField[i].value = (isNaN(this.weatherDataService.weatherField[i].value) ? 
              this.weatherDataService.getSeasonalNormal(this.weatherDataService.weatherField[i].date) - this.offset : 
              this.weatherDataService.weatherField[i].value - this.offset);
    }

    console.log("Size of weatherData: " + this.weatherDataService.weatherField.length);
    setTimeout(() => 
      {
        this.generateChart(this.weatherDataService.weatherField);
        this.cdr.detectChanges();
    }, 0); // Minimum delay ensures DOM updates
  }

  generateChart(newData: FieldData[]): void 
  {
    console.log("startIndex: " + this.startIndex + " endIndex: " + this.endIndex);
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
      //series: [this.barSeries, this.windSeries],
      series: [this.barSeries],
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
            text: 'Date and Time', // Label for the bottom (x-axis)
            fontSize: 14,
            fontWeight: 'bold',
          },
          gridStyle:
          {
            stroke: '#e0e0e0',
            lineDash: [], // Solid lines
          },
          gridLine:
          {
            enabled: true,
          },
        },
        {
          type: 'number',
          position: 'left',
          label: {
            fontSize: 12, // Adjust font size for readability
            fontWeight: 'bold', // Optional for clarity
            formatter: (params: AgAxisLabelFormatterParams) => {
              const adjustedValue = params.value + this.offset; // Apply dynamic offset
              return `${adjustedValue} °F (${((adjustedValue - 32) * 5/9).toFixed(1)}) °C`;
            },
          },
          keys: ['value'], // Keys for the left axis
          title: {
            text: 'Temperature (°F)',
            fontSize: 14,
            fontWeight: 'bold',
          },
          line:
          {
            enabled: true,
            stroke: '#a0a0a0',
          },
        },
        // {
        //   type: 'number',
        //   position: 'right',
        //   label: {
        //     fontSize: 12, // Adjust font size
        //     fontWeight: 'bold', // Optional for clarity
        //     formatter: (params: AgAxisLabelFormatterParams) => `${params.value} mph (${(params.value/2.237).toFixed(1)} m/s)`,
        //   },
        //   title: {
        //     text: 'WindSpeed (mph)',
        //     fontSize: 14,
        //     fontWeight: 'bold',
        //   },
        //   line:
        //   {
        //     enabled: true,
        //     stroke: '#a0a0a0',
        //   },
        //   keys: ['windSpeed'], // Keys for the right axis
        // },
      ],
      width: chartContainer.offsetWidth,
      height: chartContainer.offsetHeight,
    } as AgCartesianChartOptions;
  }
  

  /**
   * Method that moves to earlier or later time frames by either:
   *    one hour, one day, and one displayed page
   * @param move one of either 'pageleft', 'dayleft', 'hrleft', 'pageright', 'dayright', 'hrright'
   */
  moveInData(move: string): void
  {
    if (move === 'pageleft')
    {
      this.startIndex = this.startIndex - this.hrs;
    }
    else if (move === 'dayleft')
    {
      this.startIndex = this.startIndex - MSMTS_PER_DAY;
    }
    else if (move === 'hrleft')
    {
      this.startIndex = this.startIndex - 1;
    }
    else if (move === 'pageright')
    {
      this.startIndex = this.startIndex + this.hrs;
    }
    else if (move === 'dayright')
    {
      this.startIndex = this.startIndex + MSMTS_PER_DAY;
    }
    else if (move === 'hrright')
    {
      this.startIndex = this.startIndex + 1;
    }
    if (this.startIndex < 0) this.startIndex = 0;
    if (this.startIndex >= this.weatherDataService.tempField.length) this.startIndex = this.weatherDataService.tempField.length - 1;
    this.endIndex = this.startIndex + this.hrs;
    if (this.endIndex >= this.weatherDataService.tempField.length)
    {
      this.endIndex = this.weatherDataService.tempField.length - 1;
    }
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
    {
      if (this.endIndex > this.weatherDataService.seasonalTemp90.length) this.endIndex = this.weatherDataService.seasonalTemp90.length - 1
    }
    this.updateRange(this.startIndex, this.endIndex);
  }

  /**
   * Method selects the data type to be displayed
   * @param event: selected event which contains the user selected drop-down option
   */
  onDropdownChange(event: Event) 
  {
    const selectElement = event.target as HTMLSelectElement;
    const selectedValue = selectElement.value;
  
    if (selectedValue) 
    {
      console.log('Selected value:', selectedValue);
      if (selectedValue === this.weatherDataService.NGX_CHARTS)
      {
        this.router.navigate(['/ngx-graph-data'])
        return
      }
      if (selectedValue === this.weatherDataService.ANOMALY_AMPLITUDES)
      {
        // Compute the deviations if they have not already been computed
        this.weatherDataService.compute90YearSeasonalCycle();
        this.router.navigate(['/graph-deviations'])
        return;
      }
      //if (this.dataType === selectedValue) return;  // Nothing to do. Already selected
      this.dataType = selectedValue;
      this.setOffset();
      console.log('Selected value:' + selectedValue + ' Offset: ' + this.offset);
      // If not one of the implemented options, set to default raw data
      if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
      {
        this.weatherDataService.compute90YearSeasonalCycle();
        if (this.startIndex >= this.weatherDataService.seasonalTemp90.length)
        {
          if (this.hrs > this.weatherDataService.seasonalTemp90.length)
          {
            this.hrs = this.weatherDataService.seasonalTemp90.length;
          }
          this.startIndex = 0;
          this.endIndex = this.startIndex + this.hrs;
        }
        if (this.endIndex >= this.weatherDataService.seasonalTemp90.length)
        {
          this.endIndex = this.weatherDataService.seasonalTemp90.length - 1;
        }
      }
      this.updateRange(this.startIndex, this.endIndex)
    }
  }

  onStartIndexChange(event: Event): void 
  {
    this.setOffset();
    const newValue = (event.target as HTMLInputElement).value; // Cast target to HTMLInputElement
    this.startIndex = Number(newValue);     // +newValue; a java script way to Convert value to a number
    this.endIndex = this.startIndex + this.hrs;
    let length: number = this.dataType !== this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE ? this.weatherDataService.tempField.length : 
                                                                         this.weatherDataService.seasonalTemp90.length
    if (this.endIndex >= length)
    {
      this.endIndex = length - 1;
    }
    this.updateRange(this.startIndex, this.endIndex); // Trigger chart update
  }

  setOffset(): void
  {
    if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
    {
      this.offset = 0;
    }
    else if (this.dataType === this.weatherDataService.RAW_DATA || 
             this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
    {
      this.offset = 32;
    }
    else
    {
      this.dataType = this.weatherDataService.RAW_DATA;
      this.offset = 32;
    }
  }  

  updateRange(newStartIndex: number, newEndIndex: number): void 
  {
    this.startIndex = newStartIndex;
    this.endIndex = newEndIndex;
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
    {
      this.weatherDataService.seasonalTemp90Offset = this.weatherDataService.seasonalTemp90.slice(this.startIndex, this.endIndex).
                map((entry) => ({ ...entry }));
      for (let i: number = 0; i < this.weatherDataService.seasonalTemp90Offset.length; i++)
      {
        this.weatherDataService.seasonalTemp90Offset[i].value = this.weatherDataService.seasonalTemp90Offset[i].value - this.offset;
        this.weatherDataService.seasonalTemp90Offset[i].date = this.weatherDataService.getDate(i + 1);
      }
      this.generateChart(this.weatherDataService.seasonalTemp90Offset);
      this.cdr.detectChanges();
      return;
    }
    this.getData();

// IN the end did not use as it would not work with a two-field update, in particular the axes
// Spread Syntax (...): The ... is the spread operator, which takes all the existing properties 
//   of this.chartOptions (such as series, axes, etc.) and includes them in the new object.
// Overriding Properties: After spreading the existing properties, the line explicitly specifies a new value 
//   for the data property (data: updatedData). This overwrites the data property of the original chartOptions
//   object with the new updatedData array.
// This creates a new object that combines:
//    All the properties from the existing this.chartOptions
//    The updated data property
// Effectively, you're updating only the data property of this.chartOptions while keeping all other properties 
// (like series, axes, etc.) unchanged.

    this.generateChart(this.weatherDataService.weatherField);
    this.cdr.detectChanges();
  }

  /**
   * Method to get the data over the startIndex to endIndex range in one of the forms specified such
   * as raw data or data with 90-year seasonal cycle removed
   */
  getData(): void
  {
    console.log("Data type being displayed: " + this.dataType);
    this.weatherDataService.weatherField = this.weatherDataService.tempField.slice(this.startIndex, this.endIndex).
        map((entry) => ({ ...entry })); // Create a shallow copy of each object so the original is not modified
    if (this.dataType === this.weatherDataService.RAW_DATA)
    {
      for (let i: number = 0; i < this.weatherDataService.weatherField.length; i++)
      {
        this.weatherDataService.weatherField[i].value = (isNaN(this.weatherDataService.weatherField[i].value) ? 
              this.weatherDataService.getSeasonalNormal(this.weatherDataService.weatherField[i].date) - this.offset : 
              this.weatherDataService.weatherField[i].value - this.offset);
      }
      return;
    }
    if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
    {
      this.weatherDataService.compute90YearSeasonalCycle();
      this.weatherDataService.computeHourlyDataSeasonalMeanRemoved();
      let length: number = this.endIndex - this.startIndex;
      for (let i: number = 0; i < length; i++)
      {
        this.weatherDataService.weatherField[i].value = this.weatherDataService.tempAnomalies[this.startIndex + i].value;
        if (isNaN(this.weatherDataService.weatherField[i].value)) this.weatherDataService.weatherField[i].value = 0;
      }
    }
  }

  // ==================== Helpers for html
  getPage(): string
  {
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return 'Page';
    return 'Page';
  }

  getDay(): string
  {
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return '24 days';
    return 'Day';
  }

  getHr(): string
  {
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return 'Day';
    return 'Hr';
  }


  getDate(index: number): string
  {
    let max: number = this.getMaxDataPoints();
    if (index >= max) index = max - 1;
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) 
    {
      return this.weatherDataService.seasonalTemp90[index].date;
    }
    return this.weatherDataService.tempField[index].date;
  }

  getMaxDataPoints(): number
  {
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return this.weatherDataService.seasonalTemp90.length;
    return this.weatherDataService.tempField.length;
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void {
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
