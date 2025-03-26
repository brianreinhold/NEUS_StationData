import { Component, Inject, HostListener, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { AgChartsModule } from 'ag-charts-angular';
import { AgAxisLabelFormatterParams, AgBarSeriesOptions, AgBarSeriesTooltipRendererParams, AgChartOptions, AgLineSeriesOptions, AgSeriesTooltipRendererParams, AgTooltipRendererResult} from 'ag-charts-community';
import { HourlyData, WeatherDataService } from '../services/weather-data.service';

import { CommonModule, DOCUMENT, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

const RAW_DATA: string = 'rawData';
const REMOVE_90_YEAR_SEASONAL_CYCLE: string = 'remove90cycle';
const PLOT_90_YEAR_SEASONAL_CYCLE: string = 'plot90cycle';

@Component({
  selector: 'app-graph-data',
  imports: [AgChartsModule, NgIf, CommonModule, FormsModule // Required for [(ngModel)]
  ],
  templateUrl: './graph-data.component.html',
  styleUrl: './graph-data.component.css'
})

export class GraphDataComponent implements AfterViewInit{

  public chartOptions: AgChartOptions = {};

  // Assume these are provided by the user dynamically
  startIndex: number = 0; // Default starting index
  endIndex: number = 144;  // Default ending index
  hrs: number = 144;
  offset: number = 32;
  
  // Has to appear before the getItemColor in the series definition
  getItemColor = (dataItem: any) => 
    {
      if (dataItem.datum.temperature > 0) 
      {
        return { fill: 'rgb(255, 50, 0)' };
      } 
      else 
      {
        return { fill: 'rgb(0, 150, 255)' };
      }
    };

  barSeries: AgBarSeriesOptions = 
  {
    type: 'bar', 
    xKey: 'date', 
    yKey: 'temperature',
    yName: "Temperature",
    xName: "Date",
    itemStyler: this.getItemColor,
    tooltip: {
      renderer: (params: AgBarSeriesTooltipRendererParams<any>): string | AgTooltipRendererResult => {
        //console.log(params);
        const value: number = params.datum[params.yKey];
        return value === 0 ? 'Temperature: 32 °F' : `Temperature: ${value + this.offset} °F`;
      },
    },
  };

  windSeries: AgLineSeriesOptions = 
  {
    type: 'line', 
    xKey: 'date', 
    yKey: 'windSpeed',
    yName: "Wind Speed",
    stroke: 'rgb(0, 100, 0)',
  };

  // Dropdown selection for data types

  options = [
    { value: '', label: '-- Data Options --' },
    { value: RAW_DATA, label: 'Raw data' },
    { value: REMOVE_90_YEAR_SEASONAL_CYCLE, label: 'Remove 90-year seasonal cycle' },
    { value: PLOT_90_YEAR_SEASONAL_CYCLE, label: 'Plot 90-year seasonal cycle' },
  ];

  dataType: string = RAW_DATA;  // Default data type is raw data

  constructor(@Inject(DOCUMENT) private document: Document,
              private cdr: ChangeDetectorRef, 
              public weatherDataService: WeatherDataService)
  {
  }

  ngAfterViewInit(): void 
  { 
    //this.displayData();
  }

  triggerFileInput() 
  {
    const fileInput = document.getElementById('fileInput') as HTMLInputElement;
    if (fileInput) 
    {
      fileInput.click(); // Opens the file selection dialog
    }
  }

  async onFileSelected(event: Event): Promise<void> 
  {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) 
    {
      const file = input.files[0];
      if (file.name === 'MWOBS Hourly temp_wind_PW 1935_2025.csv') 
      {
        await this.weatherDataService.loadCSVFileFromUserSelection(file);
        this.displayData();
      } 
      else 
      {
        alert('Please select the correct file.');
      }
    } 
    else 
    {
      alert('No file selected.');
    }
  }

  displayData(): void
  {
    // Load weather data
    //await this.weatherDataService.loadCSVFile("assets/MWOBS Hourly temp_wind_PW 1935_2025.csv");
    console.log("Now graph the data");
    this.weatherDataService.weatherData = this.weatherDataService.hourlyData.slice(this.startIndex, this.endIndex).
                    map((entry) => ({ ...entry })); // Create a shallow copy of each object
    for (let i: number = 0; i < this.weatherDataService.weatherData.length; i++)
    {
      this.weatherDataService.weatherData[i].temperature = this.weatherDataService.weatherData[i].temperature - this.offset;
    }

    console.log("Size of weatherData: " + this.weatherDataService.weatherData.length);
    setTimeout(() => 
      {
        const chartContainer = this.document.getElementById('chartContainer');
        if (!chartContainer) {
          console.error("chartContainer element not found in the DOM. DOM might not be created yet?");
          return;
        }
    
        this.chartOptions = {
          // title: {
          //   text: "Hourlies",
          //   fontSize: 14,
          //   fontWeight: 'bold'
          // },
          legend: 
          {
            enabled: true
          },
          data: this.weatherDataService.weatherData,
          series: [this.barSeries, this.windSeries],
          axes: [
            { type: 'category', position: 'bottom', label:  {
                                                              rotation: -90, // Rotate labels vertically
                                                              fontSize: 12,  // Adjust font size for readability (optional)
                                                              fontWeight: 'bold', // Optional for better clarity
                                                            },
                                                    title: {
                                                      text: 'Date and Time', // Label for the bottom (x-axis)
                                                      fontSize: 14,
                                                      fontWeight: 'bold',
                                                    }
            },
            { type: 'number', position: 'left', label:  {
                                                          fontSize: 12,  // Adjust font size for readability (optional)
                                                          fontWeight: 'bold', // Optional for better clarity
                                                          formatter: (params: AgAxisLabelFormatterParams) => {
                                                            const offset = this.offset; // Define the offset value
                                                            const adjustedValue = params.value + offset; // Adjust the value for offset
                                                            return `${adjustedValue} °F`; // Return adjusted value with °F suffix
                                                          },
                                                          
                                                        },
                                                keys: ['temperature'],
                                                title: {
                                                  text: 'Temperature (°F)',
                                                  fontSize: 14,
                                                  fontWeight: 'bold',
                                                },
            },
            { type: 'number', position: 'right', label: {
                                                          fontSize: 12,  // Adjust font size for readability (optional)
                                                          fontWeight: 'bold', // Optional for better clarity
                                                          formatter: (params: AgAxisLabelFormatterParams) => `${params.value} mph`
                                                        },
                                                  title: {
                                                    text: 'WindSpeed (mph)',
                                                    fontSize: 14,
                                                    fontWeight: 'bold',
                                                  },
              keys: ['windSpeed']
            },
          ],
          width: chartContainer.offsetWidth,
          height: chartContainer.offsetHeight,
        } as AgChartOptions;
        this.cdr.detectChanges();
    }, 0); // Minimum delay ensures DOM updates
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
      this.startIndex = this.startIndex - 24;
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
      this.startIndex = this.startIndex + 24;
    }
    else if (move === 'hrright')
    {
      this.startIndex = this.startIndex + 1;
    }
    if (this.startIndex < 0) this.startIndex = 0;
    if (this.startIndex >= this.weatherDataService.hourlyData.length) this.startIndex = this.weatherDataService.hourlyData.length - 1;
    this.endIndex = this.startIndex + this.hrs;
    if (this.endIndex >= this.weatherDataService.hourlyData.length)
    {
      this.endIndex = this.weatherDataService.hourlyData.length - 1;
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
      if (this.dataType === selectedValue) return;  // Nothing to do. Already selected
      this.dataType = selectedValue;
      // If not one of the implemented options, set to default raw data
      if (selectedValue !== RAW_DATA && 
          selectedValue !== REMOVE_90_YEAR_SEASONAL_CYCLE &&
          selectedValue !== PLOT_90_YEAR_SEASONAL_CYCLE)
      {
        this.dataType = RAW_DATA;
      }
      if (this.dataType === PLOT_90_YEAR_SEASONAL_CYCLE)
      {
        this.weatherDataService.compute90YearSeasonalCycle();
        if (this.startIndex >= this.weatherDataService.seasonalData90.length)
        {
          this.startIndex = 0;
          this.endIndex = this.startIndex + this.hrs;
        }
        if (this.endIndex >= this.weatherDataService.seasonalData90.length)
        {
          this.endIndex = this.weatherDataService.seasonalData90.length - 1;
        }
      }
      this.updateRange(this.startIndex, this.endIndex)
    }
  }

  onStartIndexChange(event: Event): void 
  {
    const newValue = (event.target as HTMLInputElement).value; // Cast target to HTMLInputElement
    this.startIndex = Number(newValue);     // +newValue; a java script way to Convert value to a number
    this.endIndex = this.startIndex + this.hrs;
    let length: number = this.dataType !== PLOT_90_YEAR_SEASONAL_CYCLE ? this.weatherDataService.hourlyData.length : 
                                                                         this.weatherDataService.seasonalData90.length
    if (this.endIndex >= length)
    {
      this.endIndex = length - 1;
    }
    this.updateRange(this.startIndex, this.endIndex); // Trigger chart update
  }
  

  updateRange(newStartIndex: number, newEndIndex: number): void 
  {
    this.startIndex = newStartIndex;
    this.endIndex = newEndIndex;
    if (this.dataType === PLOT_90_YEAR_SEASONAL_CYCLE)
    {
      this.weatherDataService.seasonalData90Offset = this.weatherDataService.seasonalData90.slice(this.startIndex, this.endIndex).
                map((entry) => ({ ...entry }));
      for (let i: number = 0; i < this.weatherDataService.seasonalData90Offset.length; i++)
      {
        this.weatherDataService.seasonalData90Offset[i].temperature = this.weatherDataService.seasonalData90Offset[i].temperature - this.offset;
      }
      this.chartOptions = 
      {
        ...this.chartOptions, // Spread the existing properties of 'this.chartOptions'
        data: this.weatherDataService.seasonalData90Offset,    // Overwrite the 'data' property with 'updatedData'
      };
      return;
    }
    this.getData();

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

    this.chartOptions = 
    {
      ...this.chartOptions, // Spread the existing properties of 'this.chartOptions'
      data: this.weatherDataService.weatherData,    // Overwrite the 'data' property with 'updatedData'
    };
  }

  /**
   * Method to get the data over the startIndex to endIndex range in one of the forms specified such
   * as raw data or data with 90-year seasonal cycle removed
   */
  getData(): void
  {
    this.weatherDataService.weatherData = this.weatherDataService.hourlyData.slice(this.startIndex, this.endIndex).
        map((entry) => ({ ...entry })); // Create a shallow copy of each object so theoriginal is not modified
    for (let i: number = 0; i < this.weatherDataService.weatherData.length; i++)
    {
      this.weatherDataService.weatherData[i].temperature = this.weatherDataService.weatherData[i].temperature - this.offset;
    }
    console.log("Data type being displayed: " + this.dataType);
    if (this.dataType === REMOVE_90_YEAR_SEASONAL_CYCLE)
    {
      this.weatherDataService.compute90YearSeasonalCycle();
    }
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
