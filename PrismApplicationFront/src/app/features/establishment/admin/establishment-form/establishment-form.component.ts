import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EstablishmentService, Establishment } from '../../../../services/establishment.service';

@Component({
  selector: 'app-establishment-form',
  templateUrl: './establishment-form.component.html',
  styleUrl: './establishment-form.component.css'
})
export class EstablishmentFormComponent implements OnInit {
  isEdit = false;
  id!: number;
  error = '';
  success = false;
  saving = false;

  form: Establishment = {
    name: '',
    email: '',
    city: '',
    country: '',
    status: 'ACTIVE'
  };

  constructor(
    private service: EstablishmentService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam && idParam !== 'new') {
      this.id = Number(idParam);
      this.isEdit = true;
      this.service.getById(this.id).subscribe(e => (this.form = e));
    }
  }

  save() {
    this.saving = true;
    this.error = '';
    const obs = this.isEdit ? this.service.update(this.id, this.form) : this.service.create(this.form);

    obs.subscribe({
      next: () => {
        this.saving = false;
        this.router.navigate(['/admin', 'establishments']);
      },
      error: err => {
        this.saving = false;
        this.error = err.error?.message || 'An error occurred. Please try again.';
      }
    });
  }
}
