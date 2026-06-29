// tn/esprit/DTOs/Event/EventTargetRequestDTO.java
package tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventTargetRequestDTO {

    // L'événement concerné (déjà créé, visibility = TARGETED)
    private Long eventId;

    // ─── PARTIE ÉTUDIANTS ───
    // Les deux doivent être fournis ensemble si on cible des étudiants
    // departmentId : un des départements de l'établissement de l'événement
    // levels       : un ou plusieurs niveaux disponibles dans cet établissement
    private Long departmentId;
    private List<String> levels;

    // ─── PARTIE PROFESSEURS ───
    // IDs des matières enseignées dans l'établissement de l'événement
    // Tous les profs qui enseignent ces matières seront ciblés
    private List<Long> courseIds;

    // Rôle par défaut pour tous les utilisateurs ciblés
    // L'admin peut modifier individuellement dans la preview avant envoi
    private String roleInEvent;
}