package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tn.esprit.projet_pi.Enums.AdemEnums.StatusS;


import java.util.Date;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CandidatureEntrepriseListDTO {
    private Long idCanS;
    private Date dateCanS;
    private String titreStage;
    private StatusS statusS;
}
