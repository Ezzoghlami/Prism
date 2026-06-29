import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { GradeService, Grade } from '../../../../services/grade.service';

@Component({
  selector: 'app-establishment-grade-config',
  templateUrl: './grade-config.component.html',
  styleUrl: './grade-config.component.css'
})
export class EstablishmentGradeConfigComponent implements OnInit {
  establishmentId!: number;
  grades: Grade[] = [];
  saving = false;
  successMsg = '';
  errorMsg = '';

  presets = [
    {
      name: 'Licence (3 years)',
      grades: ['1ère année', '2ème année', '3ème année']
    },
    {
      name: 'Master (2 years)',
      grades: ['1ère année Master', '2ème année Master']
    },
    {
      name: 'Ingénierie (5 years)',
      grades: ['1ère année', '2ème année', '3ème année', '4ème année', '5ème année']
    }
  ];

  constructor(
    private service: GradeService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.establishmentId = Number(this.route.snapshot.paramMap.get('id'));
    this.service.getByEstablishment(this.establishmentId).subscribe({
      next: data => (this.grades = data),
      error: () => (this.errorMsg = 'Failed to load grades.')
    });
  }

  addGrade() {
    this.grades.push({ name: '' });
  }

  removeGrade(i: number) {
    this.grades.splice(i, 1);
  }

  applyPreset(preset: { grades: string[] }) {
    this.grades = preset.grades.map(name => ({ name }));
  }

  save() {
    if (this.grades.some(g => !g.name.trim())) {
      this.errorMsg = 'All grades must have a name.';
      return;
    }
    this.saving = true;
    this.errorMsg = '';
    this.service.saveGrades(this.establishmentId, this.grades).subscribe({
      next: data => {
        this.grades = data;
        this.saving = false;
        this.successMsg = 'Grades saved successfully!';
      },
      error: () => {
        this.saving = false;
        this.errorMsg = 'Failed to save grades.';
      }
    });
  }
}
