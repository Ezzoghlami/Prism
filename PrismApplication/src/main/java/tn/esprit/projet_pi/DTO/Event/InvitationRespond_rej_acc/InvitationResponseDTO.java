//réponse retournée après traitement

package tn.esprit.projet_pi.DTO.Event.InvitationRespond_rej_acc;

import lombok.*;
import tn.esprit.projet_pi.Enums.Event.*;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InvitationResponseDTO {

    private Long idInvitation;

    // Infos de l'event lié à cette invitation
    private Long eventId;
    private String eventTitle;
    private String eventLocation;       // null si ONLINE
    private String eventMeetingLink;    // null si ONSITE
    private LocalDateTime eventDate;

    // Infos du user invité
    private Long userId;
    private String userFullName;

    // HOST ou PARTICIPANT
    private InvitationRole roleInEvent;

    // PENDING / ACCEPTED / REJECTED
    private InvitationStatus status;

    private LocalDateTime sentAt;
    private LocalDateTime responseDate;

    // Message personnalisé de l'invitation
    private String description;

    // true si cette réponse a déclenché l'auto-publication de l'event
    // Permet au frontend d'afficher un message approprié
    private boolean eventAutoPublished;
}