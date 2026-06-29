package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.MockStudent;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Services.mohamedService.MockStudentService;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/mock-students")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class MockStudentController {


    @Autowired
    private UserRepository userRepository;
    private final MockStudentService service;
    // Get all students in an establishment (real users)
    @GetMapping("/real/establishment/{establishmentId}")
    public ResponseEntity<List<User>> getRealStudents(
            @PathVariable Long establishmentId) {
        return ResponseEntity.ok(
                userRepository.findByEstablishmentIdAndRole(
                        establishmentId, Role.ETUDIANT));
    }

    // Get unassigned real students (no class set)
    @GetMapping("/real/unassigned/{establishmentId}")
    public ResponseEntity<List<User>> getUnassignedRealStudents(
            @PathVariable Long establishmentId) {
        return ResponseEntity.ok(
                userRepository.findByEstablishmentIdAndRole(
                                establishmentId, Role.ETUDIANT)
                        .stream()
                        .filter(u -> u.getLevel() == null || u.getLevel().isBlank())
                        .toList()
        );
    }
    @GetMapping("/establishment/{id}")
    public List<User> getByEstablishment(@PathVariable Long id) {
        return userRepository.findByEstablishmentIdAndRole(id, Role.ETUDIANT);
    }
    @GetMapping("/class/{classId}")
    public List<User> getByClass(@PathVariable Long classId) {
        return userRepository.findByClassId(classId);
    }
    @GetMapping("/unassigned")
    public List<MockStudent> getUnassigned(
            @RequestParam Long establishmentId,
            @RequestParam Long gradeId,
            @RequestParam Long departmentId) {
        return service.getUnassigned(establishmentId, gradeId, departmentId);
    }

    @PostMapping
    public ResponseEntity<MockStudent> create(@RequestBody MockStudent student) {
        return ResponseEntity.ok(service.save(student));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auto-create-classes")
    public ResponseEntity<List<SchoolClass>> autoCreateClasses(
            @RequestBody Map<String, Object> body) {
        Long establishmentId = Long.valueOf(body.get("establishmentId").toString());
        Long gradeId = Long.valueOf(body.get("gradeId").toString());
        Long departmentId = Long.valueOf(body.get("departmentId").toString());
        String academicYear = body.get("academicYear").toString();
        String gradeName = body.get("gradeName").toString();
        return ResponseEntity.ok(service.autoCreateClasses(
                establishmentId, gradeId, departmentId, academicYear, gradeName));
    }
    @PatchMapping("/{studentId}/assign/{classId}")
    public ResponseEntity<User> assignToClass(
            @PathVariable Long studentId,
            @PathVariable Long classId) {
        return ResponseEntity.ok(service.assignUserToClass(studentId, classId));
    }

    @GetMapping("/unassigned/by-level")
    public List<User> getUnassignedByLevel(
            @RequestParam Long establishmentId,
            @RequestParam String level) {
        return userRepository.findByEstablishmentIdAndRoleAndLevelAndClassIdIsNull(
                establishmentId, Role.ETUDIANT, level);
    }

    @PatchMapping("/{studentId}/unassign")
    public ResponseEntity<User> unassignFromClass(@PathVariable Long studentId) {
        return ResponseEntity.ok(service.unassignUserFromClass(studentId));
    }

    @GetMapping("/unassigned/by-grade")
    public List<MockStudent> getUnassignedByGrade(
            @RequestParam Long establishmentId,
            @RequestParam Long gradeId) {
        return service.getUnassignedByGrade(establishmentId, gradeId);
    }
}