import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';

import { FormulaireComponent } from './formulaire.component';

const routes: Routes = [
  { path: ':id', component: FormulaireComponent }
];

@NgModule({
  declarations: [FormulaireComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class FormulaireModule {}




