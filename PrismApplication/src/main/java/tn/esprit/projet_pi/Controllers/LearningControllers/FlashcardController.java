package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.LearningDto.FlashcardDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IFlashcardService;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/learning/flashcards")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class FlashcardController {

    private final IFlashcardService flashcardService;

    // ─── Generate from PDF ─────────────────────────────────────────────────

    /**
     * POST /api/learning/flashcards/lessons/{lessonId}/generate
     * Upload a PDF and auto-generate flashcards for the lesson.
     */
    @PostMapping(value = "/lessons/{lessonId}/generate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<FlashcardDto.FlashcardResponse>> generateFromPdf(
            @PathVariable Long lessonId,
            @RequestParam("file") MultipartFile file) throws IOException {

        byte[] pdfBytes = file.getBytes();
        List<FlashcardDto.FlashcardResponse> cards =
                flashcardService.generateFlashcardsForLesson(lessonId, pdfBytes);
        return ResponseEntity.ok(cards);
    }

    // ─── Read ──────────────────────────────────────────────────────────────

    /**
     * GET /api/learning/flashcards/lessons/{lessonId}
     * Get all flashcards for a lesson.
     */
    @GetMapping("/lessons/{lessonId}")
    public ResponseEntity<List<FlashcardDto.FlashcardResponse>> getByLesson(
            @PathVariable Long lessonId) {
        return ResponseEntity.ok(flashcardService.getFlashcardsByLesson(lessonId));
    }

    /**
     * GET /api/learning/flashcards/lessons/{lessonId}/due
     * Get flashcards due for review today.
     */
    @GetMapping("/lessons/{lessonId}/due")
    public ResponseEntity<List<FlashcardDto.FlashcardResponse>> getDue(
            @PathVariable Long lessonId) {
        return ResponseEntity.ok(flashcardService.getDueFlashcards(lessonId));
    }

    /**
     * GET /api/learning/flashcards/lessons/{lessonId}/stats
     * Get review statistics for a lesson.
     */
    @GetMapping("/lessons/{lessonId}/stats")
    public ResponseEntity<FlashcardDto.FlashcardStatsResponse> getStats(
            @PathVariable Long lessonId) {
        return ResponseEntity.ok(flashcardService.getStats(lessonId));
    }

    // ─── Review ────────────────────────────────────────────────────────────

    /**
     * POST /api/learning/flashcards/{flashcardId}/review
     * Submit a review rating (0=AGAIN, 1=HARD, 2=GOOD, 3=EASY).
     */
    @PostMapping("/{flashcardId}/review")
    public ResponseEntity<FlashcardDto.FlashcardResponse> review(
            @PathVariable Long flashcardId,
            @RequestBody FlashcardDto.FlashcardReviewRequest request) {
        return ResponseEntity.ok(flashcardService.reviewFlashcard(flashcardId, request.getRating()));
    }

    // ─── Delete ────────────────────────────────────────────────────────────

    /**
     * DELETE /api/learning/flashcards/{flashcardId}
     * Delete a single flashcard (teacher only).
     */
    @DeleteMapping("/{flashcardId}")
    public ResponseEntity<Void> delete(@PathVariable Long flashcardId) {
        flashcardService.deleteFlashcard(flashcardId);
        return ResponseEntity.noContent().build();
    }

    /**
     * DELETE /api/learning/flashcards/lessons/{lessonId}
     * Delete all flashcards for a lesson.
     */
    @DeleteMapping("/lessons/{lessonId}")
    public ResponseEntity<Void> deleteByLesson(@PathVariable Long lessonId) {
        flashcardService.deleteFlashcardsByLesson(lessonId);
        return ResponseEntity.noContent().build();
    }
}
