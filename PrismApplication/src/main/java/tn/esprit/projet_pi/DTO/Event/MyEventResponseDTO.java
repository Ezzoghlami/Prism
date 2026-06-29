package tn.esprit.projet_pi.DTO.Event;

import com.fasterxml.jackson.annotation.JsonGetter;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;
import tn.esprit.projet_pi.Enums.Event.*;

import java.time.LocalDateTime;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MyEventResponseDTO {

    // ── Event info ────────────────────────────────────────────
    @JsonProperty("eventId")
    private Long eventId;
    private String title;
    private String description;
    private String establishmentName;
    private EventType type;
    private EventEnvironment eventEnvironment;
    private EventVisibility visibility;
    private Boolean isPaid;
    private Double pricePerTicket;
    private Integer maxTickets;
    private Integer maxHosts;
    private Integer maxParticipants;
    private String location;          // null if ONLINE
    private String meetingLink;       // null if ONSITE
    private EventStatus status;  // DRAFT / PUBLISHED / CANCELLED
    private LocalDateTime eventDate;
    private String imageUrl;
    private int acceptedParticipants;
    private int acceptedHosts;

    // ── Invitation info specific to THIS user ─────────────────
    private Long invitationId;
    // HOST ou PARTICIPANT
    private InvitationRole roleInEvent;
    // PENDING / ACCEPTED / REJECTED — the user's own response
    private InvitationStatus invitationStatus;
    
    // UI Specific fields
    private String participationStatus;
    private boolean participant;
    private boolean host;
    
    private boolean invitedAsParticipant;
    private boolean invitedAsHost;

    private LocalDateTime sentAt;
    private LocalDateTime responseDate;
    private String description_invitation; // personalized message
}
