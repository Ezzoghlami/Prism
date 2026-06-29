import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { BaseChartDirective } from 'ng2-charts';

import { InternshipStudentComponent } from './student/internship.component';
import { InternshipProfComponent } from './prof/prof.component';
import { InternshipAdminComponent } from './admin/admin.component';

import { CardsComponent } from './cards/cards.component';
import { AnalyticsComponent } from './dashboards/analytics/analytics.component';
import { ListeDemandesComponent } from './enseignant/liste-demandes/liste-demandes.component';
import { VoirDemandeComponent } from './enseignant/voir-demande/voir-demande.component';
import { LancerStageComponent } from './entreprise/lancer-stage/lancer-stage.component';
import { GestionCandidaturesComponent } from './entreprise/gestion-candidatures/gestion-candidatures.component';
import { VoirCandidatureComponent } from './entreprise/voir-candidature/voir-candidature.component';
import { DashboardEntrepriseComponent } from './entreprise/dashboard-entreprise/dashboard-entreprise.component';
import { ListeStagesComponent } from './entreprise/liste-stages/liste-stages.component';
import { ExaminerCvComponent } from './examiner-cv/examiner-cv.component';
import { FormulaireComponent } from './formulaire/formulaire.component';
import { FormulaireEncadrantComponent } from './formulaire-encadrant/formulaire-encadrant.component';
import { TableInternshipComponent } from './table/table.component';
import { ListeStagesAdminComponent } from './admin/liste-stages-admin.component';
import { ListeEntreprisesAdminComponent } from './admin/liste-entreprises-admin.component';
import { AIRecommendationComponent } from './ai-recommendation/ai-recommendation.component';
import { DashboardComponent as EnseignantDashboardComponent } from './enseignant/dashboard/dashboard.component';


@NgModule({
  declarations: [
    InternshipStudentComponent,
    InternshipProfComponent,
    InternshipAdminComponent,
    CardsComponent,
    AnalyticsComponent,
    ListeDemandesComponent,
    VoirDemandeComponent,
    LancerStageComponent,
    GestionCandidaturesComponent,
    VoirCandidatureComponent,
    DashboardEntrepriseComponent,
    ListeStagesComponent,
    ExaminerCvComponent,
    FormulaireComponent,
    FormulaireEncadrantComponent,
    TableInternshipComponent,
    AIRecommendationComponent,
    ListeStagesAdminComponent,
    ListeEntreprisesAdminComponent,
    EnseignantDashboardComponent

  ],
  imports: [
    SharedModule,
    BaseChartDirective
  ],
  exports: [
    InternshipStudentComponent,
    InternshipProfComponent,
    InternshipAdminComponent,
    CardsComponent,
    AnalyticsComponent,
    ListeDemandesComponent,
    VoirDemandeComponent,
    LancerStageComponent,
    GestionCandidaturesComponent,
    VoirCandidatureComponent,
    DashboardEntrepriseComponent,
    ListeStagesComponent,
    ExaminerCvComponent,
    FormulaireComponent,
    FormulaireEncadrantComponent,
    TableInternshipComponent,
    AIRecommendationComponent,
    ListeStagesAdminComponent,
    ListeEntreprisesAdminComponent,
    EnseignantDashboardComponent,
    BaseChartDirective
  ]
})
export class InternshipModule { }
