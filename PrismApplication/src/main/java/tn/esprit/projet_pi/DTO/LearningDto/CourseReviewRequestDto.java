package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CourseReviewRequestDto {
    private Integer rating;
    private String comment;
}
