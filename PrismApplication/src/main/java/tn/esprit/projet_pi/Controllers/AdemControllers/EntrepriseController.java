package tn.esprit.projet_pi.Controllers.AdemControllers;

import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.IEntrepriseServices;

import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.AdemRepositories.EntrepriseRepository;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/entreprise")
@AllArgsConstructor
public class EntrepriseController {

    private final EntrepriseRepository entrepriseRepository;
    private final IEntrepriseServices entrepriseServices;

    @PostMapping(value = "/addEntreprise", consumes = "multipart/form-data")
    public Entreprise addEntreprise(
            @RequestParam("nomE") String nomE,
            @RequestParam("emailE") String emailE,
            @RequestParam("telephoneE") String telephoneE,
            @RequestParam(value = "adresseE", required = false) String adresseE,
            @RequestParam(value = "secteurActiviteE", required = false) String secteurActiviteE,
            @RequestParam(value = "descriptionE", required = false) String descriptionE,
            @RequestParam("mdp") String mdp,
            @RequestParam(value = "statut", defaultValue = "PENDING") String statut,
            @RequestPart(value = "logo", required = false) MultipartFile logo,
            @RequestPart(value = "legalDoc", required = false) MultipartFile legalDoc
    ) {
        Entreprise entreprise = new Entreprise();
        entreprise.setNomE(nomE);
        entreprise.setEmailE(emailE);
        entreprise.setTelephoneE(telephoneE);
        entreprise.setAdresseE(adresseE);
        entreprise.setSecteurActiviteE(secteurActiviteE);
        entreprise.setDescriptionE(descriptionE);
        entreprise.setMdp(mdp);
        entreprise.setStatut(UserStatut.valueOf(statut));

        return entrepriseServices.addEntreprise(entreprise, logo, legalDoc);
    }

    @PutMapping("/updateEntreprise/{idEntreprise}")
    public Entreprise updateEntreprise(@RequestBody Entreprise entreprise, @PathVariable Long idEntreprise) {
        return entrepriseServices.updateEntreprise(entreprise, idEntreprise);
    }

    @GetMapping("/retrieveEntreprise/{idEntreprise}")
    public Entreprise retrieveEntreprise(@PathVariable("idEntreprise") Long idEntreprise) {
        return entrepriseServices.retrieveEntreprise(idEntreprise);
    }

    @DeleteMapping("/deleteEntreprise/{idEntreprise}")
    public void deleteEntreprise(@PathVariable("idEntreprise") Long idEntreprise) {
        entrepriseServices.deleteEntreprise(idEntreprise);
    }

    @GetMapping("/retrieveAllEntreprises")
    public List<Entreprise> retrieveAllEntreprises() {
        return entrepriseServices.retrieveAllEntreprises();

    }

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingEntreprises() {
        List<Entreprise> pending = entrepriseRepository.findByStatut(UserStatut.PENDING);
        return ResponseEntity.ok(pending);
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approveEntreprise(@PathVariable Long id) {
        return entrepriseRepository.findById(id).map(e -> {
            e.setStatut(UserStatut.ACTIVE);
            entrepriseRepository.save(e);
            return ResponseEntity.ok(Map.of("message", "Entreprise approved"));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<?> rejectEntreprise(@PathVariable Long id) {
        return entrepriseRepository.findById(id).map(e -> {
            e.setStatut(UserStatut.BLOCKED);
            entrepriseRepository.save(e);
            return ResponseEntity.ok(Map.of("message", "Entreprise rejected"));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/files")
    public ResponseEntity<?> uploadFiles(
            @PathVariable Long id,
            @RequestPart(value = "logo", required = false) MultipartFile logo,
            @RequestPart(value = "legalDoc", required = false) MultipartFile legalDoc
    ) {
        try {
            return ResponseEntity.ok(entrepriseServices.uploadFiles(id, logo, legalDoc));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}