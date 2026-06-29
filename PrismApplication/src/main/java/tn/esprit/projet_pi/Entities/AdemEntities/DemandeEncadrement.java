package tn.esprit.projet_pi.Entities.AdemEntities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;


@Entity
@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class DemandeEncadrement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idDemande;

    @ManyToOne
    private User etudiant;

    @ManyToOne
    private User prof;

    @ManyToOne
    @JsonIgnore
    private CandidatureStage candidatureStage;

    private String titreProjet;
    private String emailE;
    private String telephoneE;

    @Column(columnDefinition = "LONGTEXT")
    private String descriptionProjet;

    @Column(columnDefinition = "LONGTEXT")
    private String cvFileStr;

    @Enumerated(EnumType.STRING)
    private StatusS status = StatusS.EN_ATTENTE;

    private java.time.LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = java.time.LocalDateTime.now();
    }
}
