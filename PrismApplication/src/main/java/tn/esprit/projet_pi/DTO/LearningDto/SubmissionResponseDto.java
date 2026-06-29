package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;
import tn.esprit.projet_pi.Enums.LearningEnums.TpSubmissionStatus;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class SubmissionResponseDto {
    private Long id;
    private Long tpId;
    private Long studentId;
    private String studentName;
    private String fileUrl;
    private String fileName;
    private LocalDateTime submittedAt;
    private Double grade;
    private String feedback;
    private TpSubmissionStatus status;
    private int version;
}
