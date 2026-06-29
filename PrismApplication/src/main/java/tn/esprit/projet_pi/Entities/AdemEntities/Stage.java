package tn.esprit.projet_pi.Entities.AdemEntities;

import jakarta.persistence.*;
import lombok.*;
import tn.esprit.projet_pi.Enums.AdemEnums.NiveauEtude;
import tn.esprit.projet_pi.Enums.AdemEnums.TypeStage;


import java.util.Date;
import java.util.Set;

@Entity
@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class Stage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idStageS;
    private String titreS;
    private String descriptionS;
    private Date dateDS;
    private Date dateFS;
    private int dureeS;
    private String lieuS;
    @Enumerated(EnumType.STRING)
    private TypeStage typeStage;
    @Enumerated(EnumType.STRING)
    private NiveauEtude niveauEtudeS;
    private  String compRequisS;
    @Transient
    private String source;

    @ManyToOne
    Entreprise entreprise;

    @OneToMany(cascade = CascadeType.ALL,mappedBy = "stage")
    private Set<CandidatureStage> candidatureStages ;

}
