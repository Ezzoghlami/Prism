package tn.esprit.projet_pi.Controllers.AdemControllers;

import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Services.AdemServices.Implementations.CVAnalysisService;


import java.io.IOException;

@RestController
@RequestMapping("/cv")
@AllArgsConstructor
@CrossOrigin("*")
public class CVAnalysisController {

    private final CVAnalysisService service;

    @PostMapping("/analyze")
    public ResponseEntity<?> analyze(@RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(service.analyzeCV(file));
        } catch (Exception e) {
            e.printStackTrace(); // For server logs
            return ResponseEntity.internalServerError().body("Erreur lors de l'analyse : " + e.getMessage());
        }
    }
}