package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UploadedFileResponse {
    /** URL absolue pour ouvrir ou télécharger le fichier (ex. http://localhost:8080/files/candidatures/....pdf) */
    private String url;
}
