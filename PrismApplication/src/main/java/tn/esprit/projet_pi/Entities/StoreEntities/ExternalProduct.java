package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Enums.StoreEnums.ImportStatus;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "external_products", indexes = {
        @Index(name = "idx_external_products_status", columnList = "status"),
        @Index(name = "idx_external_products_created_at", columnList = "createdAt")
})
public class ExternalProduct {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String externalName;

    @Column(nullable = false)
    private String externalCategory;

    @Column(nullable = false)
    private double externalPrice;

    private String externalImageUrl;

    @Column(nullable = false)
    private String source;

    private Double externalRating;

    private Integer externalSalesCount;

    private Double aiScore;

    @Column(length = 500)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ImportStatus status;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    private LocalDateTime approvedAt;
    private LocalDateTime publishedAt;
    private Integer publishedProductId;

    @PrePersist
    public void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = ImportStatus.PENDING;
        }
    }
}
