//suggestion alternative avec heure de disponibilité

package tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom;

import lombok.*;
import java.time.LocalTime;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomAlternativeDTO {

    // Salles de cette alternative
    private List<RoomSummaryDTO> rooms;

    // Capacité totale
    private int totalCapacity;

    // Heure à partir de laquelle cette combinaison devient disponible
    private LocalTime availableFrom;

    // Message pour l'admin
    // ex: "Salle A101 disponible à partir de 16h00"
    private String message;
}