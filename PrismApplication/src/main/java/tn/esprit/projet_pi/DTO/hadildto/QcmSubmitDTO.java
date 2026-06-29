package tn.esprit.projet_pi.DTO.hadildto;
import lombok.*;
import java.util.List;
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class QcmSubmitDTO {
    private Long attemptId;
    private List<StudentAnswerDTO> answers;

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class StudentAnswerDTO {
        private Long questionId;
        private Long choiceId;
    }
}
