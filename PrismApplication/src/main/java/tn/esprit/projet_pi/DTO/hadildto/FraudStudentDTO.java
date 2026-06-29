package tn.esprit.projet_pi.DTO.hadildto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class FraudStudentDTO {
    private Long attemptId;
    private Long studentId;
    private String studentFirstName;
    private String studentLastName;
    private Long examId;
    private String examTitle;
    private Long classId;
    private String className;
    private int tabSwitches;
    private LocalDateTime dateOfFraud;
}
