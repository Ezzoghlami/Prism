// tn/esprit/Controllers/Event/EventTargetController.java
package tn.esprit.projet_pi.Controllers.Event;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation.*;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventTargetService;

import java.util.List;

@RestController
@RequestMapping("/api/event-targets")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class EventTargetController {

    private final IEventTargetService eventTargetService;

    // ─────────────────────────────────────────────────────────
    // POST /api/event-targets/preview
    // ÉTAPE 1 — définir le ciblage et obtenir la preview
    // ─────────────────────────────────────────────────────────
    @PostMapping("/preview")
    public ResponseEntity<?> createTargetAndPreview(
            @RequestBody EventTargetRequestDTO dto) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(eventTargetService.createTargetAndPreview(dto));
        } catch (org.springframework.web.server.ResponseStatusException e) {
            e.printStackTrace();
            return ResponseEntity.status(e.getStatusCode())
                    .body("{\"message\": \"" + e.getReason() + "\"}");
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("{\"message\": \"" + e.getMessage() + "\"}");
        }
    }

    // ─────────────────────────────────────────────────────────
    // POST /api/event-targets/send
    // ÉTAPE 2 — confirmer + créer invitations + supprimer EventTarget
    // ─────────────────────────────────────────────────────────
    @PostMapping("/send")
    public ResponseEntity<String> sendInvitations(
            @RequestBody InvitationSendRequestDTO dto) {
        eventTargetService.sendInvitations(dto);
        return ResponseEntity.ok("Invitations créées avec succès.");
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/event-targets/event/{eventId}
    // Voir le ciblage temporaire en attente
    // ─────────────────────────────────────────────────────────
    @GetMapping("/event/{eventId}")
    public ResponseEntity<EventTargetResponseDTO> getTargetByEvent(
            @PathVariable Long eventId) {
        return ResponseEntity.ok(eventTargetService.getTargetByEvent(eventId));
    }

    // ─────────────────────────────────────────────────────────
    // DELETE /api/event-targets/event/{eventId}
    // Annuler le ciblage sans envoyer d'invitations
    // ─────────────────────────────────────────────────────────
    @DeleteMapping("/event/{eventId}")
    public ResponseEntity<Void> deleteTarget(@PathVariable Long eventId) {
        eventTargetService.deleteTarget(eventId);
        return ResponseEntity.noContent().build();
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/event-targets/departments/{establishmentId}
    // NOUVEAU — Dropdown "département"
    // S'affiche après que l'admin choisit l'établissement dans Event form
    // ─────────────────────────────────────────────────────────
    @GetMapping("/departments/{establishmentId}")
    public ResponseEntity<List<DepartmentSummaryDTO>> getDepartmentsByEstablishment(
            @PathVariable Long establishmentId) {
        return ResponseEntity.ok(
                eventTargetService.getDepartmentsByEstablishment(establishmentId));
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/event-targets/levels/{departmentId}
    // CORRIGÉ — Dropdown "niveaux"
    // Vient de SchoolClass.level filtrés par département
    // S'affiche APRÈS que l'admin choisit un département
    // ─────────────────────────────────────────────────────────
    @GetMapping("/levels/{departmentId}")
    public ResponseEntity<List<String>> getAvailableLevels(
            @PathVariable Long departmentId) {
        return ResponseEntity.ok(
                eventTargetService.getAvailableLevels(departmentId));
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/event-targets/courses/{establishmentId}
    // Dropdown "matières" pour le ciblage des professeurs
    // ─────────────────────────────────────────────────────────
    @GetMapping("/courses/{establishmentId}")
    public ResponseEntity<List<CourseSummaryDTO>> getCoursesByEstablishment(
            @PathVariable Long establishmentId) {
        return ResponseEntity.ok(
                eventTargetService.getCoursesByEstablishment(establishmentId));
    }
}