//réponse complète au frontend

package tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomSuggestionResponseDTO {

    // Suggestions disponibles à la date demandée
    private List<RoomSuggestionDTO> availableSuggestions;

    // true = au moins une suggestion disponible à cette date/heure
    private boolean hasAvailableSuggestions;

    // Message d'avertissement si aucune salle disponible
    // ex: "Aucune salle disponible à 14h00. Les salles sont libres à partir de 16h00."
    private String adviceMessage;

    // Suggestions alternatives si aucune dispo à l'heure exacte
    // Avec les heures auxquelles elles deviennent libres
    private List<RoomAlternativeDTO> alternatives;
}
