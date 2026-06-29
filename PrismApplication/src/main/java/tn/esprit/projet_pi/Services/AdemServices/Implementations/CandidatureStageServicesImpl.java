package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.AdemDTO.CandidatureDetailDTO;
import tn.esprit.projet_pi.DTO.AdemDTO.CandidatureEntrepriseListDTO;
import tn.esprit.projet_pi.Entities.AdemEntities.CandidatureStage;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;
import tn.esprit.projet_pi.Repositories.AdemRepositories.CandidatureStageRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.StageRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.ICandidatureStageServices;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@AllArgsConstructor
@Service
public class CandidatureStageServicesImpl implements ICandidatureStageServices {

    private final CandidatureStageRepository candidatureStageRepository;
    private final StageRepository stageRepository;
    private final UserRepository userRepository;

    @Override
    public List<CandidatureStage> retrieveAllCandidatures() {
        return candidatureStageRepository.findAll();
    }

    @Override
    public List<CandidatureEntrepriseListDTO> retrieveCandidaturesByEntreprise(Long idEntreprise) {
        return candidatureStageRepository.findAllByEntrepriseId(idEntreprise).stream()
                .map(c -> new CandidatureEntrepriseListDTO(
                        c.getIdCanS(),
                        c.getDateCanS(),
                        c.getStage() != null ? c.getStage().getTitreS() : null,
                        c.getStatusS()))
                .collect(Collectors.toList());
    }

    @Override
    public Optional<CandidatureDetailDTO> retrieveCandidatureDetail(Long idCanS) {
        return candidatureStageRepository.findByIdWithStage(idCanS)
                .map(c -> {
                    CandidatureDetailDTO dto = new CandidatureDetailDTO();
                    dto.setIdCanS(c.getIdCanS());
                    if (c.getStage() != null) {
                        dto.setTitreStage(c.getStage().getTitreS());
                    }
                    dto.setDateCanS(c.getDateCanS());
                    dto.setStatusS(c.getStatusS());
                    dto.setStatusProf(c.getStatusProf());
                    dto.setCvs(c.getCvs());
                    dto.setLettreMotivS(c.getLettreMotivS());
                    return dto;
                });
    }

    @Override
    public CandidatureStage addCandidature(CandidatureStage candidatureStage, Long idStageS) {
        Stage stage = stageRepository.findById(idStageS).orElse(null);
        if (stage != null) {
            candidatureStage.setStage(stage);
        }

        // Lien explicite avec l'étudiant s'il est fourni via son ID
        if (candidatureStage.getEtudiant() != null && candidatureStage.getEtudiant().getId() != null) {
            User etudiant = userRepository.findById(candidatureStage.getEtudiant().getId()).orElse(null);
            if (etudiant != null) {
                // Validation nom et prénom (using transient fields from entity)
                String officialNom = etudiant.getNom() != null ? etudiant.getNom().trim() : "";
                String officialPrenom = etudiant.getPrenom() != null ? etudiant.getPrenom().trim() : "";
                String inputNom = candidatureStage.getNom() != null ? candidatureStage.getNom().trim() : "";
                String inputPrenom = candidatureStage.getPrenom() != null ? candidatureStage.getPrenom().trim() : "";

                if (!officialNom.equalsIgnoreCase(inputNom) || !officialPrenom.equalsIgnoreCase(inputPrenom)) {
                    throw new RuntimeException("Le nom ou le prénom saisi ne correspond pas aux informations officielles.");
                }
                candidatureStage.setEtudiant(etudiant);
            }
        }
        candidatureStage.setStatusS(StatusS.EN_ATTENTE);

        // Le statusProf reste null par défaut pour éviter les erreurs de taille de colonne (500)
        // et permettre l'affichage gris dans le tableau.
        candidatureStage.setStatusProf(null);

        if (candidatureStage.getDateCanS() == null) {
            candidatureStage.setDateCanS(new java.util.Date());
        }
        return candidatureStageRepository.save(candidatureStage);
    }

    @Override
    public CandidatureStage updateCandidature(CandidatureStage candidatureStage, Long idCanS) {
        candidatureStage.setIdCanS(idCanS);
        return candidatureStageRepository.save(candidatureStage);
    }

    @Override
    public CandidatureStage retrieveCandidature(Long idCanS) {
        return candidatureStageRepository.findById(idCanS).orElse(null);
    }

    @Override
    public void deleteCandidature(Long idCanS) {
        candidatureStageRepository.deleteById(idCanS);
    }

    @Override
    public void accepterCandidature(Long id) {
        CandidatureStage c = candidatureStageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Candidature introuvable"));
        c.setStatusS(StatusS.ACCEPTEE);
        candidatureStageRepository.save(c);
    }

    @Override
    public void refuserCandidature(Long id) {
        CandidatureStage c = candidatureStageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Candidature introuvable"));

        c.setStatusS(StatusS.REFUSEE);
        candidatureStageRepository.save(c);
    }
}
