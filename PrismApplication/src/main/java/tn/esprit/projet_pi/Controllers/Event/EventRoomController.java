// tn/esprit/Controllers/Event/EventRoomController.java
package tn.esprit.projet_pi.Controllers.Event;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom.*;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventRoomService;

@RestController
@RequestMapping("/api/event-rooms")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class EventRoomController {

    private final IEventRoomService eventRoomService;

    // ─────────────────────────────────────────────────────────
    // GET /api/event-rooms/suggest/{eventId}
    // ÉTAPE 1 — Suggérer les salles disponibles pour cet event
    // Basé sur establishment + maxParticipants + eventDate
    // Retourne singles + combinations disponibles
    // Si rien → alternatives avec heures de disponibilité + conseil
    // ─────────────────────────────────────────────────────────
    @GetMapping("/suggest/{eventId}")
    public ResponseEntity<RoomSuggestionResponseDTO> suggestRooms(
            @PathVariable Long eventId) {
        return ResponseEntity.ok(eventRoomService.suggestRooms(eventId));
    }

    // ─────────────────────────────────────────────────────────
    // POST /api/event-rooms/assign
    // ÉTAPE 2 — Admin confirme son choix de salles
    // Sauvegarde EventRoom + met à jour Event.location
    // ─────────────────────────────────────────────────────────
    @PostMapping("/assign")
    public ResponseEntity<EventRoomResponseDTO> assignRooms(
            @RequestBody RoomAssignRequestDTO dto) {
        return ResponseEntity.ok(eventRoomService.assignRooms(dto));
    }

    // ─────────────────────────────────────────────────────────
    // GET /api/event-rooms/event/{eventId}
    // Voir les salles assignées à un événement
    // ─────────────────────────────────────────────────────────
    @GetMapping("/event/{eventId}")
    public ResponseEntity<EventRoomResponseDTO> getAssignedRooms(
            @PathVariable Long eventId) {
        return ResponseEntity.ok(eventRoomService.getAssignedRooms(eventId));
    }

    // ─────────────────────────────────────────────────────────
    // PUT /api/event-rooms/reassign
    // Admin change les salles — supprime et réassigne
    // ─────────────────────────────────────────────────────────
    @PutMapping("/reassign")
    public ResponseEntity<EventRoomResponseDTO> reassignRooms(
            @RequestBody RoomAssignRequestDTO dto) {
        return ResponseEntity.ok(eventRoomService.reassignRooms(dto));
    }
}