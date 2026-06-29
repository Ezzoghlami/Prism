package tn.esprit.projet_pi.Controllers.AdemControllers;

import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;
import tn.esprit.projet_pi.Enums.AdemEnums.NiveauEtude;
import tn.esprit.projet_pi.Enums.AdemEnums.TypeStage;
import tn.esprit.projet_pi.Services.AdemServices.Implementations.ScrapingService;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.IStageServices;

import java.util.Arrays;
import java.util.List;
@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/stage")
@AllArgsConstructor
public class StageController {

    private final IStageServices stageServices;
    private final ScrapingService scrapingService;

    @PostMapping("/addStage")
    public ResponseEntity<?> addStage(@RequestBody Stage stage) {
        try {
            Stage saved = stageServices.addStage(stage);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Erreur: " + e.getMessage());
        }
    }
    @PutMapping("/updateStage/{idStageS}")
    public Stage updateEntreprise(@RequestBody Stage stage, @PathVariable Long idStageS) {
        return stageServices.updateStage(stage, idStageS);}
    @GetMapping("/retrieveStage/{idStageS}")
    public Stage retrieveStage(@PathVariable("idStageS") Long idStageS) {return stageServices.retrieveStage(idStageS);}
    @DeleteMapping("/deleteStage/{idStageS}")
    public void deleteStage(@PathVariable("idStageS") Long idStageS) {stageServices.deleteStage(idStageS);}
    @GetMapping("/retrieveAllStages")
    public List<Stage> retrieveAllStages() {
        return stageServices.retrieveAllStages();
    }

    @GetMapping("/byEntreprise/{idEntreprise}")
    public List<Stage> retrieveStagesByEntreprise(@PathVariable Long idEntreprise) {
        return stageServices.retrieveStagesByEntreprise(idEntreprise);
    }

    @GetMapping("/typesStage")
    public List<TypeStage> getTypesStage() {
        return Arrays.asList(TypeStage.values());
    }

    @GetMapping("/niveauxEtude")
    public List<NiveauEtude> getNiveauxEtude() {
        return Arrays.asList(NiveauEtude.values());
    }

    @GetMapping("/scraped")
    public List<Stage> getScrapedStages() {
        // Scrapes from LinkedIn, Option Carriere, and Keejob
        return scrapingService.scrapeExternalJobs("stage");
    }

}
