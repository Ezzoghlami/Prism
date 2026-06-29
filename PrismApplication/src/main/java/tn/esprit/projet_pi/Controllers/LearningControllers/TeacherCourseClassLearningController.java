package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.LearningDto.TeacherCourseClassRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.TeacherCourseClassResponseDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ITeacherCourseClassService;

import java.util.List;

@RestController
@RequestMapping("/api/learning/course-sessions")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class TeacherCourseClassLearningController {

    private final ITeacherCourseClassService teacherCourseClassService;

    // ─────────────────────────── GET ───────────────────────────

    @GetMapping
    public ResponseEntity<List<TeacherCourseClassResponseDto>> getAll() {
        return ResponseEntity.ok(teacherCourseClassService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TeacherCourseClassResponseDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(teacherCourseClassService.getById(id));
    }

    @GetMapping("/by-teacher/{teacherId}")
    public ResponseEntity<List<TeacherCourseClassResponseDto>> getByTeacher(@PathVariable Long teacherId) {
        return ResponseEntity.ok(teacherCourseClassService.getByTeacher(teacherId));
    }

    @GetMapping("/by-course/{courseId}")
    public ResponseEntity<List<TeacherCourseClassResponseDto>> getByCourse(@PathVariable Long courseId) {
        return ResponseEntity.ok(teacherCourseClassService.getByCourse(courseId));
    }

    @GetMapping("/by-class/{classId}")
    public ResponseEntity<List<TeacherCourseClassResponseDto>> getByClass(@PathVariable Long classId) {
        return ResponseEntity.ok(teacherCourseClassService.getByClass(classId));
    }

    @GetMapping("/by-student/{studentId}")
    public ResponseEntity<List<TeacherCourseClassResponseDto>> getByStudent(@PathVariable Long studentId) {
        return ResponseEntity.ok(teacherCourseClassService.getByStudent(studentId));
    }

    // ─────────────────────────── POST ───────────────────────────

    @PostMapping
    public ResponseEntity<?> create(@RequestBody TeacherCourseClassRequestDto dto) {
        try {
            return ResponseEntity.ok(teacherCourseClassService.create(dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── DELETE ───────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        teacherCourseClassService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
