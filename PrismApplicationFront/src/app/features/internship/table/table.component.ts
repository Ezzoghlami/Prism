import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { StageService } from '../services/stage.service';
import { UserService } from '../../../services/user.service';
import { filter, take } from 'rxjs/operators';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-table',
  templateUrl: './table.component.html',
  styleUrls: ['./table.component.scss']
})
export class TableInternshipComponent implements OnInit {

  // 🔹 tableau des candidatures
  candidatures: any[] = [];
  candidaturesFiltrees: any[] = [];
  searchEntreprise: string = '';

  constructor(
    private stageService: StageService, 
    private router: Router,
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadCandidatures();
  }

  loadCandidatures(): void {
    const userId = this.authService.getCurrentUserNumericId();
    if (userId) {
      this.stageService.getCandidaturesEtudiant(userId).subscribe({
        next: (data: any) => {
          this.candidatures = data;
          this.filtrerCandidatures();
        },
        error: (err) => console.error('Erreur chargement candidatures:', err)
      });
    } else {
      console.warn("Utilisateur non authentifié ou ID introuvable.");
    }
  }

  onSearchChange(event: any): void {
    this.searchEntreprise = event.target.value;
    this.filtrerCandidatures();
  }

  filtrerCandidatures(): void {
    this.candidaturesFiltrees = this.candidatures.filter(c => {
      return this.searchEntreprise 
        ? c.nomEntreprise?.toLowerCase().includes(this.searchEntreprise.toLowerCase()) 
        : true;
    });
  }

  getStatusClass(status: string) {
    return {
      'active': status === 'ACCEPTEE',
      'pending': status === 'EN_ATTENTE',
      'cancel': status === 'REFUSEE'
    };
  }

  getProfIconColor(statusProf: string | null) {
    if (statusProf === 'ACCEPTEE') return 'text-green-500';
    if (statusProf === 'REFUSEE') return 'text-red-500';
    if (!statusProf || statusProf === 'NON_DEMANDE') return 'text-slate-400'; 
    return 'text-yellow-500'; // EN_ATTENTE
  }

  onUserClick(candidature: any): void {
    if (candidature.statusProf === 'ACCEPTEE') {
      alert("Demande d'encadrement déjà acceptée par un enseignant.");
      return;
    }
    if (candidature.statusProf === 'EN_ATTENTE') {
       alert("Demande d'encadrement déjà envoyée, en attente d'une réponse.");
       return;
    }
    this.router.navigate(['/student/internship/formulaire-encadrant'], { queryParams: { candidatureId: candidature.idCanS } });
  }
}





