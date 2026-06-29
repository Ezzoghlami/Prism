// tn/esprit/Controllers/Event/EventSuggestionController.java
package tn.esprit.projet_pi.Controllers.Event;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.Event.EventEntity.*;
import tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration.*;
import tn.esprit.projet_pi.Enums.Event.ImageModerationStatus;
import tn.esprit.projet_pi.Services.SirineServices.Implementations.Event.ImageModerationService;
import tn.esprit.projet_pi.Services.SirineServices.Implementations.Event.TextModerationService;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventSuggestionService;

import java.util.List;

@RestController
@RequestMapping("/api/suggestions")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class EventSuggestionController {

    private final IEventSuggestionService suggestionService;
    private final ImageModerationService imageModerationService;
    private final TextModerationService textModerationService;

    // ─────────────────────────────────────────────────────────
    // POST /api/suggestions
    // Utilisateur soumet une suggestion
    // Modération Google Vision automatique + email au proposeur
    // ─────────────────────────────────────────────────────────
    @PostMapping("/moderate-image")
    public ResponseEntity<ImageModerationStatus> moderateImage(
            @RequestBody ImageModerationRequestDTO payload) {
        String imageUrl = payload != null ? payload.getImageUrl() : null;
        if (imageUrl == null || imageUrl.isBlank()) {
            return ResponseEntity.ok(ImageModerationStatus.SAFE);
        }
        return ResponseEntity.ok(imageModerationService.moderateImageUrl(imageUrl));
    }

    // ─────────────────────────────────────────────────────────
    // POST /api/suggestions/check-description
    // Validates the student's event description text for
    // profanity / offensive language via Sightengine text API.
    // ─────────────────────────────────────────────────────────
    @PostMapping("/check-description")
    public ResponseEntity<TextModerationResponseDTO> checkDescription(
            @RequestBody TextModerationRequestDTO payload) {
        String text = payload != null ? payload.getText() : null;
        if (text == null || text.isBlank()) {
            return ResponseEntity.ok(
                    TextModerationResponseDTO.builder()
                            .status("SAFE")
                            .badWords(java.util.List.of())
                            .build());
        }
        return ResponseEntity.ok(textModerationService.checkText(text));
    }

    @PostMapping
    public ResponseEntity<EventSuggestionResponseDTO> submitSuggestion(
            @Valid @RequestBody EventSuggestionRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(suggestionService.submitSuggestion(dto));
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/suggestions/{id}
    // ─────────────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<EventSuggestionResponseDTO> getSuggestionById(
            @PathVariable Long id,
            @RequestParam(required = false) Long userId) {
        return ResponseEntity.ok(suggestionService.getSuggestionById(id, userId));
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/suggestions
    // Toutes les suggestions — vue admin complète
    // ─────────────────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<EventSuggestionResponseDTO>> getAllSuggestions() {
        return ResponseEntity.ok(suggestionService.getAllSuggestions());
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/suggestions/visible
    // Suggestions SAFE uniquement — tableau de bord admin
    // ─────────────────────────────────────────────────────────
    @GetMapping("/visible")
    public ResponseEntity<List<EventSuggestionResponseDTO>> getVisibleSuggestions() {
        return ResponseEntity.ok(suggestionService.getVisibleSuggestions());
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/suggestions/pending
    // Suggestions SAFE + PENDING — en attente de décision admin
    // ─────────────────────────────────────────────────────────
    @GetMapping("/pending")
    public ResponseEntity<List<EventSuggestionResponseDTO>> getPendingForAdmin() {
        return ResponseEntity.ok(suggestionService.getPendingForAdmin());
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/suggestions/user/{userId}
    // Suggestions d'un utilisateur précis
    // ─────────────────────────────────────────────────────────
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<EventSuggestionResponseDTO>> getSuggestionsByUser(
            @PathVariable Long userId) {
        return ResponseEntity.ok(suggestionService.getSuggestionsByUser(userId));
    }

    // ─────────────────────────────────────────────────────────
    // PATCH /api/suggestions/{id}/approve?adminId=1
    // Admin approuve → Event DRAFT créé + email approbation
    // ─────────────────────────────────────────────────────────
    @PatchMapping("/{id}/approve")
    public ResponseEntity<EventSuggestionResponseDTO> approveSuggestion(
            @PathVariable Long id,
            @RequestParam Long adminId) {
        return ResponseEntity.ok(suggestionService.approveSuggestion(id, adminId));
    }

    // ─────────────────────────────────────────────────────────
    // PATCH /api/suggestions/{id}/reject?adminComment=...
    // Admin rejette avec motif + email refus
    // ─────────────────────────────────────────────────────────
    @PatchMapping("/{id}/reject")
    public ResponseEntity<EventSuggestionResponseDTO> rejectSuggestion(
            @PathVariable Long id,
            @RequestParam String adminComment) {
        return ResponseEntity.ok(
                suggestionService.rejectSuggestion(id, adminComment));
    }

    // ─────────────────────────────────────────────────────────
    // PUT /api/suggestions/{id}
    // Mettre à jour une suggestion (uniquement si PENDING)
    // ─────────────────────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<?> updateSuggestion(
            @PathVariable Long id,
            @Valid @RequestBody EventSuggestionRequestDTO dto,
            @RequestParam(required = false) Long userId) {
        try {
            return ResponseEntity.ok(suggestionService.updateSuggestion(id, dto, userId));
        } catch (Exception e) {
            try {
                java.io.PrintWriter pw = new java.io.PrintWriter("c:\\Users\\USERµ\\Desktop\\integration\\error.txt");
                e.printStackTrace(pw);
                pw.close();
            } catch (Exception ex) {}
            throw e;
        }
    }

    // ─────────────────────────────────────────────────────────
    // DELETE /api/suggestions/{id}
    // Supprimer une suggestion (BLOCKED ou REJECTED seulement)
    // ─────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSuggestion(
            @PathVariable Long id,
            @RequestParam(required = false) Long userId) {
        suggestionService.deleteSuggestion(id, userId);
        return ResponseEntity.noContent().build();
    }
}