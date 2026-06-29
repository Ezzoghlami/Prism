import { Component } from '@angular/core';

@Component({
  selector: 'app-liste-entreprises-admin',
  template: `
    <div class="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div class="p-8 bg-slate-50 rounded-[2.5rem] text-slate-300 mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-16 h-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
        </svg>
      </div>
      <h2 class="text-3xl font-extrabold text-slate-900 tracking-tight italic">Liste des Entreprises</h2>
      <p class="text-slate-500 mt-2 font-medium italic max-w-md">
        Cette section est actuellement vide. La gestion des comptes entreprises sera disponible ici prochainement.
      </p>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class ListeEntreprisesAdminComponent {}
