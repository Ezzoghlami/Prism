package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Services.mohamedService.SchoolClassService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/classes")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class SchoolClassController {

    private final SchoolClassService service;

    @GetMapping("/{id}/detail")
    public ResponseEntity<Map<String, Object>> getDetail(@PathVariable Long id) {
        return service.getById(id).map(sc -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", sc.getId());
            map.put("name", sc.getName());
            map.put("level", sc.getLevel());
            map.put("academicYear", sc.getAcademicYear());
            map.put("maxStudents", sc.getMaxStudents());
            map.put("currentStudents", sc.getCurrentStudents());
            map.put("gradeId", sc.getGradeId());
            map.put("active", sc.getActive());
            if (sc.getDepartment() != null) {
                Map<String, Object> dept = new HashMap<>();
                dept.put("id", sc.getDepartment().getId());

                if (sc.getDepartment().getEstablishment() != null) {
                    Map<String, Object> est = new HashMap<>();
                    est.put("id", sc.getDepartment().getEstablishment().getId());
                    dept.put("establishment", est);
                }

                map.put("department", dept);
            }
            return ResponseEntity.ok(map);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/by-department/{departmentId}")
    public List<SchoolClass> getByDepartment(@PathVariable Long departmentId) {
        return service.getByDepartment(departmentId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SchoolClass> getById(@PathVariable Long id) {
        return service.getById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/active/by-establishment/{establishmentId}")
    public List<SchoolClass> getActiveByEstablishment(@PathVariable Long establishmentId) {
        return service.getActiveByEstablishment(establishmentId);
    }

    // Compatibility endpoint for frontend calls that use /establishment/{id}
    @GetMapping("/establishment/{establishmentId}")
    public List<SchoolClass> getByEstablishment(@PathVariable Long establishmentId) {
        return service.getActiveByEstablishment(establishmentId);
    }

    @GetMapping("/active/by-establishment/{establishmentId}/level/{level}")
    public List<SchoolClass> getActiveByEstablishmentAndLevel(
            @PathVariable Long establishmentId,
            @PathVariable String level) {
        return service.getActiveByEstablishmentAndLevel(establishmentId, level);
    }

    @PostMapping("/department/{departmentId}")
    public ResponseEntity<SchoolClass> create(@PathVariable Long departmentId,
                                              @RequestBody SchoolClass sc) {
        return ResponseEntity.ok(service.create(departmentId, sc));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SchoolClass> update(@PathVariable Long id,
                                              @RequestBody SchoolClass sc) {
        return ResponseEntity.ok(service.update(id, sc));
    }

    @PatchMapping("/{id}/increment-students")
    public ResponseEntity<Void> incrementStudents(@PathVariable Long id) {
        service.incrementStudentCount(id);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}