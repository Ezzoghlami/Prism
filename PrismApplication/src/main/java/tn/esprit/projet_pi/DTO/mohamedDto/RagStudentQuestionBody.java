package tn.esprit.projet_pi.DTO.mohamedDto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * Body for {@code POST /api/ai/ask/student/{studentId}} — mirrors Python
 * {@code POST /ask/student/{student_id}} with a question string.
 */
@Data
public class RagStudentQuestionBody {

    @NotBlank
    private String question;
}
