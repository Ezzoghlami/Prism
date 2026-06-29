import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { NgApexchartsModule } from 'ng-apexcharts';
import { FuseCardModule } from '@fuse/components/card';
import { SharedModule } from '../../../shared.module';
import { EntrepriseLayoutComponent } from './entreprise-layout.component';
import { EntrepriseRoutingModule } from './entreprise-routing.module';
import { GestionCandidaturesComponent } from './gestion-candidatures/gestion-candidatures.component';
import { LancerStageComponent } from './lancer-stage/lancer-stage.component';
import { VoirCandidatureComponent } from './voir-candidature/voir-candidature.component';
import { ListeStagesComponent } from './liste-stages/liste-stages.component';
import { DashboardEntrepriseComponent } from './dashboard-entreprise/dashboard-entreprise.component';

@NgModule({
    declarations: [
        EntrepriseLayoutComponent,
        LancerStageComponent,
        GestionCandidaturesComponent,
        VoirCandidatureComponent,
        ListeStagesComponent,
        DashboardEntrepriseComponent
    ],
    imports: [
        SharedModule,
        ReactiveFormsModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        NgApexchartsModule,
        FuseCardModule,
        EntrepriseRoutingModule
    ]
})
export class EntrepriseModule
{
}





