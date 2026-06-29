// tn/esprit/DTOs/Event/EventRequestDTO.java
package tn.esprit.projet_pi.DTO.Event.EventEntity;

import jakarta.validation.constraints.Future;
import lombok.*;
import tn.esprit.projet_pi.Enums.Event.*;


import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventRequestDTO {

    // Titre obligatoire
    private String title;

    // Description détaillée de l'événement
    private String description;

    // ID de l'établissement concerné
    private Long establishmentId;

    // ONLINE ou ONSITE
    private EventType type;

    // INDOOR ou OUTDOOR
    private EventEnvironment eventEnvironment;

    // PUBLIC ou TARGETED
    private EventVisibility visibility;

    // true si l'événement est payant
    private Boolean isPaid;

    // Prix du billet si isPaid = true
    private Double pricePerTicket;

    // Nombre max de billets disponibles
    private Integer maxTickets;

    // Nombre max d'hôtes (organisateurs)
    private Integer maxHosts;

    // Nombre max de participants
    private Integer maxParticipants;

    // Lieu physique (utilisé si ONSITE)
    private String location;

    // Lien de réunion (utilisé si ONLINE)
    private String meetingLink;

    // Date de l'événement
    @Future
    private LocalDateTime eventDate;

    // URL de l'image de l'événement
    private String imageUrl;

    // Statut de l'événement
    private EventStatus status;

    // ID de l'utilisateur qui crée l'événement
    private Long createdById;
}