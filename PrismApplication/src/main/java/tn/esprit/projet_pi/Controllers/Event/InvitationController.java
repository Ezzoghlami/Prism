// tn/esprit/Controllers/Event/InvitationController.java
package tn.esprit.projet_pi.Controllers.Event;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import tn.esprit.projet_pi.DTO.Event.InvitationRespond_rej_acc.*;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IInvitationService;

import java.util.List;

@RestController
@RequestMapping("/api/invitations")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class InvitationController {

    private final IInvitationService invitationService;

    // ─────────────────────────────────────────────────────────
    // PATCH /api/invitations/respond
    // Le user répond à son invitation
    // Corps : invitationId + userId + status (ACCEPTED ou REJECTED)
    // Déclenche auto-publish si les deux conditions sont atteintes
    // ─────────────────────────────────────────────────────────
    @PatchMapping("/respond")
    public ResponseEntity<InvitationResponseDTO> respondToInvitation(
            @RequestBody InvitationResponseRequestDTO dto) {
        return ResponseEntity.ok(
                invitationService.respondToInvitation(dto)
        );
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/invitations/my/{userId}
    // Le user voit toutes ses invitations
    // ─────────────────────────────────────────────────────────
    @GetMapping("/my/{userId}")
    public ResponseEntity<List<InvitationResponseDTO>> getMyInvitations(
            @PathVariable Long userId) {
        return ResponseEntity.ok(
                invitationService.getMyInvitations(userId)
        );
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/invitations/event/{eventId}
    // Admin voit toutes les invitations d'un event
    // ─────────────────────────────────────────────────────────
    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<InvitationResponseDTO>> getInvitationsByEvent(
            @PathVariable Long eventId) {
        return ResponseEntity.ok(
                invitationService.getInvitationsByEvent(eventId)
        );
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/invitations/{id}
    // Voir une invitation précise par ID
    // ─────────────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<InvitationResponseDTO> getInvitationById(
            @PathVariable Long id,
            @RequestParam(required = false) Long userId) {
        return ResponseEntity.ok(
                invitationService.getInvitationById(id, userId)
        );
    }

    // ─────────────────────────────────────────────────────────
    // POST /api/invitations/bulk-invite-hosts
    // Admin invite plusieurs users comme hosts pour un event
    // ─────────────────────────────────────────────────────────
    @PostMapping("/bulk-invite-hosts")
    public ResponseEntity<Void> bulkInviteHosts(
            @RequestBody BulkInviteRequestDTO dto) {
        invitationService.bulkInviteHosts(dto.getEventId(), dto.getInvitations());
        return ResponseEntity.ok().build();
    }
}