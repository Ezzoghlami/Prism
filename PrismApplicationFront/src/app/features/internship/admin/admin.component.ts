import { Component } from '@angular/core';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-internship-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class InternshipAdminComponent {
  role: string | null = null;

  constructor(private authService: AuthService) {
    this.role = this.authService.getNormalizedRole();
  }
}





