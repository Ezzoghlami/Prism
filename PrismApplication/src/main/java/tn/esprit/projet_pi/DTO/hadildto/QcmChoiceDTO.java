package tn.esprit.projet_pi.DTO.hadildto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class QcmChoiceDTO {
    private Long id;
    private String choiceText;
    // ⚠️ isCorrect NON envoyé à l'étudiant — seulement au prof
}
