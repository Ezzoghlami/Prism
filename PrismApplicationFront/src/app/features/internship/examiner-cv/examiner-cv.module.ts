import { NgModule } from '@angular/core';
import { Route, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseCardModule } from '@fuse/components/card';
import { SharedModule } from '../../../shared.module';
import { ExaminerCvComponent } from './examiner-cv.component';

const examinerCvRoutes: Route[] = [
    {
        path     : '',
        component: ExaminerCvComponent
    }
];

@NgModule({
    declarations: [
        ExaminerCvComponent
    ],
    imports     : [
        RouterModule.forChild(examinerCvRoutes),
        MatButtonModule,
        MatIconModule,
        MatProgressBarModule,
        MatProgressSpinnerModule,
        MatTableModule,
        MatTooltipModule,
        FuseCardModule,
        SharedModule
    ]
})
export class ExaminerCvModule
{
}




