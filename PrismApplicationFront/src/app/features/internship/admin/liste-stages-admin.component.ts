import { Component } from '@angular/core';

@Component({
  selector: 'app-liste-stages-admin',
  template: `
    <div class="px-6 pt-12 pb-24 bg-slate-50/50 min-h-screen">
        <div class="max-w-7xl mx-auto mb-12">
            <div class="flex items-center gap-3 text-slate-400 text-[10px] font-extrabold uppercase tracking-widest mb-4 italic">
                <span>Interface Administration</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
                <span class="text-indigo-600">Liste des Stages</span>
            </div>
            
            <h1 class="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight italic">
                Toutes les Offres de Stages
            </h1>
            
            <p class="text-slate-500 mt-2 font-medium italic">
                Vue d'ensemble de l'intégralité du catalogue des stages disponibles sur la plateforme.
            </p>
        </div>

        <div class="max-w-7xl mx-auto">
            <cards [internalOnly]="true" [hideApply]="true" [simpleFilter]="true"></cards>
        </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
  `]
})
export class ListeStagesAdminComponent { }
