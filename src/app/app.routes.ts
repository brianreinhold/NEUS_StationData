import { Routes } from '@angular/router';
import { GraphDataComponent } from './graph-data/graph-data.component';
import { GraphDeviationsComponent } from './graph-deviations/graph-deviations.component';

export const routes: Routes = [
    { path: 'graph-data', component: GraphDataComponent },
    { path: 'graph-deviations', component: GraphDeviationsComponent }

];
