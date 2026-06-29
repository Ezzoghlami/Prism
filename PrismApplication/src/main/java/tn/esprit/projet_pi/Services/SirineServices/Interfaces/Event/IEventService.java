package tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event;

import tn.esprit.projet_pi.DTO.Event.EventEntity.*;
import tn.esprit.projet_pi.DTO.Event.EventFilterRequest;
import tn.esprit.projet_pi.DTO.Event.MyEventResponseDTO;
import tn.esprit.projet_pi.Entities.Event.Event;
import tn.esprit.projet_pi.Enums.Event.*;

import java.util.List;

public interface IEventService {

    // Création directe par l'admin — validation complète
    EventResponseDTO createEvent(EventRequestDTO dto);

    // Création depuis une suggestion approuvée — validation légère
    // meetingLink et location null, complétés par l'admin via PUT après
    EventResponseDTO createEventFromSuggestion(EventRequestDTO dto);

    EventResponseDTO getEventById(Long id);
    List<EventResponseDTO> getAllEvents();
    List<EventResponseDTO> getEventsByEstablishment(Long establishmentId);
    List<EventResponseDTO> getEventsByStatus(EventStatus status);
    EventResponseDTO updateEvent(Long id, EventRequestDTO dto);

    // Validation complète uniquement lors du passage à PUBLISHED
    EventResponseDTO changeStatus(Long id, EventStatus newStatus);

    void deleteEvent(Long id);

    // Ajouter dans IEventService.java

    // Récupérer tous les events auxquels l'utilisateur a été invité
    // Retourne les events avec le statut d'invitation personnel de cet utilisateur
    List<MyEventResponseDTO> getMyEvents(Long userId);

    // Filtrer les events avec n'importe quelle combinaison de critères
    // Tous les paramètres sont optionnels — null = ignoré
    List<EventResponseDTO> filterEvents(EventFilterRequest filter);

    // Auto-register a user as PARTICIPANT for a PUBLIC event (self-registration)
    MyEventResponseDTO registerForEvent(Long eventId, Long userId);

    // Find event entity by ID
    Event findById(Long id);
}