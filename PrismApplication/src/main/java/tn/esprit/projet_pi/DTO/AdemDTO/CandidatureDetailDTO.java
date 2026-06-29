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
public class CandidatureDetailDTO {
    private Long idCanS;
    private String titreStage;
    private Date dateCanS;
    private StatusS statusS;
    private StatusS statusProf;
    /** Contenu tel qu’en base (souvent data URL base64 issu du formulaire). */
    private String cvs;
    private String lettreMotivS;
}
