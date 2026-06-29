import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EnseignantLayoutComponent } from './enseignant-layout.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ListeDemandesComponent } from './liste-demandes/liste-demandes.component';
import { VoirDemandeComponent } from './voir-demande/voir-demande.component';

const routes: Routes = [
    {
        path: '',
        component: EnseignantLayoutComponent,
        children: [
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            { path: 'dashboard', component: DashboardComponent },
            { path: 'demandes', component: ListeDemandesComponent },
            { path: 'demande/:id', component: VoirDemandeComponent }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class EnseignantRoutingModule { }




