package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "store_daily_visitor",
        indexes = {
                @Index(name = "idx_store_daily_visitor_date", columnList = "visitDate")
        },
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_store_daily_visitor_user_date", columnNames = {"userId", "visitDate"})
        }
)
public class StoreDailyVisitor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 255)
    private String userEmail;

    @Column(nullable = false, length = 255)
    private String userName;

    @Column(nullable = false)
    private LocalDate visitDate;

    @Column(nullable = false)
    private LocalDateTime firstSeenAt;
}
