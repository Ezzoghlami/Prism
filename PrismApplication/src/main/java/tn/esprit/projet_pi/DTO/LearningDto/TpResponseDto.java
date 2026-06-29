package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import tn.esprit.projet_pi.Enums.LearningEnums.TpSubmissionStatus;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class TpResponseDto {
    private Long id;
    private Long chapterId;
    private String title;
    private String instructions;
    private LocalDateTime deadline;
    private String fileUrl;
    private String fileName;
    private boolean submitted;
    private TpSubmissionStatus submissionStatus;
    private Double grade;
    private String feedback;
    private int submissionVersion;
}
