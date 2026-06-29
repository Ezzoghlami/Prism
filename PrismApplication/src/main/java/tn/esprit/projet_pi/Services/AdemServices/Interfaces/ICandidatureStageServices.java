package tn.esprit.projet_pi.Services.AdemServices.Interfaces;


import tn.esprit.projet_pi.DTO.AdemDTO.CandidatureDetailDTO;
import tn.esprit.projet_pi.DTO.AdemDTO.CandidatureEntrepriseListDTO;
import tn.esprit.projet_pi.Entities.AdemEntities.CandidatureStage;

import java.util.List;
import java.util.Optional;

public interface ICandidatureStageServices {

    List<CandidatureStage> retrieveAllCandidatures();

    List<CandidatureEntrepriseListDTO> retrieveCandidaturesByEntreprise(Long idEntreprise);

    Optional<CandidatureDetailDTO> retrieveCandidatureDetail(Long idCanS);

    CandidatureStage addCandidature(CandidatureStage candidatureStage, Long idStageS);
    CandidatureStage updateCandidature(CandidatureStage candidatureStage, Long idCanS);
    CandidatureStage retrieveCandidature(Long idCanS);
    void deleteCandidature(Long idCanS);
    void accepterCandidature(Long id);
    void refuserCandidature(Long id);

}
