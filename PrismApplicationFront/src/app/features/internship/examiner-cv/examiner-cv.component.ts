import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

@Component({
    selector       : 'examiner-cv',
    templateUrl    : './examiner-cv.component.html',
    encapsulation  : ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExaminerCvComponent
{
    selectedFile: File | null = null;
    isAnalyzing: boolean = false;
    analysisResult: any = null;
    errorMessage: string | null = null;

    constructor(
        private _changeDetectorRef: ChangeDetectorRef,
        private _httpClient: HttpClient
    )
    {
    }

    onFileSelected(event: any): void
    {
        const file = event.target.files[0];
        if (file && file.type === 'application/pdf') {
            this.selectedFile = file;
            this.errorMessage = null;
        } else {
            this.selectedFile = null;
            this.errorMessage = 'Veuillez sélectionner un fichier PDF valide.';
        }
        this._changeDetectorRef.markForCheck();
    }

    analyze(): void
    {
        if (!this.selectedFile) return;

        this.isAnalyzing = true;
        this.analysisResult = null;
        this.errorMessage = null;
        this._changeDetectorRef.markForCheck();

        const formData = new FormData();
        formData.append('file', this.selectedFile);

        this._httpClient.post(`${environment.apiBaseUrl}/cv/analyze`, formData)
            .pipe(
                finalize(() => {
                    this.isAnalyzing = false;
                    this._changeDetectorRef.markForCheck();
                })
            )
            .subscribe({
                next: (result) => {
                    this.analysisResult = result;
                    this._changeDetectorRef.markForCheck();
                },
                error: (error) => {
                    this.errorMessage = typeof error.error === 'string' ? error.error : 'Une erreur est survenue lors de l\'analyse du CV. Veuillez réessayer.';
                    console.error('Analysis error:', error);
                    this._changeDetectorRef.markForCheck();
                }
            });
    }

    getScoreColor(score: number): string {
        if (score >= 80) return '#10b981'; // green
        if (score >= 50) return '#f59e0b'; // amber
        return '#ef4444'; // red
    }

    filterIssues(issues: any[], type: 'fault' | 'optimization'): any[] {
        if (!issues) return [];
        if (type === 'fault') {
            return issues.filter(i => i.type === 'Grammaire' || i.type === 'Orthographe' || i.type === 'Grammar' || i.type === 'Spelling');
        }
        return issues.filter(i => i.type !== 'Grammaire' && i.type !== 'Orthographe' && i.type !== 'Grammar' && i.type !== 'Spelling');
    }

    getSuggestionLines(): string[] {
        if (!this.analysisResult?.aiSuggestions) return [];
        return this.analysisResult.aiSuggestions
            .split('\n')
            .map((line: string) => line.trim())
            .filter((line: string) => line.length > 0 && !line.startsWith('🚀'))
            .map((line: string) => this.translateAiTipLine(line));
    }

    getTranslatedIssueType(type: string): string {
        if (!type) return '';
        const normalizedType = type.trim().toLowerCase();

        const typeMap: Record<string, string> = {
            'grammaire': 'Grammar',
            'orthographe': 'Spelling'
        };

        return typeMap[normalizedType] ?? type;
    }

    getTranslatedIssueMessage(message: string): string {
        if (!message) return '';

        const exactMessageMap: Record<string, string> = {
            "Les deux-points sont précédés d'une espace insécable.": 'A non-breaking space is required before colons.',
            'Faute de frappe possible trouvée.': 'Possible typo found.',
            "Le trait d’union est employé sans espaces pour former des mots, alors que le tiret est encadré par des espaces et placé entre deux mots distincts.":
                'The hyphen is used without spaces to form words, while the dash is surrounded by spaces and placed between two distinct words.'
        };

        if (exactMessageMap[message]) {
            return exactMessageMap[message];
        }

        return message
            .replace(/Les deux-points sont précédés d'une espace insécable\./gi, 'A non-breaking space is required before colons.')
            .replace(/Faute de frappe possible trouvée\./gi, 'Possible typo found.')
            .replace(/Erreur grammaticale possible trouvée\./gi, 'Possible grammar issue found.')
            .replace(/Mauvaise ponctuation détectée\./gi, 'Incorrect punctuation detected.')
            .replace(/Le trait d[’']union est employé sans espaces pour former des mots, alors que le tiret est encadré par des espaces et placé entre deux mots distincts\./gi, 'The hyphen is used without spaces to form words, while the dash is surrounded by spaces and placed between two distinct words.');
    }

    getTranslatedIssueSuggestion(suggestion: string): string {
        if (!suggestion) return '';

        return suggestion
            .replace(/Nom\s*:/gi, 'Name:')
            .replace(/Email\s*:/gi, 'Email:')
            .replace(/Téléphone/gi, 'Phone')
            .replace(/Profil/gi, 'Profile');
    }

    private translateAiTipLine(line: string): string {
        const exactTranslations: Record<string, string> = {
            "Aucun numéro de téléphone détecté. Ajoutez un numéro mobile accessible pour maximiser vos chances de rappel.":
                "No phone number detected. Add a reachable mobile number to maximize your callback chances.",
            "Lien LinkedIn absent : 87% des recruteurs vérifient votre profil LinkedIn avant l'entretien — incluez l'URL complète de votre profil.":
                "LinkedIn link missing: 87% of recruiters review your LinkedIn profile before the interview - include your full profile URL.",
            "Le titre générique 'Curriculum Vitae' est obsolète. Remplacez-le par votre nom complet suivi du poste visé, par exemple : 'Mohamed Ben Ali — Développeur Full Stack Java/Angular'.":
                "The generic title 'Curriculum Vitae' is outdated. Replace it with your full name followed by your target role, for example: 'Mohamed Ben Ali - Full Stack Java/Angular Developer'."
        };

        if (exactTranslations[line]) {
            return exactTranslations[line];
        }

        return line
            .replace(/Aucun numéro de téléphone détecté/gi, 'No phone number detected')
            .replace(/Ajoutez un numéro mobile accessible pour maximiser vos chances de rappel/gi, 'Add a reachable mobile number to maximize your callback chances')
            .replace(/Lien LinkedIn absent/gi, 'LinkedIn link missing')
            .replace(/des recruteurs vérifient votre profil LinkedIn avant l'entretien/gi, 'of recruiters review your LinkedIn profile before the interview')
            .replace(/incluez l'URL complète de votre profil/gi, 'include your full profile URL')
            .replace(/Le titre générique/gi, 'The generic title')
            .replace(/est obsolète/gi, 'is outdated')
            .replace(/Remplacez-le par votre nom complet suivi du poste visé/gi, 'Replace it with your full name followed by your target role')
            .replace(/Vos descriptions de missions manquent de chiffres concrets/gi, 'Your mission descriptions lack concrete numbers')
            .replace(/Les recruteurs sont sensibles aux résultats mesurables/gi, 'Recruiters care about measurable results');
    }
}





