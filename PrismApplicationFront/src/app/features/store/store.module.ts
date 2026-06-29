import { NgModule } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { StoreStudentComponent } from './student/store.component';
import { StorePurchasesStudentComponent } from './student/store-purchases.component';
import { StoreOrderPlacedStudentComponent } from './student/store-order-placed.component';
import { StoreStripeReturnComponent } from './student/store-stripe-return.component';
import { StoreProfComponent } from './prof/prof.component';
import { StoreAdminComponent } from './admin/admin.component';
import { AdminStoreDashboardComponent } from './admin/dashboard/admin-store-dashboard.component';
import { AdminStoreCategoriesComponent } from './admin/categories/admin-store-categories.component';
import { AdminStoreProductsComponent } from './admin/products/admin-store-products.component';
import { AdminStoreOrdersComponent } from './admin/orders/admin-store-orders.component';
import { AdminStoreInvoiceSettingsComponent } from './admin/invoice-settings/admin-store-invoice-settings.component';
import { AdminStoreExternalProductsComponent } from './admin/external-products/admin-store-external-products.component';
import { ProfTrainingsComponent } from './prof/prof-trainings.component';
import { ProfTrainingDashboardComponent } from './prof/prof-training-dashboard.component';
import { AdminStoreTrainingApprovalsComponent } from './admin/training-approvals/admin-store-training-approvals.component';

@NgModule({
  declarations: [
    StoreStudentComponent,
    StorePurchasesStudentComponent,
    StoreOrderPlacedStudentComponent,
    StoreStripeReturnComponent,
    StoreProfComponent,
    ProfTrainingsComponent,
    ProfTrainingDashboardComponent,
    StoreAdminComponent,
    AdminStoreDashboardComponent,
    AdminStoreCategoriesComponent,
    AdminStoreProductsComponent,
    AdminStoreOrdersComponent,
    AdminStoreInvoiceSettingsComponent,
    AdminStoreExternalProductsComponent,
    AdminStoreTrainingApprovalsComponent
  ],
  imports: [
    SharedModule
  ],
  exports: [
    StoreStudentComponent,
    StorePurchasesStudentComponent,
    StoreOrderPlacedStudentComponent,
    StoreStripeReturnComponent,
    StoreProfComponent,
    ProfTrainingsComponent,
    ProfTrainingDashboardComponent,
    StoreAdminComponent,
    AdminStoreDashboardComponent,
    AdminStoreCategoriesComponent,
    AdminStoreProductsComponent,
    AdminStoreOrdersComponent,
    AdminStoreInvoiceSettingsComponent,
    AdminStoreExternalProductsComponent,
    AdminStoreTrainingApprovalsComponent
  ]
})
export class StoreModule { }
