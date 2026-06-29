package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
public class CourseReviewResponseDto {
    private Long id;
    private Long courseId;
    private Long studentId;
    private String studentName;
    private int rating;
    private String comment;
    private LocalDateTime createdAt;
    private boolean mine;
}
