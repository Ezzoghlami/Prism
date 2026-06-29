package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;
import tn.esprit.projet_pi.Services.mohamedService.GradeService;
import java.util.List;

@RestController
@RequestMapping("/api/grades")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class GradeController {

    private final GradeService service;

    /** Tous les grades d'un établissement */
    @GetMapping("/establishment/{id}")
    public List<EstablishmentGrade> getByEstablishment(@PathVariable Long id) {
        return service.getByEstablishment(id);
    }

    /**
     * Grades d'un département spécifique.
     * Utilisé pour filtrer le combobox "grade" après sélection du département.
     * GET /api/grades/by-department/{departmentId}
     */
    @GetMapping("/by-department/{departmentId}")
    public List<EstablishmentGrade> getByDepartment(@PathVariable Long departmentId) {
        return service.getByDepartment(departmentId);
    }

    @PostMapping("/establishment/{id}")
    public ResponseEntity<List<EstablishmentGrade>> saveGrades(
            @PathVariable Long id,
            @RequestBody List<EstablishmentGrade> grades) {
        return ResponseEntity.ok(service.saveGrades(id, grades));
    }

    @DeleteMapping("/{gradeId}")
    public ResponseEntity<Void> delete(@PathVariable Long gradeId) {
        service.deleteGrade(gradeId);
        return ResponseEntity.noContent().build();
    }
}