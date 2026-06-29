package tn.esprit.projet_pi.Entities.Event;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Enums.Event.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "event_suggestions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventSuggestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_eventsuggestion")
    private Long idEventSuggestion;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventType type;

    private Boolean isPaid = false;

    private Double pricePerTicket;

    private Integer maxTickets;

    // utilisé seulement si visibility = TARGETED
    @ManyToOne
    @JoinColumn(name = "establishment_id")
    private Establishment establishment;

    @Column(nullable = false)
    private LocalDateTime eventDate;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ImageModerationStatus imageModerationStatus = ImageModerationStatus.PENDING;

    @Column(nullable = false)
    private Boolean isVisibleToAdmin = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SuggestionStatus status = SuggestionStatus.PENDING;

    @Column(columnDefinition = "TEXT")
    private String proposerComment;

    @ManyToOne
    @JoinColumn(name = "proposed_by", nullable = false)
    private User proposedBy;

    @Column(name = "email_proposer", nullable = false)
    private String emailProposer;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}