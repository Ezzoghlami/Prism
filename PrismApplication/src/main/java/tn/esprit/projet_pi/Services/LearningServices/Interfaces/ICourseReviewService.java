package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import tn.esprit.projet_pi.DTO.LearningDto.CourseRatingSummaryDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewResponseDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewsListDto;

public interface ICourseReviewService {

    CourseReviewResponseDto addReview(Long courseId, CourseReviewRequestDto request);

    CourseReviewResponseDto updateReview(Long courseId, CourseReviewRequestDto request);

    void deleteReview(Long courseId);

    CourseReviewsListDto getReviewsByCourse(Long courseId);

    CourseRatingSummaryDto getAverageRatingByCourse(Long courseId);
}
