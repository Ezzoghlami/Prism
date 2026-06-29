//une salle simplifiée
package tn.esprit.projet_pi.DTO.Event.EventRoom_SuggestionRoom;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RoomSummaryDTO {

    private Long id;
    private String name;
    private int capacity;
    private Integer floor;
    private String building;
    private Boolean hasProjector;
    private Boolean hasComputers;
}