package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "store_user_activity",
        indexes = {
                @Index(name = "idx_store_activity_last_seen", columnList = "lastSeenAt"),
                @Index(name = "idx_store_activity_user_id", columnList = "userId")
        },
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_store_activity_user_session", columnNames = {"userId", "sessionId"})
        }
)
public class StoreUserActivity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 255)
    private String userEmail;

    @Column(nullable = false, length = 255)
    private String userName;

    @Column(length = 64)
    private String userRole;

    @Column(nullable = false, length = 120)
    private String sessionId;

    @Column(nullable = false, length = 500)
    private String currentPath;

    @Column(nullable = false)
    private LocalDateTime firstSeenAt;

    @Column(nullable = false)
    private LocalDateTime lastSeenAt;
}
