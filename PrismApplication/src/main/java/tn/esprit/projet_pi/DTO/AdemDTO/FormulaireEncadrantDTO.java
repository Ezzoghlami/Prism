package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class FormulaireEncadrantDTO {
    private String nom;
    private String prenom;
    private String email;
    private String telephone;
    private String niveau;
    private String titreProjet;
    private String descriptionProjet;
    private List<Long> enseignantsChoisis;
    private Long idEtudiant;
    private Long idCandidature;
    private String cv;
}
