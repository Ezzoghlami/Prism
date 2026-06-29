package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.mohamedEntity.TeacherCourse;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TeacherCourseRepository;
import java.util.List;

@RestController
@RequestMapping("/api/teacher-courses")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class TeacherCourseController {

    private final TeacherCourseRepository teacherCourseRepo;

    @GetMapping("/by-course/{courseId}")
    public List<TeacherCourse> getByCourse(@PathVariable Long courseId) {
        return teacherCourseRepo.findByCourseId(courseId);
    }

    @GetMapping("/by-teacher/{teacherId}")
    public List<TeacherCourse> getByTeacher(@PathVariable Long teacherId) {
        return teacherCourseRepo.findByTeacherId(teacherId);
    }

    @PostMapping
    public ResponseEntity<?> assign(@RequestBody TeacherCourse tc) {
        if (tc.getTeacher() == null || tc.getTeacher().getId() == null) {
            return ResponseEntity.badRequest()
                .body("Erreur : L'objet 'teacher' avec un 'id' est manquant dans la requête JSON.");
        }
        if (tc.getCourse() == null || tc.getCourse().getId() == null) {
            return ResponseEntity.badRequest()
                .body("Erreur : L'objet 'course' avec un 'id' est manquant dans la requête JSON.");
        }

        if (teacherCourseRepo.existsByTeacherIdAndCourseId(
                tc.getTeacher().getId(), tc.getCourse().getId())) {
            return ResponseEntity.badRequest()
                .body("Ce cours est déjà assigné à ce professeur.");
        }

        return ResponseEntity.ok(teacherCourseRepo.save(tc));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        teacherCourseRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public List<TeacherCourse> getAll() {
        return teacherCourseRepo.findAll();
    }
}

