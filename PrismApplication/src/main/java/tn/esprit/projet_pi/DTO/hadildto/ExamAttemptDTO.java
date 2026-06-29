package tn.esprit.projet_pi.DTO.hadildto;

import lombok.Data;

@Data
public class ExamAttemptDTO {
    private Long idAttempt;
    private Long studentId;
    private Long examId;
    private String status;
    private int durationUsed;
    private boolean fraudFlag;
    private boolean submissionStatus;
    private java.time.LocalDateTime startTime;
    private java.time.LocalDateTime endTime;
    private int tabSwitchCount;
    private String writtenAnswer;
}