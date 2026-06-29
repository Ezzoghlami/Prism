package tn.esprit.projet_pi.Entities.AdemEntities;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;

import java.util.Date;
@Entity
@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class CandidatureStage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idCanS;
    private Date dateCanS;
    @Enumerated(EnumType.STRING)
    private StatusS statusS;
    @Enumerated(EnumType.STRING)
    private StatusS statusProf;
    @Transient
    private String nom;
    @Transient
    private String prenom;
    @Column(columnDefinition="LONGTEXT")
    private String cvs;
    @Column(columnDefinition="LONGTEXT")
    private String lettreMotivS;


    @JsonIgnore
    @ManyToOne
    Stage stage;

    @ManyToOne(cascade = CascadeType.ALL)
    User etudiant;
}
