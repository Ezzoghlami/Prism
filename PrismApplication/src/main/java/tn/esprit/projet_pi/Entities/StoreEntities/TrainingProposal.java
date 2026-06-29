package tn.esprit.projet_pi.Entities.StoreEntities;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "training_proposals", indexes = {
        @Index(name = "idx_training_proposals_status", columnList = "status"),
        @Index(name = "idx_training_proposals_teacher", columnList = "teacher_id")
})
public class TrainingProposal {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private User teacher;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 4000)
    private String description;

    private String imageName;

    @Column(nullable = false)
    private double price;

    private String formatLabel;
    private String packLabel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private TrainingProposalStatus status;

    @Column(length = 1000)
    private String rejectionReason;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime reviewedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    private User reviewedBy;

    private Integer publishedProductId;

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (updatedAt == null) {
            updatedAt = now;
        }
        if (status == null) {
            status = TrainingProposalStatus.PENDING;
        }
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
