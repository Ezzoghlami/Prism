package tn.esprit.projet_pi.DTO.mohamedDto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Body for {@code POST /api/ai/ask} (camelCase, as sent by Angular).
 * Converted to snake_case for the Python FastAPI {@code AskRequest}.
 */
@Data
public class RagAskRequest {

    @NotBlank
    private String question;

    @JsonAlias("student_id")
    private Long studentId;
    @JsonAlias("establishment_id")
    private Long establishmentId;
    @JsonAlias("teacher_id")
    private Long teacherId;
    @JsonAlias("class_name")
    private String className;
    private String level;

    public Map<String, Object> toPythonMap() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("question", question);
        if (studentId != null) {
            m.put("student_id", studentId);
        }
        if (establishmentId != null) {
            m.put("establishment_id", establishmentId);
        }
        if (teacherId != null) {
            m.put("teacher_id", teacherId);
        }
        if (className != null && !className.isBlank()) {
            m.put("class_name", className);
        }
        if (level != null && !level.isBlank()) {
            m.put("level", level);
        }
        return m;
    }
}
