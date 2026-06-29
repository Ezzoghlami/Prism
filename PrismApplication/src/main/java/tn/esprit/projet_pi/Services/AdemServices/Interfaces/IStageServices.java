package tn.esprit.projet_pi.Services.AdemServices.Interfaces;




import tn.esprit.projet_pi.Entities.AdemEntities.Stage;

import java.util.List;

public interface IStageServices {

    List<Stage> retrieveAllStages();
    Stage addStage(Stage stage);
    Stage updateStage(Stage stage, Long idStageS);
    Stage retrieveStage(Long idStageS);
    void deleteStage(Long idStageS);
    List<Stage> retrieveStagesByEntreprise(Long idEntreprise);
}
