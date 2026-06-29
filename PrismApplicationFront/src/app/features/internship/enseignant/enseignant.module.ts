import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { NgApexchartsModule } from 'ng-apexcharts';
import { SharedModule } from '../../../shared.module';
import { EnseignantRoutingModule } from './enseignant-routing.module';
import { EnseignantLayoutComponent } from './enseignant-layout.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ListeDemandesComponent } from './liste-demandes/liste-demandes.component';
import { VoirDemandeComponent } from './voir-demande/voir-demande.component';

@NgModule({
    declarations: [
        EnseignantLayoutComponent,
        DashboardComponent,
        ListeDemandesComponent,
        VoirDemandeComponent
    ],
    imports: [
        CommonModule,
        RouterModule,
        MatIconModule,
        MatButtonModule,
        MatTooltipModule,
        MatMenuModule,
        NgApexchartsModule,
        SharedModule,
        EnseignantRoutingModule
    ]
})
export class EnseignantModule { }




