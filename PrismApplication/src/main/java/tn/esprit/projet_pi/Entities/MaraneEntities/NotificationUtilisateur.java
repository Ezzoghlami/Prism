package tn.esprit.projet_pi.Entities.MaraneEntities;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Enums.MaraneEnums.NotificationStatut;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor


public class NotificationUtilisateur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String message;

    @Column(nullable = false)
    private LocalDateTime dateEnvoi;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationStatut statut = NotificationStatut.NON_LU;

    @ToString.Exclude
    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @PrePersist
    public void prePersist() {
        if (dateEnvoi == null) {
            dateEnvoi = LocalDateTime.now();
        }
        if (statut == null) {
            statut = NotificationStatut.NON_LU;
        }
    }
}