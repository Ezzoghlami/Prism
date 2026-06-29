package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.LearningDto.WhiteboardRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.WhiteboardResponseDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IWhiteboardService;

import java.util.List;

@RestController
@RequestMapping("/api/learning/whiteboards")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class WhiteboardController {

    private final IWhiteboardService whiteboardService;

    // ─────────────────────────── GET ───────────────────────────

    @GetMapping
    public ResponseEntity<List<WhiteboardResponseDto>> getAll() {
        return ResponseEntity.ok(whiteboardService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<WhiteboardResponseDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(whiteboardService.getById(id));
    }

    @GetMapping("/by-course-material/{courseMaterialId}")
    public ResponseEntity<List<WhiteboardResponseDto>> getByCourseMaterial(@PathVariable Long courseMaterialId) {
        return ResponseEntity.ok(whiteboardService.getByCourseMaterial(courseMaterialId));
    }

    @GetMapping("/visible/by-course-material/{courseMaterialId}")
    public ResponseEntity<List<WhiteboardResponseDto>> getVisible(@PathVariable Long courseMaterialId) {
        return ResponseEntity.ok(whiteboardService.getVisibleByCourseMaterial(courseMaterialId));
    }

    @GetMapping("/search")
    public ResponseEntity<List<WhiteboardResponseDto>> search(@RequestParam String keyword) {
        return ResponseEntity.ok(whiteboardService.search(keyword));
    }

    // ─────────────────────────── POST ───────────────────────────

    @PostMapping
    public ResponseEntity<?> create(@RequestBody WhiteboardRequestDto dto) {
        try {
            return ResponseEntity.ok(whiteboardService.create(dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── PUT ───────────────────────────

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody WhiteboardRequestDto dto) {
        try {
            return ResponseEntity.ok(whiteboardService.update(id, dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/toggle-visibility")
    public ResponseEntity<WhiteboardResponseDto> toggleVisibility(@PathVariable Long id) {
        return ResponseEntity.ok(whiteboardService.toggleVisibility(id));
    }

    // ─────────────────────────── DELETE ───────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        whiteboardService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/by-course-material/{courseMaterialId}")
    public ResponseEntity<Void> deleteAllByCourseMaterial(@PathVariable Long courseMaterialId) {
        whiteboardService.deleteAllByCourseMaterial(courseMaterialId);
        return ResponseEntity.noContent().build();
    }
}
