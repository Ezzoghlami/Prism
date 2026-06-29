import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EntrepriseLayoutComponent } from './entreprise-layout.component';
import { GestionCandidaturesComponent } from './gestion-candidatures/gestion-candidatures.component';
import { LancerStageComponent } from './lancer-stage/lancer-stage.component';
import { ListeStagesComponent } from './liste-stages/liste-stages.component';
import { VoirCandidatureComponent } from './voir-candidature/voir-candidature.component';
import { DashboardEntrepriseComponent } from './dashboard-entreprise/dashboard-entreprise.component';

const routes: Routes = [
    {
        path     : '',
        component: EntrepriseLayoutComponent,
        children : [
            {
                path      : '',
                redirectTo: 'dashboard',
                pathMatch : 'full'
            },
            {
                path     : 'dashboard',
                component: DashboardEntrepriseComponent
            },
            {
                path     : 'liste-stages',
                component: ListeStagesComponent
            },
            {
                path     : 'lancer-stage',
                component: LancerStageComponent
            },
            {
                path     : 'gestion-candidatures',
                component: GestionCandidaturesComponent
            },
            {
                path     : 'candidature/:id',
                component: VoirCandidatureComponent
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class EntrepriseRoutingModule
{
}





