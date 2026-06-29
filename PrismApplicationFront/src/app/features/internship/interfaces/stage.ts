import { Entreprise } from './entreprise';
import { CandidatureStage } from './candidature-stage';

export interface Stage {
  idStageS?: number;
  titreS?: string;
  descriptionS?: string;
  /** Backend : ISO string ou timestamp (Jackson / Date). */
  dateDS?: string | number;
  dateFS?: string | number;
  dureeS?: number | string;
  lieuS?: string;
  typeStage?: string;
  niveauEtudeS?: string;
  compRequisS?: string;
  source?: string;

  entreprise?: Entreprise;

  candidatureStages?: CandidatureStage[];
  _flipped?: boolean;
}




