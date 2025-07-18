import { Routes } from '@angular/router';
import { GraphDataComponent } from './graph-data/graph-data.component';
import { GraphDeviationsComponent } from './graph-deviations/graph-deviations.component';
import { NgxGraphDataComponent } from './ngx-graph-data/ngx-graph-data.component';
import { NgxGraphDeviationsComponent } from './ngx-graph-deviations/ngx-graph-deviations.component';

export const routes: Routes = [
    { path: 'graph-data', component: GraphDataComponent },
    { path: 'graph-deviations', component: GraphDeviationsComponent },
    { path: 'ngx-graph-data', component: NgxGraphDataComponent },
    { path: 'ngx-graph-deviations', component: NgxGraphDeviationsComponent },
    

];
