//confirmation d'assignation

package tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventRoomResponseDTO {

    private Long eventId;
    private String eventTitle;

    // Salles assignées à cet événement
    private List<RoomSummaryDTO> assignedRooms;

    // Capacité totale des salles assignées
    private int totalCapacity;

    // Lieu généré automatiquement depuis les noms des salles
    // Stocké aussi dans Event.location
    private String location;
}