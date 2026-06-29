package tn.esprit.projet_pi.Entities.AdemEntities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import java.time.LocalDateTime;

import java.util.Set;

@Entity
@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class Entreprise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idEntreprise;

    private String nomE;
    private String adresseE;

    @Column(unique = true)
    private String emailE;

    private String telephoneE;
    private String secteurActiviteE;
    private String descriptionE;
    private String mdp;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatut statut = UserStatut.PENDING;

    @Column(name = "photo_logo", columnDefinition = "LONGTEXT")
    private String logoPath;  // optionnel

    @Column(name = "legal_doc_path", columnDefinition = "LONGTEXT")
    private String legalDocPath;

    private LocalDateTime dateInscription;

    @PrePersist
    public void prePersist() {
        if (dateInscription == null) dateInscription = LocalDateTime.now();
    }

    /*@JsonIgnore
    @OneToMany(cascade = CascadeType.ALL, mappedBy = "entreprise")
    private Set<Stage> stages;*/
    @JsonIgnore
    @OneToMany(cascade = CascadeType.ALL,mappedBy = "entreprise")
    private Set<Stage> stages;

}