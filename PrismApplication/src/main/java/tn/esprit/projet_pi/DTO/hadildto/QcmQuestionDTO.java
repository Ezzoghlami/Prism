package tn.esprit.projet_pi.DTO.hadildto;

import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class QcmQuestionDTO {
    private Long id;
    private String questionText;
    private int points;
    private List<QcmChoiceDTO> choices;
}
