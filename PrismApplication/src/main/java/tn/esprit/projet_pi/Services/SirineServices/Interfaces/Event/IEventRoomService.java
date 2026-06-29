package tn.esprit.projet_pi.Services.SirineServices.Interfaces.Event;


import tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom.*;

public interface IEventRoomService {

    // Suggérer les salles disponibles pour un événement
    // Basé sur : establishment + maxParticipants + eventDate
    // Retourne singles + combinations + alternatives si rien dispo
    RoomSuggestionResponseDTO suggestRooms(Long eventId);

    // Admin confirme son choix de salles
    // Sauvegarde EventRoom + met à jour Event.location
    EventRoomResponseDTO assignRooms(RoomAssignRequestDTO dto);

    // Voir les salles assignées à un événement
    EventRoomResponseDTO getAssignedRooms(Long eventId);

    // Réassigner des salles différentes (supprime et recrée)
    EventRoomResponseDTO reassignRooms(RoomAssignRequestDTO dto);
}