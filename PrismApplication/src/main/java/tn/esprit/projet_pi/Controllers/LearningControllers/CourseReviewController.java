package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.LearningDto.CourseRatingSummaryDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewResponseDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewsListDto;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ICourseReviewService;

@RestController
@RequestMapping("/api/learning/courses/{courseId}/reviews")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class CourseReviewController {

    private final ICourseReviewService courseReviewService;

    @PostMapping
    public CourseReviewResponseDto addReview(@PathVariable Long courseId, @RequestBody CourseReviewRequestDto request) {
        return courseReviewService.addReview(courseId, request);
    }

    @PutMapping("/me")
    public CourseReviewResponseDto updateReview(@PathVariable Long courseId, @RequestBody CourseReviewRequestDto request) {
        return courseReviewService.updateReview(courseId, request);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReview(@PathVariable Long courseId) {
        courseReviewService.deleteReview(courseId);
    }

    @GetMapping
    public CourseReviewsListDto getReviewsByCourse(@PathVariable Long courseId) {
        return courseReviewService.getReviewsByCourse(courseId);
    }

    @GetMapping("/average")
    public CourseRatingSummaryDto getAverageRating(@PathVariable Long courseId) {
        return courseReviewService.getAverageRatingByCourse(courseId);
    }
}
