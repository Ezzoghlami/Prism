// tn/esprit/Controllers/EventController.java
package tn.esprit.projet_pi.Controllers.Event;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.Event.EventEntity.EventRequestDTO;
import tn.esprit.projet_pi.DTO.Event.EventEntity.EventResponseDTO;
import tn.esprit.projet_pi.DTO.Event.*;
import tn.esprit.projet_pi.Entities.Event.Event;
import tn.esprit.projet_pi.Enums.Event.*;
import tn.esprit.projet_pi.Services.SirineServices.Implementations.Event.SocialShareService;
import tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event.IEventService;

import java.util.List;
import java.util.Map;

import tn.esprit.projet_pi.Services.SirineServices.Implementations.Event.DescriptionEnhancerService;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
@CrossOrigin(origins = "*") // à restreindre en production
public class EventController {

    private final IEventService eventService;
    private final DescriptionEnhancerService descriptionEnhancerService;
    private final SocialShareService socialShareService;


    // ─────────────────────────────────────────────
    // POST /api/events
    // Créer un nouvel événement
    // ─────────────────────────────────────────────
    @PostMapping
    public ResponseEntity<EventResponseDTO> createEvent(@Valid @RequestBody EventRequestDTO dto) {
        EventResponseDTO created = eventService.createEvent(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ─────────────────────────────────────────────
    // POST /api/events/enhance-description
    // Enhance the description of an event
    // ─────────────────────────────────────────────
    @PostMapping("/enhance-description")
    public ResponseEntity<EnhanceResponse> enhanceDescription(@RequestBody EnhanceRequest request) {
        String enhanced = descriptionEnhancerService.enhanceDescription(request.getDescription());
        return ResponseEntity.ok(new EnhanceResponse(request.getDescription(), enhanced));
    }

    // ─────────────────────────────────────────────
    // GET /api/events/{id}
    // Récupérer un événement par ID
    // ─────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<EventResponseDTO> getEventById(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getEventById(id));
    }

    // ─────────────────────────────────────────────
    // GET /api/events
    // Récupérer tous les événements
    // ─────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<EventResponseDTO>> getAllEvents() {
        return ResponseEntity.ok(eventService.getAllEvents());
    }

    // ─────────────────────────────────────────────
    // GET /api/events/establishment/{establishmentId}
    // Récupérer les événements d'un établissement
    // ─────────────────────────────────────────────
    @GetMapping("/establishment/{establishmentId}")
    public ResponseEntity<List<EventResponseDTO>> getByEstablishment(@PathVariable Long establishmentId) {
        return ResponseEntity.ok(eventService.getEventsByEstablishment(establishmentId));
    }

    // ─────────────────────────────────────────────
    // GET /api/events/status/{status}
    // Récupérer les événements par statut (DRAFT, PUBLISHED, CANCELLED)
    // ─────────────────────────────────────────────
    @GetMapping("/status/{status}")
    public ResponseEntity<List<EventResponseDTO>> getByStatus(@PathVariable EventStatus status) {
        return ResponseEntity.ok(eventService.getEventsByStatus(status));
    }

    // ─────────────────────────────────────────────
    // PUT /api/events/{id}
    // Mettre à jour un événement
    // ─────────────────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<EventResponseDTO> updateEvent(
            @PathVariable Long id,
            @Valid @RequestBody EventRequestDTO dto) {
        return ResponseEntity.ok(eventService.updateEvent(id, dto));
    }

    // ─────────────────────────────────────────────
    // PATCH /api/events/{id}/status
    // Changer uniquement le statut d'un événement
    // ─────────────────────────────────────────────
    @PatchMapping("/{id}/status")
    public ResponseEntity<EventResponseDTO> changeStatus(
            @PathVariable Long id,
            @RequestParam EventStatus newStatus) {
        return ResponseEntity.ok(eventService.changeStatus(id, newStatus));
    }

    // ─────────────────────────────────────────────
    // DELETE /api/events/{id}
    // Supprimer un événement (seulement si DRAFT)
    // ─────────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable Long id) {
        eventService.deleteEvent(id);
        return ResponseEntity.noContent().build();
    }
    // Ajouter dans EventController.java

    // ─────────────────────────────────────────────────────────
// GET /api/events/my-events/{userId}
// Vue étudiant / professeur
// Retourne tous les events auxquels l'utilisateur a été invité
// Chaque event contient le statut d'invitation personnel
// (PENDING / ACCEPTED / REJECTED + rôle + message)
// ─────────────────────────────────────────────────────────
    @GetMapping("/my-events/{userId}")
    public ResponseEntity<List<MyEventResponseDTO>> getMyEvents(@PathVariable Long userId) {
        return ResponseEntity.ok(eventService.getMyEvents(userId));
    }

    // ─────────────────────────────────────────────────────────
// POST /api/events/filter
// Filtrer les events avec n'importe quelle combinaison de critères
// Tous les champs du body sont optionnels
// Un champ absent ou null = ce filtre est ignoré
//
// Exemples de body :
// {}                                    → tous les events
// { "title": "port" }                  → titre contient "port"
// { "type": "ONLINE" }                 → events en ligne
// { "status": "PUBLISHED" }            → events publiés
// { "dateFrom": "2025-06-01T00:00:00"} → à partir du 1er juin
// { "title": "hack", "type": "ONSITE", "status": "DRAFT" } → combiné
// ─────────────────────────────────────────────────────────
    @PostMapping("/filter")
    public ResponseEntity<List<EventResponseDTO>> filterEvents(
            @RequestBody EventFilterRequest filter) {
        return ResponseEntity.ok(eventService.filterEvents(filter));
    }

    // ─────────────────────────────────────────────────────────
    // POST /api/events/{eventId}/register/{userId}
    // Auto-inscription d'un utilisateur à un event PUBLIC
    // Crée une invitation ACCEPTED directement
    // ─────────────────────────────────────────────────────────
    @PostMapping("/{eventId}/register/{userId}")
    public ResponseEntity<MyEventResponseDTO> registerForEvent(
            @PathVariable Long eventId,
            @PathVariable Long userId) {
        return ResponseEntity.ok(eventService.registerForEvent(eventId, userId));
    }

    @GetMapping("/{id}/share-links")
    public ResponseEntity<Map<String, String>> getShareLinks(@PathVariable Long id) {
        Event event = eventService.findById(id); // your existing method
        Map<String, String> links = socialShareService.generateShareLinks(event);
        return ResponseEntity.ok(links);
    }

}
