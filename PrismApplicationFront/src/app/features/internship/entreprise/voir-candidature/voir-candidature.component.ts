import { Component, OnDestroy, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CandidatureEntrepriseService } from '../../services/candidature-entreprise.service';

@Component({
    selector   : 'voir-candidature',
    templateUrl: './voir-candidature.component.html',
    styleUrls  : ['./voir-candidature.component.scss']
})
export class VoirCandidatureComponent implements OnInit, OnDestroy
{
    candidatureId: string | null = null;
    titreStage = '';
    statusS: string | null = null;

    cvPdfUrl = '';
    lettrePdfUrl = '';

    safeCvUrl: SafeResourceUrl | null = null;
    safeLettreUrl: SafeResourceUrl | null = null;

    loading = false;
    loadError: string | null = null;

    private _sub = new Subscription();

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private sanitizer: DomSanitizer,
        private candidatureEntrepriseService: CandidatureEntrepriseService
    )
    {
    }

    ngOnInit(): void
    {
        this._sub.add(
            this.route.paramMap.subscribe((params) => {
                this.candidatureId = params.get('id');
                this._loadDocumentsForCandidature(this.candidatureId);
            })
        );
    }

    ngOnDestroy(): void
    {
        this._sub.unsubscribe();
    }

    private _loadDocumentsForCandidature(id: string | null): void
    {
        this.cvPdfUrl = '';
        this.lettrePdfUrl = '';
        this.safeCvUrl = null;
        this.safeLettreUrl = null;
        this.loadError = null;

        if ( !id )
        {
            this.loadError = 'Candidature introuvable.';
            return;
        }

        const idNum = Number(id);
        if ( Number.isNaN(idNum) )
        {
            this.loadError = 'Identifiant de candidature invalide.';
            return;
        }

        this.loading = true;
        this._sub.add(
            this.candidatureEntrepriseService.getCandidatureDetail(idNum).subscribe({
                next: (detail: any) => {
                    this.titreStage = detail.titreStage ?? 'Stage';
                    this.statusS = detail.statusS || 'EN_ATTENTE';
                    this.cvPdfUrl = this._normalizeDocumentUrl(detail.cvs);
                    this.lettrePdfUrl = this._normalizeDocumentUrl(detail.lettreMotivS);
                    this.safeCvUrl = this.cvPdfUrl
                        ? this.sanitizer.bypassSecurityTrustResourceUrl(this.cvPdfUrl)
                        : null;
                    this.safeLettreUrl = this.lettrePdfUrl
                        ? this.sanitizer.bypassSecurityTrustResourceUrl(this.lettrePdfUrl)
                        : null;
                    this.loading = false;
                },
                error: () => {
                    this.loadError = 'Impossible de charger la candidature.';
                    this.loading = false;
                }
            })
        );
    }

    /**
     * Contenu DB : souvent data URL (readAsDataURL). Anciennes lignes peuvent avoir des marqueurs texte.
     */
    private _normalizeDocumentUrl(raw: string | null | undefined): string
    {
        if ( !raw?.trim() )
        {
            return '';
        }
        const placeholders = new Set([
            'pdf_fourni',
            'lettre_fournie',
            'test_url.pdf',
            'test_lettre.pdf'
        ]);
        if ( placeholders.has(raw.trim()) )
        {
            return '';
        }
        if ( raw.startsWith('data:') )
        {
            return raw;
        }
        if ( raw.startsWith('http://') || raw.startsWith('https://') )
        {
            return raw;
        }
        return `data:application/pdf;base64,${raw}`;
    }

    telecharger(url: string, fileName: string): void
    {
        if ( !url )
        {
            return;
        }
        if ( url.startsWith('data:') )
        {
            const comma = url.indexOf(',');
            if ( comma < 0 )
            {
                return;
            }
            const header = url.slice(0, comma);
            const dataPart = url.slice(comma + 1);
            const mimeMatch = header.match(/^data:([^;]+)/);
            const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
            const isBase64 = /;base64/i.test(header);
            let blob: Blob;
            if ( isBase64 )
            {
                const byteString = atob(dataPart);
                const ab = new ArrayBuffer(byteString.length);
                const ia = new Uint8Array(ab);
                for ( let i = 0; i < byteString.length; i++ )
                {
                    ia[i] = byteString.charCodeAt(i);
                }
                blob = new Blob([ab], { type: mime });
            }
            else
            {
                blob = new Blob([decodeURIComponent(dataPart)], { type: mime });
            }
            const objectUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = objectUrl;
            a.download = fileName;
            a.click();
            URL.revokeObjectURL(objectUrl);
            return;
        }

        fetch(url, { mode: 'cors' })
            .then((r) => r.blob())
            .then((blob) => {
                const objectUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = objectUrl;
                a.download = fileName;
                a.click();
                URL.revokeObjectURL(objectUrl);
            })
            .catch(() => {
                window.open(url, '_blank', 'noopener,noreferrer');
            });
    }

accepter(): void
    {
        if (!this.candidatureId) return;

        const id = Number(this.candidatureId);

        this.candidatureEntrepriseService.accepterCandidature(id).subscribe({
            next: () => {
                alert(' Candidature acceptée');
                this.statusS = 'ACCEPTEE';
                this.router.navigate(['/company/internship/gestion']);
            },
            error: () => {
                alert(' Erreur lors de l’acceptation');
            }
        });
    }


    refuser(): void
    {
        if (!this.candidatureId) return;

        const id = Number(this.candidatureId);

        this.candidatureEntrepriseService.refuserCandidature(id).subscribe({
            next: () => {
                alert(' Candidature refusée');
                this.statusS = 'REFUSEE';
                this.router.navigate(['/company/internship/gestion']);
            },
            error: () => {
                alert('Erreur lors du refus');
            }
        });
    }

   
    retourListe(): void
    {
        this.router.navigate(['/company/internship/gestion']);
    }

}






