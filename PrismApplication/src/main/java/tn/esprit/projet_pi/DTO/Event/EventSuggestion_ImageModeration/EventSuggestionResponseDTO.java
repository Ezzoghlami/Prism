// tn/esprit/DTOs/Event/EventSuggestionResponseDTO.java
package tn.esprit.projet_pi.DTO.Event.EventSuggestion_ImageModeration;

import lombok.*;
import tn.esprit.projet_pi.Enums.Event.*;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class EventSuggestionResponseDTO {

    private Long idEventSuggestion;
    private String title;
    private String description;
    private EventType type;
    private Boolean isPaid;
    private Double pricePerTicket;
    private Integer maxTickets;
    private Long establishmentId;
    private String establishmentName;
    private LocalDateTime eventDate;
    private String imageUrl;

    // PENDING → modération en cours
    // SAFE    → image approuvée, suggestion soumise à l'admin
    // BLOCKED → image refusée, jamais soumise à l'admin
    private ImageModerationStatus imageModerationStatus;

    // true uniquement quand imageModerationStatus = SAFE
    private Boolean isVisibleToAdmin;

    // PENDING → en attente décision admin
    // APPROVED → admin a approuvé, Event DRAFT créé
    // REJECTED → admin a refusé
    private SuggestionStatus status;

    // Commentaire du proposeur OU motif de refus de l'admin
    private String proposerComment;

    private String proposedByName;
    private String emailProposer;
    private LocalDateTime createdAt;
}