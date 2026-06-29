//une suggestion (salle unique ou combinaison)

package tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom;



import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomSuggestionDTO {

    // "SINGLE" ou "COMBINATION"
    private String suggestionType;

    // Liste des salles dans cette suggestion
    // 1 salle si SINGLE, 2-3 salles si COMBINATION
    private List<RoomSummaryDTO> rooms;

    // Capacité totale de cette suggestion
    private int totalCapacity;

    // true = toutes les salles sont libres à l'eventDate
    private boolean available;
}