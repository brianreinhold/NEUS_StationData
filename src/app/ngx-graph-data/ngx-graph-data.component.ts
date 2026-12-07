import { ChangeDetectorRef, Component, DOCUMENT, Inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { FieldData, MSMTS_PER_DAY, WeatherDataService } from '../services/weather-data.service';
import { FormsModule } from '@angular/forms';

import { NgxChartsModule } from '@swimlane/ngx-charts';

import { M } from '@angular/cdk/keycodes';


@Component({
  selector: 'app-ngx-graph-data',
  imports: [FormsModule, NgxChartsModule],
  templateUrl: './ngx-graph-data.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './ngx-graph-data.component.css'
})
export class NgxGraphDataComponent 
{
  tickCounter: number = 0;
  // Assume these are provided by the user dynamically
  startIndex: number = 0; // Default starting index
  endIndex: number = 730;  // Default ending index
  hrs: number = 730;  // 1/4 of 365 day year
  offset: number = 32; // Set the blue color for temps under 32 instead of 0 in raw data plots

  options: { value: string; label: string }[] = [];   // For the drop-down selection menu
  dataType: string = '';  // Default data type is raw data

  chartData: { name: string; value: number }[] = [];   // ngx-charts uses ChartData where ag-charts used Point
  lineData: { name: string; series: { name: string; value: number; }[];}[] = [];
  customColors: { name: string; value: string }[] = [];  // ngx-charts uses this to color the bars
  customWindColors: { name: string; value: string }[] = [];  // ngx-charts uses this to color the lines
  chartVisible = true;
  detrend: string = "yes";
  usemean: string = 'yes';
  selectedFileName: string = 'No file chosen';

  // yScaleMin: number = -50;
  // yScaleMax: number = 75;

  constructor(@Inject(DOCUMENT) private document: Document,
              private router: Router,
              private cdr: ChangeDetectorRef, 
              public weatherDataService: WeatherDataService)
  {
    this.dataType = this.weatherDataService.RAW_DATA;
    // Drop down showing plot options
    this.options = [
      { value: '', label: '-- Data Options --' },
      { value: this.weatherDataService.RAW_DATA, label: 'Raw temperture data' },
     // { value: this.weatherDataService.RAW_DATA_WIND, label: 'Raw wind data' },
      { value: this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE, label: 'Remove 90-year seasonal temperature cycle' },
     // { value: this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE_WIND, label: 'Remove 90-year seasonal wind cycle' },
      { value: this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE, label: '90-year seasonal temperature cycle' },
     // { value: this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND, label: '90-year seasonal wind cycle' },
      { value: this.weatherDataService.ANOMALY_AMPLITUDES, label: 'Means, Anomaly amplitudes and durations' },
      { value: this.weatherDataService.AG_CHARTS, label: 'View Display-only Charts (faster rendering)'},
      { value: this.weatherDataService.NEW_FILE, label: 'Select a new station'}
    ];
    this.chartData = [];
    this.lineData = [];
  }

  // On first opening app this will be hit and the data not loaded so the hourlyData.length will be 0
  // When we return to the 'bar' charts plots from the line series plots, hourlyData.length will not be zero
  // since the data from the file has already been loaded.
  // When the hourlyData.length is zero the html will only display the option to load the file.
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
/*   async onFileSelected(event: Event): Promise<void> 
  {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) 
    {
      const file = input.files[0];

      if (file !== undefined && file.name.includes('.csv') )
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
        console.log("Detrend selection: " + this.detrend);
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
  } */

  async onFileSelected(event: Event): Promise<void> 
  {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) 
      {
      const file = input.files[0];

      if (file !== undefined && file.name.toLowerCase().endsWith('.csv')) 
      {
        await this.processWeatherFile(file);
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

  async onDemoSelected(event: Event): Promise<void> 
  {
    const select = event.target as HTMLSelectElement;
    const demoPath = select.value; // e.g., 'demos/station1.csv' (no leading slash)
    if (!demoPath) return;

    try 
    {
      const response = await fetch(demoPath);
      if (!response.ok) 
      {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const fileName = demoPath.split('/').pop() || 'demo.csv';
      const file = new File([blob], fileName, { type: 'text/csv' });

      await this.processWeatherFile(file);
    } 
    catch (err) 
    {
      console.error('Failed to load demo CSV:', err);
      alert('Could not load the selected demo file.');
    }
  }

  private async processWeatherFile(file: File): Promise<void> 
  {
    this.selectedFileName = file.name;

    if (this.usemean !== 'yes') 
    {
      this.weatherDataService.useMaxMin = true;
    }

    await this.weatherDataService.loadCSVFileFromUserSelection(file);
    console.log('Weather data loaded into tempField');

    this.weatherDataService.addSeasons();
    console.log('Detrend selection: ' + this.detrend);

    if (this.detrend === 'yes') 
    {
      this.weatherDataService.detrended = true;
      this.weatherDataService.detrendRawData();
    }
    this.displayData();
  }

  displayData(): void
  {
    // Delay DOM measurement until after rendering
    console.log("In displayData")
    setTimeout(() => 
      {
        const header = document.querySelector('.header-two') as HTMLElement;
        const slider = document.querySelector('.slider-container') as HTMLElement;

        if (header && slider) 
        {
          const totalHeight = header.offsetHeight + slider.offsetHeight;
          document.documentElement.style.setProperty('--header-height', `${totalHeight}px`);
        }
      }, 0);

    // Load weather data
    //await this.weatherDataService.loadCSVFile("assets/MWOBS Hourly temp_wind_PW 1935_2025.csv");
    console.log("Now graph the data");
    // Make a copy of the data since we are going to subtract an offset from it so that 32 becomes 0 and positive
    // values will be red and negative blue.
    this.weatherDataService.weatherField = this.weatherDataService.tempField.slice(this.startIndex, this.endIndex).
                    map((entry) => ({ ...entry })); // Create a shallow copy of each object
    // for (let i: number = 0; i < this.weatherDataService.weatherField.length; i++)
    // {
    //   this.weatherDataService.weatherField[i].value = this.weatherDataService.weatherField[i].value;
    // }

    console.log("Size of weatherData: " + this.weatherDataService.weatherField.length);
    setTimeout(() => 
      {
        this.generateChart(this.weatherDataService.weatherField);
      }, 0); // Minimum delay ensures DOM updates
  }

  generateChart(newData: FieldData[])
  {
    console.log("startIndex: " + this.startIndex + " endIndex: " + this.endIndex);
    // First populate the chartData array from the newData array
    console.log("Bar data plot")
    //this.lineData = [];
    this.chartData = []; // Needed because of an issue between ngx-charts and angular
    this.chartVisible = false;
    setTimeout(() => 
    {
      if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE_WIND)
      {
        this.chartData = newData.map(entry => (
          {
            name: entry.date,
            value: isNaN(entry.value) ? 0 : entry.value,
            extra: {
              originalValue: entry.value
            }
          }));
      }
      else if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
      {
        this.chartData = newData.map(entry => ({
            name: entry.date,
            value: isNaN(entry.value) ? 0 - this.offset : entry.value - this.offset,
            extra: {
              originalValue: entry.value
            }
          }));
      }
      else
      {
        this.chartData = newData.map(entry => (
          {
            name: entry.date,
            value: isNaN(entry.value) ?  (this.weatherDataService.getSeasonalNormal(entry.date) - this.offset) : entry.value - this.offset,
            extra: {
              originalValue: entry.value
            }
          }));
      }
      this.customColors = this.chartData.map(point => ({
          name: point.name,
          value: point.value >= 0 ? 'rgb(255, 51, 0)' : '#3399ff' // red for ≥0, blue for <0
        }));
      this.chartVisible = true;
      console.log("Chart done, do detect changes")
      this.cdr.detectChanges();
    }, 0);
  }

  getYaxisLabel(): string
  {
      switch (this.dataType) 
      {
        //case this.weatherDataService.RAW_DATA_WIND:

        case this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE_WIND:
          return 'Departure from normal';
        case this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE:
          return 'Departure from normal';
        case this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE:
          return 'Temperature';
        case this.weatherDataService.RAW_DATA:
          return 'Temperature';
        default:
          return 'Value';
      }
    }


  formatYAxisTick = (value: number): string => { // To make the bars swing around 32 F but keep the y-axis label correct for raw data and seasonal cycle
      if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
      {
        let centigrade: string = ((value - 32) * 5 / 9).toFixed(1);
        return `${value}°F (${centigrade}°C)`;
      }
      if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE_WIND ||
          this.dataType === this.weatherDataService.RAW_DATA_WIND ||
          this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND )
      {
        let mpersec: string = (value * 0.44704).toFixed(0);
        return `${value}mph (${mpersec}m/s)`;
      }
      let centigrade: string = ((value) * 5 / 9).toFixed(1);
      return `${value + 32}°F  (${centigrade}°C)`;
    };

    xAxisTickFormatting = (value: string): string => // Has to be an arrow function to use 'this' in the body
    {
      this.tickCounter++;
      if (this.tickCounter % 5 !== 0) return ''; // Skip every other label to make room for larger text
      return value
    }
    
  tooltipText = (data: any): string => {
      return `${data.name}: ${data.extra.originalValue}°F`;
    };


  onPageSizeUpdate(event: Event): void
  {
    this.updateRange(this.startIndex, this.startIndex + this.hrs);
  }

  exportChartAsSVG() 
  {
    let filename: string = this.getHeader() + " for_station " + this.weatherDataService.stationName + ".svg";
    setTimeout(() => 
      {
        const chartContainer = document.querySelector('.chart-container');
        const svgElement = chartContainer?.querySelector('svg');
        if (!svgElement) {
          console.error('SVG element not found');
          return;
        }
        // Needed to make the vertical grid lines visible in the svg
        const gridLines = document.querySelectorAll('.gridline-path-vertical');
        gridLines.forEach(line => {
          line.setAttribute('stroke', '#ccc');         // or any visible color
          line.setAttribute('stroke-width', '1');
          line.setAttribute('opacity', '1');
          line.setAttribute('display', 'inline');
        });

        // Needed to make the horizontal grid lines visible in the svg
        const gridLinesHorz = document.querySelectorAll('.gridline-path-horizontal');
        gridLinesHorz.forEach(line => {
          line.setAttribute('stroke', '#ccc');         // or any visible color
          line.setAttribute('stroke-width', '1');
          line.setAttribute('opacity', '1');
          line.setAttribute('display', 'inline');
        });
        // Removes shading in the downloaded svg.
        const hoverLayers = svgElement?.querySelectorAll('.tooltip, .active, .line-highlight, .circle');
        hoverLayers?.forEach(el => el.remove());
        // continue with export logic...
        const svgData = new XMLSerializer().serializeToString(svgElement);
        const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
      }, 0);
  }

  /**
   * Gets the header text to appear at the top of the page depending upon what one is looking at
   * @returns header text string
   */
  getHeader(): string
  {
    if (this.dataType === this.weatherDataService.RAW_DATA)
    {
      return 'Temperature from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
    }
    if (this.dataType === this.weatherDataService.RAW_DATA_WIND)
    {
      return 'Wind speed from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
    }
    if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
    {
      return 'Temperature deviations from normal from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
    }
    if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE_WIND)
    {
      return 'Wind deviations from normal from ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
    }
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
    {
      return '90-yr Mean temperatures: ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
    }
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND)
    {
      return '90-yr Mean winds: ' + this.getDate(this.startIndex) + ' to ' + this.getDate(this.endIndex);
    }
    return '';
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
      this.startIndex = this.startIndex + MSMTS_PER_DAY; // Will be MSMTS_PER_DAY days during seasonal cycle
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
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE || this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND)
    {
      if (this.endIndex >= this.weatherDataService.seasonalTemp90.length) this.endIndex = this.weatherDataService.seasonalTemp90.length - 1
    }
    this.updateRange(this.startIndex, this.endIndex);
  }

  onDropdownChange(event: Event) 
  {
    const selectElement = event.target as HTMLSelectElement;
    const selectedValue = selectElement.value;
  
    if (selectedValue) 
    {
      console.log('Selected value:', selectedValue);
      if (selectedValue === this.weatherDataService.NEW_FILE)
      {
        window.location.reload();
        return
      }
      if (selectedValue === this.weatherDataService.AG_CHARTS)
      {
        this.router.navigate(['/graph-data'])
        return
      }
      if (selectedValue === this.weatherDataService.ANOMALY_AMPLITUDES)
      {
        // Compute the deviations if they have not already been computed
        this.weatherDataService.compute90YearSeasonalCycle();
        this.router.navigate(['/ngx-graph-deviations'])
        return;
      }
      //if (this.dataType === selectedValue) return;  // Nothing to do. Already selected
      this.dataType = selectedValue;
      this.setOffset();
      console.log('Selected value:' + selectedValue + ' Offset: ' + this.offset);
      // If not one of the implemented options, set to default raw data
      if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE || 
          this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND)
      {
        // if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE)
        // {
        //   this.yScaleMin = 0;
        //   this.yScaleMax = 55;
        // }
        // else if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND)
        // {
        //   this.yScaleMin = 20;
        //   this.yScaleMax = 50;
        // }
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
      // else if (this.dataType === this.weatherDataService.RAW_DATA)
      // {
      //     this.yScaleMin = -50;
      //     this.yScaleMax = 75;
      // }
      // else if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE)
      // {
      //     this.yScaleMin = -60;
      //     this.yScaleMax = 45
      // }
      this.updateRange(this.startIndex, this.endIndex)
    }
  }

  onStartIndexChange(event: Event): void 
  {
    this.setOffset();
    const newValue = (event.target as HTMLInputElement).value; // Cast target to HTMLInputElement
    this.startIndex = Number(newValue);     // +newValue; a java script way to Convert value to a number
    this.endIndex = this.startIndex + this.hrs;
    let length: number = this.dataType !== this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE 
                              ? this.weatherDataService.tempField.length : this.weatherDataService.seasonalTemp90.length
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
  }  

  updateRange(newStartIndex: number, newEndIndex: number): void 
  {
    this.startIndex = newStartIndex;
    this.endIndex = newEndIndex;
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE ||
        this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND)
    {
      if (this.endIndex >= this.weatherDataService.seasonalTemp90.length) this.endIndex = this.weatherDataService.seasonalTemp90.length - 1
      this.weatherDataService.seasonalTemp90Offset = this.weatherDataService.seasonalTemp90.slice(this.startIndex, this.endIndex).
                map((entry) => ({ ...entry }));
      for (let i: number = 0; i < this.weatherDataService.seasonalTemp90Offset.length; i++)
      {
        //this.weatherDataService.seasonalData90Offset[i].temperature = this.weatherDataService.seasonalData90Offset[i].temperature;
        let date: number = Number(this.weatherDataService.seasonalTemp90Offset[i].date)
        this.weatherDataService.seasonalTemp90Offset[i].date = this.weatherDataService.getDate(date + 1);
      }
      this.generateChart(this.weatherDataService.seasonalTemp90Offset);
      this.cdr.detectChanges();
      return;
    }
    this.getData();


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

    if (this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE || 
      this.dataType === this.weatherDataService.REMOVE_90_YEAR_SEASONAL_CYCLE_WIND)
    {
      this.weatherDataService.compute90YearSeasonalCycle();
      this.weatherDataService.computeHourlyDataSeasonalMeanRemoved();
      let length: number = this.endIndex - this.startIndex;
      for (let i: number = 0; i < length; i++)
      {
        this.weatherDataService.weatherField[i].value = this.weatherDataService.tempAnomalies[this.startIndex + i].value;
      }
    }
  }


  // ==================== Helpers for html
  getPage(): string
  {
    //if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return 'Page';
    return 'Page';
  }

  getDay(): string
  {
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return '24 days';
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND) return '24 days';
    return 'Day';
  }

  getHr(): string
  {
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE) return 'Day';
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND) return 'Day';
    return 'Hr';
  }

  getDate(index: number): string
  {
    let max: number = this.getMaxDataPoints();
    if (index >= max) index = max - 1;
    if (this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE || 
        this.dataType === this.weatherDataService.PLOT_90_YEAR_SEASONAL_CYCLE_WIND ) 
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

}
