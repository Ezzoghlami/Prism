package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;


@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProfDemandeDTO {
    private Long idCanS;
    private String nomEtPrenom;
    private String email;
    private String telephone;
    private String titreProjet;
    private String description;
    private StatusS statusProf;
    private String cvs;
}
