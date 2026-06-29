import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { EstablishmentService, Establishment } from '../../../services/establishment.service';
import { DepartmentService, Department } from '../../../services/department.service';





@Component({
    selector     : 'ai-recommendation',
    templateUrl  : './ai-recommendation.component.html',
    encapsulation: ViewEncapsulation.None
})
export class AIRecommendationComponent implements OnInit {
    aiForm!: FormGroup;

    loading: boolean = false;
    recommendations: any[] = [];
    establishments: Establishment[] = [];
    departments: Department[] = [];


    /**
     * Constructor
     */
    constructor(
        private _formBuilder: FormBuilder,
        private _httpClient: HttpClient,
        private _establishmentService: EstablishmentService,
        private _departmentService: DepartmentService
    ) {}


    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        // Initialize the form
        this.aiForm = this._formBuilder.group({
            filiere           : ['', Validators.required],
            specialite        : ['', Validators.required],
            niveau_etude      : ['Ingenieur', Validators.required],
            annee_univ        : [5, Validators.required],
            competences_prog  : [['Java', 'Spring Boot', 'Angular'], Validators.required],
            experiences_projets: ['Projet de fin d\'études', Validators.required],
            certifications    : [false],
            stages_precedents : [false],
            domain_recherche  : ['Développement Web', Validators.required]
        });

        // Load Establishments
        this._establishmentService.getAll().subscribe((data: Establishment[]) => {

            this.establishments = data;
        });

        // Load Departments when Establishment changes
        this.aiForm.get('filiere')?.valueChanges.subscribe(establishmentId => {
            if (establishmentId) {
                this._departmentService.getByEstablishment(Number(establishmentId)).subscribe((data: Department[]) => {

                    this.departments = data;
                    this.aiForm.get('specialite')?.setValue('');
                });
            } else {
                this.departments = [];
            }
        });
    }


    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get Recommendations from AI Backend
     */
    getRecommendations(): void {
        this.aiForm.markAllAsTouched();

        if (this.aiForm.invalid) {
            return;
        }

        this.loading = true;
        this.recommendations = [];

        const studentProfile = { ...this.aiForm.value };
        
        // Resolve establishment name instead of ID
        const selectedEst = this.establishments.find(e => e.id == studentProfile.filiere);
        if (selectedEst) {
            studentProfile.filiere = selectedEst.name;
        }

        
        // Convert the multiple select array into a comma-separated string for the AI backend
        if (Array.isArray(studentProfile.competences_prog)) {
            studentProfile.competences_prog = studentProfile.competences_prog.join(', ');
        }

        this._httpClient.post<any[]>(`${environment.apiBaseUrl}/api/stages/ai-recommend`, studentProfile)
            .subscribe({
                next: (results) => {
                    this.recommendations = results;
                    this.loading = false;
                },
                error: (err) => {
                    console.error('AI Recommendation failed', err);
                    this.loading = false;
                    // Handle error (could show a toast)
                }
            });
    }

    /**
     * Reset the form to search again
     */
    resetForm(): void {
        this.recommendations = [];
        this.aiForm.reset({
            filiere: 'Informatique',
            specialite: 'Génie Logiciel',
            niveau_etude: 'Ingenieur',
            annee_univ: 5,
            competences_prog: ['Java', 'Spring Boot', 'Angular'],
            experiences_projets: 'Projet de fin d\'études',
            domain_recherche: 'Développement Web',
            certifications: false,
            stages_precedents: false
        });
    }
}
