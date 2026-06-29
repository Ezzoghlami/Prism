// tn/esprit/DTOs/Event/EventTargetResponseDTO.java
package tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventTargetResponseDTO {

    private Long idTarget;

    // Titre de l'événement pour contexte
    private String eventTitle;

    // ─── Critères étudiants ───
    private Long departmentId;
    private String departmentName;
    private List<String> levels;

    // ─── Critères professeurs ───
    private List<Long> courseIds;
    private List<String> courseNames;

    // ─── Stats de matching ───
    private int totalStudentsMatched;
    private int totalTeachersMatched;
    private int totalMatched;
}