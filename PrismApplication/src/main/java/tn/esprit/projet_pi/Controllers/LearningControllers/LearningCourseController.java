package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.LearningDto.CourseRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseResponseDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseWithAssignmentRequestDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ICourseService;

import java.util.List;

@RestController
@RequestMapping("/api/learning/courses")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class LearningCourseController {

    private final ICourseService courseService;

    // ─────────────────────────── GET ───────────────────────────

    @GetMapping
    public ResponseEntity<List<CourseResponseDto>> getAll() {
        return ResponseEntity.ok(courseService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CourseResponseDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.getById(id));
    }

    @GetMapping("/by-code/{code}")
    public ResponseEntity<CourseResponseDto> getByCode(@PathVariable String code) {
        return ResponseEntity.ok(courseService.getByCode(code));
    }

    @GetMapping("/by-department/{departmentId}")
    public ResponseEntity<List<CourseResponseDto>> getByDepartment(@PathVariable Long departmentId) {
        return ResponseEntity.ok(courseService.getByDepartment(departmentId));
    }

    @GetMapping("/by-establishment/{establishmentId}")
    public ResponseEntity<List<CourseResponseDto>> getByEstablishment(@PathVariable Long establishmentId) {
        return ResponseEntity.ok(courseService.getByEstablishment(establishmentId));
    }

    @GetMapping("/by-class/{classId}")
    public ResponseEntity<List<CourseResponseDto>> getByClass(@PathVariable Long classId) {
        return ResponseEntity.ok(courseService.getByClass(classId));
    }

    @GetMapping("/by-semester/{semester}")
    public ResponseEntity<List<CourseResponseDto>> getBySemester(@PathVariable Integer semester) {
        return ResponseEntity.ok(courseService.getBySemester(semester));
    }

    @GetMapping("/search")
    public ResponseEntity<List<CourseResponseDto>> search(@RequestParam String keyword) {
        return ResponseEntity.ok(courseService.search(keyword));
    }

    // ─────────────────────────── POST ───────────────────────────

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CourseRequestDto dto) {
        try {
            return ResponseEntity.ok(courseService.create(dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/with-assignment")
    public ResponseEntity<?> createWithAssignment(@RequestBody CourseWithAssignmentRequestDto dto) {
        try {
            return ResponseEntity.ok(courseService.createWithAssignment(dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── PUT ───────────────────────────

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody CourseRequestDto dto) {
        try {
            return ResponseEntity.ok(courseService.update(id, dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/with-assignment")
    public ResponseEntity<?> updateWithAssignment(@PathVariable Long id, @RequestBody CourseWithAssignmentRequestDto dto) {
        try {
            return ResponseEntity.ok(courseService.updateWithAssignment(id, dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── DELETE ───────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        courseService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
