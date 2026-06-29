package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
public class CourseReviewsListDto {
    private Long courseId;
    private double averageRating;
    private long totalReviews;
    private List<CourseReviewResponseDto> reviews;
}
