//ce que le user envoie pour répondre

package tn.esprit.projet_pi.DTO.Event.InvitationRespond_rej_acc;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InvitationResponseRequestDTO {

    // ID de l'invitation à laquelle le user répond
    private Long invitationId;

    // ID du user qui répond
    // Vérifié contre invitation.user.id pour éviter qu'un user
    // réponde à l'invitation d'un autre
    private Long userId;

    // ACCEPTED ou REJECTED uniquement
    private String status;
}