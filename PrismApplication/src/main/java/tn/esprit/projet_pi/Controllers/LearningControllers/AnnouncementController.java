package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.LearningDto.AnnouncementRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.AnnouncementResponseDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IAnnouncementService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/learning/announcements")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AnnouncementController {

    private final IAnnouncementService announcementService;

    // ─────────────────────────── GET ───────────────────────────

    @GetMapping
    public ResponseEntity<List<AnnouncementResponseDto>> getAll() {
        return ResponseEntity.ok(announcementService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AnnouncementResponseDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(announcementService.getById(id));
    }

    @GetMapping("/by-course-material/{courseMaterialId}")
    public ResponseEntity<List<AnnouncementResponseDto>> getByCourseMaterial(@PathVariable Long courseMaterialId) {
        return ResponseEntity.ok(announcementService.getByCourseMaterial(courseMaterialId));
    }

    @GetMapping("/by-course-material/{courseMaterialId}/sorted")
    public ResponseEntity<List<AnnouncementResponseDto>> getByCourseMaterialSorted(@PathVariable Long courseMaterialId) {
        return ResponseEntity.ok(announcementService.getByCourseMaterialSortedByDate(courseMaterialId));
    }

    @GetMapping("/by-date-range")
    public ResponseEntity<List<AnnouncementResponseDto>> getByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(announcementService.getByDateRange(from, to));
    }

    @GetMapping("/recent/by-course-material/{courseMaterialId}")
    public ResponseEntity<List<AnnouncementResponseDto>> getRecent(
            @PathVariable Long courseMaterialId,
            @RequestParam(defaultValue = "#{T(java.time.LocalDate).now().minusDays(30).toString()}")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from) {
        return ResponseEntity.ok(announcementService.getRecentByCourseMaterial(courseMaterialId, from));
    }

    @GetMapping("/search")
    public ResponseEntity<List<AnnouncementResponseDto>> search(@RequestParam String keyword) {
        return ResponseEntity.ok(announcementService.search(keyword));
    }

    // ─────────────────────────── POST ───────────────────────────

    @PostMapping
    public ResponseEntity<?> create(@RequestBody AnnouncementRequestDto dto) {
        try {
            return ResponseEntity.ok(announcementService.create(dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── PUT ───────────────────────────

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody AnnouncementRequestDto dto) {
        try {
            return ResponseEntity.ok(announcementService.update(id, dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // ─────────────────────────── DELETE ───────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        announcementService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/by-course-material/{courseMaterialId}")
    public ResponseEntity<Void> deleteAllByCourseMaterial(@PathVariable Long courseMaterialId) {
        announcementService.deleteAllByCourseMaterial(courseMaterialId);
        return ResponseEntity.noContent().build();
    }
}
