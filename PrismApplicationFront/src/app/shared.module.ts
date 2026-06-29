import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { SidebarComponent } from './components/sidebar/sidebar.component';
import { CartComponent } from './components/cart/cart.component';
import { SupportFormComponent } from './components/support-form/support-form.component';
import { StatsOverviewComponent } from './components/stats-overview/stats-overview.component';
import { SearchBarComponent } from './components/search-bar/search-bar.component';
import { TableComponent } from './components/table/table.component';
import { TranslatePipe } from './pipes/translate.pipe';
import { BackendAssetUrlPipe } from './pipes/backend-asset-url.pipe';
import { SafeDatePipe } from './pipes/safe-date.pipe';

@NgModule({
  declarations: [
    SidebarComponent,
    CartComponent,
    SupportFormComponent,
    StatsOverviewComponent,
    SearchBarComponent,
    TableComponent,
    TranslatePipe,
    BackendAssetUrlPipe,
    SafeDatePipe,
  ],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule
  ],
  exports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    SidebarComponent,
    CartComponent,
    SupportFormComponent,
    StatsOverviewComponent,
    SearchBarComponent,
    TableComponent,
    TranslatePipe,
    BackendAssetUrlPipe,
    SafeDatePipe,
  ]
})
export class SharedModule { }
