// tn/esprit/DTOs/Event/InvitationItemDTO.java
package tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InvitationItemDTO {

    // ID de l'utilisateur à inviter
    private Long userId;

    // Rôle final (peut avoir été modifié par l'admin dans la preview)
    private String roleInEvent;

    // Description/message personnalisé pour cette invitation
    private String description;
}