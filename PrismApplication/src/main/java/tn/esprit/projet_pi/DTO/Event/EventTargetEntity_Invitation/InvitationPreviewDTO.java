// tn/esprit/DTOs/Event/InvitationPreviewDTO.java
package tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation;

import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InvitationPreviewDTO {

    private Long userId;
    private String userFullName;
    private String userEmail;

    // "STUDENT" ou "TEACHER"
    private String userType;

    // HOST ou PARTICIPANT
    private String roleInEvent;

    // ── Infos réelles de l'événement ──────────────────────────
    // Ces champs sont affichés dans la preview pour que l'admin
    // voie exactement ce que chaque invité va recevoir

    // Date de l'événement
    private LocalDateTime eventDate;

    // Lieu physique si ONSITE — null si ONLINE
    private String location;

    // Lien de réunion si ONLINE — null si ONSITE
    private String meetingLink;

    // Message personnalisé (modifiable par l'admin avant envoi)
    private String description;

    // true = sera envoyé | false = exclu par l'admin
    private boolean included;
}