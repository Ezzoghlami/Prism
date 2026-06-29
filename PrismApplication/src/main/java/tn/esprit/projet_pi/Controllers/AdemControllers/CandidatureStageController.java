package tn.esprit.projet_pi.Controllers.AdemControllers;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.AdemDTO.CandidatureDetailDTO;
import tn.esprit.projet_pi.DTO.AdemDTO.CandidatureEntrepriseListDTO;
import tn.esprit.projet_pi.DTO.AdemDTO.UploadedFileResponse;
import tn.esprit.projet_pi.Entities.AdemEntities.CandidatureStage;
import tn.esprit.projet_pi.Repositories.AdemRepositories.CandidatureStageRepository;
import tn.esprit.projet_pi.Services.AdemServices.Implementations.CandidatureFileStorageService;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.ICandidatureStageServices;


import java.io.IOException;
import java.util.List;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/candidature")
@AllArgsConstructor
public class CandidatureStageController {

    private final ICandidatureStageServices candidatureStageServices;
    private final CandidatureFileStorageService candidatureFileStorageService;
    private final CandidatureStageRepository candidatureStageRepository;

    @PostMapping(value = "/upload-document", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UploadedFileResponse> uploadDocument(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest request) {
        try {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            String storedName = candidatureFileStorageService.store(file);
            String url = buildPublicFileUrl(request, storedName);
            return ResponseEntity.ok(new UploadedFileResponse(url));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().build();
        } catch (IOException ex) {
            return ResponseEntity.internalServerError().build();
        }
    }

    private static String buildPublicFileUrl(HttpServletRequest request, String storedName) {
        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();
        String ctx = request.getContextPath() != null ? request.getContextPath() : "";

        StringBuilder base = new StringBuilder();
        base.append(scheme).append("://").append(host);
        if (("http".equals(scheme) && port != 80) || ("https".equals(scheme) && port != 443)) {
            base.append(':').append(port);
        }
        base.append(ctx);
        return base + "/files/candidatures/" + storedName;
    }

    @PostMapping("/addCandidature/{idStageS}")
    public CandidatureStage addCandidature(@RequestBody CandidatureStage candidatureStage,
            @PathVariable("idStageS") Long idStageS) {
        return candidatureStageServices.addCandidature(candidatureStage, idStageS);
    }

    @PutMapping("/updateCandidature/{idCanS}")
    public CandidatureStage updateCandidature(@RequestBody CandidatureStage candidatureStage,
            @PathVariable Long idCanS) {
        return candidatureStageServices.updateCandidature(candidatureStage, idCanS);
    }

    @GetMapping("/retrieveCandidature/{idCanS}")
    public CandidatureStage retrieveCandidature(@PathVariable("idCanS") Long idCanS) {
        return candidatureStageServices.retrieveCandidature(idCanS);
    }

    @DeleteMapping("/deleteCandidature/{idCanS}")
    public void deleteCandidature(@PathVariable("idCanS") Long idCanS) {
        candidatureStageServices.deleteCandidature(idCanS);
    }

    @GetMapping("/retrieveAllCandidatures")
    public List<CandidatureStage> retrieveAllCandidatures() {
        return candidatureStageServices.retrieveAllCandidatures();
    }

    @GetMapping("/byEntreprise/{idEntreprise}")
    public List<CandidatureEntrepriseListDTO> retrieveCandidaturesByEntreprise(@PathVariable Long idEntreprise) {
        return candidatureStageServices.retrieveCandidaturesByEntreprise(idEntreprise);
    }

    @GetMapping("/detail/{idCanS}")
    public ResponseEntity<CandidatureDetailDTO> retrieveCandidatureDetail(@PathVariable("idCanS") Long idCanS) {
        return candidatureStageServices.retrieveCandidatureDetail(idCanS)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/accepter")
    public ResponseEntity<?> accepterCandidature(@PathVariable Long id) {
        candidatureStageServices.accepterCandidature(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/refuser")
    public ResponseEntity<?> refuserCandidature(@PathVariable Long id) {
        candidatureStageServices.refuserCandidature(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/etudiant/{idEtudiant}")
    public ResponseEntity<?> getCandidaturesByEtudiant(@PathVariable Long idEtudiant) {
        List<CandidatureStage> candidatures = candidatureStageRepository.findByEtudiantId(idEtudiant);
        List<java.util.Map<String, Object>> result = candidatures.stream().map(c -> {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("idCanS", c.getIdCanS());
            map.put("dateCanS", c.getDateCanS());
            map.put("statusS", c.getStatusS());
            map.put("statusProf", c.getStatusProf());
            if (c.getStage() != null) {
                map.put("idStageS", c.getStage().getIdStageS());
                map.put("titreStage", c.getStage().getTitreS());
                map.put("dureeStage", c.getStage().getDureeS());
                map.put("niveauEtude", c.getStage().getNiveauEtudeS() != null ? c.getStage().getNiveauEtudeS().name() : null);
                
                if (c.getStage().getEntreprise() != null) {
                    map.put("idEntreprise", c.getStage().getEntreprise().getIdEntreprise());
                    map.put("nomEntreprise", c.getStage().getEntreprise().getNomE());
                    
                    String adresse = c.getStage().getEntreprise().getAdresseE();
                    if (adresse == null || adresse.trim().isEmpty()) {
                        adresse = c.getStage().getLieuS();
                    }
                    map.put("adresseEntreprise", adresse);
                } else {
                    map.put("adresseEntreprise", c.getStage().getLieuS());
                }
            }
            return map;
        }).collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(result);
    }

}
