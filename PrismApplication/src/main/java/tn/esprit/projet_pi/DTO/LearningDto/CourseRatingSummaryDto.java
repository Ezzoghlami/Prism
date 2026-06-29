package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class CourseRatingSummaryDto {
    private Long courseId;
    private double averageRating;
    private long totalReviews;
}
