// tn/esprit/DTOs/Event/InvitationSendRequestDTO.java
package tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InvitationSendRequestDTO {

    // L'événement concerné
    private Long eventId;

    // Liste finale après review de l'admin
    // Contient uniquement les utilisateurs que l'admin a gardé (included = true)
    // Chaque item peut avoir un rôle et une description personnalisés
    private List<InvitationItemDTO> invitations;
}