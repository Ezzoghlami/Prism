package tn.esprit.projet_pi.DTO.Event.InvitationRespond_rej_acc;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class BulkInviteRequestDTO {
    private Long eventId;
    private List<HostInvitationEntry> invitations;
}
