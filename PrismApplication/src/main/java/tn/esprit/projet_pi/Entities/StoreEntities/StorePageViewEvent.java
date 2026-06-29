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
        name = "store_page_view_event",
        indexes = {
                @Index(name = "idx_store_page_view_event_at", columnList = "eventAt"),
                @Index(name = "idx_store_page_view_user", columnList = "userId"),
                @Index(name = "idx_store_page_view_product", columnList = "productId")
        }
)
public class StorePageViewEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 120)
    private String sessionId;

    @Column(nullable = false, length = 500)
    private String path;

    @Column
    private Integer productId;

    @Column(length = 255)
    private String productName;

    @Column(nullable = false)
    private LocalDateTime eventAt;
}
