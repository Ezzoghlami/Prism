package tn.esprit.projet_pi.Entities.MaraneEntities;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "login_attempt", indexes = {
        @Index(name = "idx_login_attempt_email", columnList = "email"),
        @Index(name = "idx_login_attempt_ip", columnList = "ip_address"),
        @Index(name = "idx_login_attempt_time", columnList = "attempt_time")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LoginAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    @Column(name = "ip_address", length = 45) // IPv6 support
    private String ipAddress;

    @Column(name = "user_agent", length = 512)
    private String userAgent;

    @Column(name = "attempt_time", nullable = false)
    private LocalDateTime attemptTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "attempt_status", nullable = false)
    private AttemptStatus status;

    @Column(name = "failure_reason", length = 255)
    private String failureReason;

    @Column(name = "blocked")
    private boolean blocked = false;

    @Column(name = "location", length = 255)
    private String location; // optionnel: géolocalisation IP

    public enum AttemptStatus {
        SUCCESS, FAILURE, BLOCKED
    }

    @PrePersist
    public void prePersist() {
        if (attemptTime == null) attemptTime = LocalDateTime.now();
    }
}