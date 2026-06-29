//l'admin confirme son choix

package tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomAssignRequestDTO {

    // L'événement auquel on assigne les salles
    private Long eventId;

    // IDs des salles choisies par l'admin parmi les suggestions
    // 1 salle (SINGLE) ou 2-3 salles (COMBINATION)
    private List<Long> roomIds;
}