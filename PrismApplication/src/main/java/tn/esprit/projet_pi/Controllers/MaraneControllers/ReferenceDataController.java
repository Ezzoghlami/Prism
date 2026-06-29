package tn.esprit.projet_pi.Controllers.MaraneControllers;

import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.*;

import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.*;


import java.util.List;

@RestController
@RequestMapping("/api/data")
@CrossOrigin("*")
public class ReferenceDataController {

    private final EstablishmentRepository establishmentRepository;
    private final DepartmentRepository departmentRepository;
    private final EstablishmentGradeRepository gradeRepository;
    private final UserRepository userRepository;

    public ReferenceDataController(
            EstablishmentRepository establishmentRepository,
            DepartmentRepository departmentRepository,
            EstablishmentGradeRepository gradeRepository,
            UserRepository userRepository
    ) {
        this.establishmentRepository = establishmentRepository;
        this.departmentRepository = departmentRepository;
        this.gradeRepository = gradeRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/establishments")
    public List<Establishment> getEstablishments() {
        return establishmentRepository.findAll();
    }

    @GetMapping("/departments")
    public List<Department> getDepartments() {
        return departmentRepository.findAll();
    }

    @GetMapping("/grades")
    public List<EstablishmentGrade> getGrades() {
        return gradeRepository.findAll();
    }

    @GetMapping("/departments/by-establishment/{id}")
    public List<Department> getDepartmentsByEstablishment(@PathVariable Long id) {
        return departmentRepository.findByEstablishmentId(id);
    }

    @GetMapping("/grades/by-establishment/{id}")
    public List<EstablishmentGrade> getGradesByEstablishment(@PathVariable Long id) {
        return gradeRepository.findByEstablishmentId(id);
    }

    @GetMapping("/teachers/by-establishment/{establishmentId}")
    public List<User> getTeachersByEstablishment(@PathVariable Long establishmentId) {
        return userRepository.findByEstablishmentIdAndRole(establishmentId, Role.ENSEIGNANT);
    }

    @GetMapping("/students/by-establishment/{establishmentId}")
    public List<User> getStudentsByEstablishment(@PathVariable Long establishmentId) {
        return userRepository.findByEstablishmentIdAndRole(establishmentId, Role.ETUDIANT);
    }

    @GetMapping("/grades/by-department/{id}")
    public List<EstablishmentGrade> getGradesByDepartment(@PathVariable Long id) {
        // Department entity already has grades list via @ManyToMany
        return departmentRepository.findById(id)
                .map(dept -> dept.getGrades())
                .orElse(List.of());
    }

    @GetMapping("/students/by-class/{classId}")
    public List<User> getStudentsByClass(
            @PathVariable Long classId,
            @RequestParam Long departmentId,
            @RequestParam Long gradeId,
            @RequestParam Long establishmentId
    ) {
        return userRepository.findByEstablishmentIdAndRoleAndGradeId(establishmentId, Role.ETUDIANT, gradeId);
    }

    @GetMapping("/teachers")
    public List<User> getAllTeachers() {
        return userRepository.findByRole(Role.ENSEIGNANT);
    }

    @GetMapping("/students")
    public List<User> getAllStudents() {
        return userRepository.findByRole(Role.ETUDIANT);
    }

}
