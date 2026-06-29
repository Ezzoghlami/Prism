import { NgModule } from '@angular/core';
import { BrowserModule, provideClientHydration } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideHttpClient, withFetch, withInterceptorsFromDi, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { CoursesModule } from './features/courses/courses.module';
import { ExamsModule } from './features/exams/exams.module';
import { StoreModule } from './features/store/store.module';
import { EventsModule } from './features/events/events.module';
import { EstablishmentModule } from './features/establishment/establishment.module';
import { HomeModule } from './features/home/home.module';
import { InternshipModule } from './features/internship/internship.module';

import { AuthInterceptor } from './services/auth.interceptor';

import { LoginComponent } from './pages/auth/login/login.component';
import { RegisterComponent } from './pages/auth/register/register.component';
import { ForgotPasswordComponent } from './pages/auth/forgot-password/forgot-password.component';
import { EditPasswordComponent } from './pages/auth/edit-password/edit-password.component';
import { VerifyEmailComponent } from './pages/auth/verify-email/verify-email.component';
import { FaceLoginComponent } from './pages/auth/face-login/face-login.component';
import { NotFoundComponent } from './pages/error/not-found/not-found.component';
import { SharedModule } from './shared.module';
import { OAuthRegisterComponent } from './pages/auth/oauth-register/oauth-register.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { OAuthCallbackComponent } from './pages/auth/oauth-callback-component/oauth-callback-component.component';
import { UserManagementModule } from './features/user-management/user-management.module';
import { RegisterEntrepriseComponent } from './pages/auth/register/register-entreprise.component';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    ForgotPasswordComponent,
    EditPasswordComponent,
    VerifyEmailComponent,
    FaceLoginComponent,
    NotFoundComponent,
    OAuthRegisterComponent,
    ProfileComponent,
    OAuthCallbackComponent,
    RegisterEntrepriseComponent
  ],

  imports: [
    BrowserModule,
    AppRoutingModule,
    SharedModule,
    FormsModule,
    ReactiveFormsModule,
    CoursesModule,
    ExamsModule,
    StoreModule,
    InternshipModule,
    EventsModule,
    EstablishmentModule,
    HomeModule,
    UserManagementModule,  
  ],

  providers: [
    provideClientHydration(),
    provideHttpClient(withInterceptorsFromDi(), withFetch()),
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    provideCharts(withDefaultRegisterables())
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }