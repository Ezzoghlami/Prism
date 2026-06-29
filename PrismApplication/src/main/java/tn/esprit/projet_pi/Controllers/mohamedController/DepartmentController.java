package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Services.mohamedService.DepartmentService;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class DepartmentController {

    private final DepartmentService service;
    private final DepartmentRepository departmentRepo;

    // DTO interne pour les requêtes create/update
    public record DepartmentRequest(
            String name,
            String code,
            String description,
            Long headUserId,
            List<Long> gradeIds   // IDs des grades à associer
    ) {}

    @GetMapping("/by-establishment/{establishmentId}")
    public List<Department> getByEstablishment(@PathVariable Long establishmentId) {
        return service.getByEstablishment(establishmentId);
    }

    /**
     * Crée un département avec ses grades.
     * Body JSON exemple :
     * {
     *   "name": "Arctic",
     *   "code": "ARC",
     *   "description": "Département Arctic",
     *   "gradeIds": [1, 2, 3, 4]
     * }
     */
    @PostMapping("/establishment/{establishmentId}")
    public ResponseEntity<Department> create(
            @PathVariable Long establishmentId,
            @RequestBody DepartmentRequest req) {

        Department d = new Department();
        d.setName(req.name());
        d.setCode(req.code());
        d.setDescription(req.description());
        d.setHeadUserId(req.headUserId());

        return ResponseEntity.ok(service.create(establishmentId, d, req.gradeIds()));
    }

    /**
     * Met à jour un département et ses grades.
     * Body JSON exemple :
     * {
     *   "name": "Arctic Updated",
     *   "code": "ARC",
     *   "gradeIds": [1, 2]
     * }
     */
    @PutMapping("/{id}")
    public ResponseEntity<Department> update(
            @PathVariable Long id,
            @RequestBody DepartmentRequest req) {

        Department d = new Department();
        d.setName(req.name());
        d.setCode(req.code());
        d.setDescription(req.description());
        d.setHeadUserId(req.headUserId());

        return ResponseEntity.ok(service.update(id, d, req.gradeIds()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Department> getById(@PathVariable Long id) {
        return departmentRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}