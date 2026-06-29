// tn/esprit/DTOs/Event/EventResponseDTO.java
package tn.esprit.projet_pi.DTO.Event.EventEntity;

import lombok.*;
import tn.esprit.projet_pi.Enums.Event.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventResponseDTO {

    private Long idEvent;
    private String title;
    private String description;

    // Nom de l'établissement (pas l'objet entier pour éviter les boucles JSON)
    private String establishmentName;
    private Long establishmentId;

    private EventType type;
    private EventEnvironment eventEnvironment;
    private EventVisibility visibility;

    private Boolean isPaid;
    private Double pricePerTicket;
    private Integer maxTickets;
    private Integer maxHosts;
    private Integer maxParticipants;

    private String location;
    private String meetingLink;

    // Statut actuel : DRAFT, PUBLISHED, CANCELLED
    private EventStatus status;

    // Nom complet du créateur
    private String createdByName;

    private LocalDateTime createdAt;
    private LocalDateTime eventDate;
    private String imageUrl;

    // Nombre d'invitations acceptées en temps réel
    private int acceptedParticipants;
    private int acceptedHosts;
}