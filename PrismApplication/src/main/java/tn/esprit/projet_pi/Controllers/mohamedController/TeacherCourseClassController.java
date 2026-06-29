package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TeacherCourseClassRepository;

import java.util.List;

@RestController
@RequestMapping("/api/teacher-course-classes")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class TeacherCourseClassController {

    private final TeacherCourseClassRepository repository;

    @GetMapping
    public List<TeacherCourseClass> getAll() {
        return repository.findAll();
    }

    @GetMapping("/by-teacher/{teacherId}")
    public List<TeacherCourseClass> getByTeacher(@PathVariable Long teacherId) {
        return repository.findByTeacherId(teacherId);
    }

    @GetMapping("/by-course/{courseId}")
    public List<TeacherCourseClass> getByCourse(@PathVariable Long courseId) {
        return repository.findByCourseId(courseId);
    }

    @GetMapping("/by-class/{classId}")
    public List<TeacherCourseClass> getByClass(@PathVariable Long classId) {
        return repository.findByClassId(classId);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody TeacherCourseClass assignment) {
        if (assignment.getTeacher() == null || assignment.getTeacher().getId() == null) {
            return ResponseEntity.badRequest()
                    .body("Erreur : l'objet 'teacher' avec un 'id' est obligatoire.");
        }
        if (assignment.getCourse() == null || assignment.getCourse().getId() == null) {
            return ResponseEntity.badRequest()
                    .body("Erreur : l'objet 'course' avec un 'id' est obligatoire.");
        }
        if (assignment.getSchoolClass() == null || assignment.getSchoolClass().getId() == null) {
            return ResponseEntity.badRequest()
                    .body("Erreur : l'objet 'schoolClass' avec un 'id' est obligatoire.");
        }

        boolean exists = repository.existsByTeacherIdAndCourseIdAndClassId(
                assignment.getTeacher().getId(),
                assignment.getCourse().getId(),
                assignment.getSchoolClass().getId()
        );

        if (exists) {
            return ResponseEntity.badRequest()
                    .body("Cette association teacher/course/class existe deja.");
        }

        return ResponseEntity.ok(repository.save(assignment));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
