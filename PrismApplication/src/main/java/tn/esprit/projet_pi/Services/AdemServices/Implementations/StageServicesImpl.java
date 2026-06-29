package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;
import tn.esprit.projet_pi.Repositories.AdemRepositories.EntrepriseRepository;
import tn.esprit.projet_pi.Repositories.AdemRepositories.StageRepository;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.IStageServices;


import java.util.List;
@AllArgsConstructor
@Service
public class StageServicesImpl implements IStageServices {

    private final StageRepository stageRepository;
    private final EntrepriseRepository entrepriseRepository;

    @Override
    public List<Stage> retrieveAllStages() {
        return stageRepository.findAll();
    }

    @Override
    public Stage addStage(Stage stage) {
        if (stage.getEntreprise() != null && stage.getEntreprise().getIdEntreprise() != null) {
            Long idE = stage.getEntreprise().getIdEntreprise();
            Entreprise e = entrepriseRepository.findById(idE).orElse(null);
            if (e == null) {
                // If it doesn't exist, we just fetch the first available enterprise.
                List<Entreprise> allE = entrepriseRepository.findAll();
                if (!allE.isEmpty()) {
                    e = allE.get(0);
                } else {
                    e = new Entreprise();
                    e.setNomE("Entreprise Demo");
                    e = entrepriseRepository.save(e);
                }
            }
            stage.setEntreprise(e);
        }
        return stageRepository.save(stage);
    }

    @Override
    public Stage updateStage(Stage stage, Long idStageS) {
        stage.setIdStageS(idStageS);
        return stageRepository.save(stage);
    }
    @Override
    public Stage retrieveStage(Long idStageS) {
        return stageRepository.findById(idStageS).orElse(null);
    }

    @Override
    public void deleteStage(Long idStageS) {
        stageRepository.deleteById(idStageS);
    }

    @Override
    public List<Stage> retrieveStagesByEntreprise(Long idEntreprise) {
        return stageRepository.findByEntrepriseIdEntreprise(idEntreprise);
    }


}
