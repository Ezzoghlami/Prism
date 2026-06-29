package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.DTO.LearningDto.CourseRatingSummaryDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewRequestDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewResponseDto;
import tn.esprit.projet_pi.DTO.LearningDto.CourseReviewsListDto;
import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.Learning.CourseReview;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Repositories.LearningRepositories.CourseReviewRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.TeacherCourseClassLearningRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ICourseReviewService;
import tn.esprit.projet_pi.Services.StoreServices.Implementations.StoreSecurityService;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CourseReviewServiceImpl implements ICourseReviewService {

    private final CourseReviewRepository courseReviewRepository;
    private final CourseRepository courseRepository;
    private final TeacherCourseClassLearningRepository teacherCourseClassRepository;
    private final StoreSecurityService storeSecurityService;

    @Override
    @Transactional
    public CourseReviewResponseDto addReview(Long courseId, CourseReviewRequestDto request) {
        validateRequest(request);
        User student = requireStudent();
        Course course = findCourse(courseId);
        ensureStudentEnrolled(student, courseId);

        if (courseReviewRepository.existsByCourseIdAndStudentId(courseId, student.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reviewed this course. Use update instead.");
        }

        CourseReview review = CourseReview.builder()
                .course(course)
                .student(student)
                .rating(request.getRating())
                .comment(normalizeComment(request.getComment()))
                .build();

        return toDto(courseReviewRepository.save(review), student.getId());
    }

    @Override
    @Transactional
    public CourseReviewResponseDto updateReview(Long courseId, CourseReviewRequestDto request) {
        validateRequest(request);
        User student = requireStudent();
        findCourse(courseId);
        ensureStudentEnrolled(student, courseId);

        CourseReview review = courseReviewRepository.findByCourseIdAndStudentId(courseId, student.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found for this course"));

        review.setRating(request.getRating());
        review.setComment(normalizeComment(request.getComment()));
        return toDto(courseReviewRepository.save(review), student.getId());
    }

    @Override
    @Transactional
    public void deleteReview(Long courseId) {
        User student = requireStudent();
        findCourse(courseId);

        CourseReview review = courseReviewRepository.findByCourseIdAndStudentId(courseId, student.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found for this course"));

        courseReviewRepository.delete(review);
    }

    @Override
    @Transactional(readOnly = true)
    public CourseReviewsListDto getReviewsByCourse(Long courseId) {
        findCourse(courseId);
        // currentUser is optional for listing reviews – unauthenticated requests see mine=false
        Long currentUserId = currentUserIdOrNull();
        List<CourseReviewResponseDto> reviews = courseReviewRepository.findByCourseIdOrderByCreatedAtDesc(courseId)
                .stream()
                .map(r -> toDto(r, currentUserId))
                .toList();
        return buildListDto(courseId, reviews);
    }

    @Override
    @Transactional(readOnly = true)
    public CourseRatingSummaryDto getAverageRatingByCourse(Long courseId) {
        findCourse(courseId);
        return buildSummary(courseId);
    }

    private Course findCourse(Long courseId) {
        return courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found: " + courseId));
    }

    private User requireStudent() {
        User user = storeSecurityService.currentUser();
        if (user.getRole() != Role.ETUDIANT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can manage course reviews");
        }
        return user;
    }

    private void ensureStudentEnrolled(User student, Long courseId) {
        // Check via classId-based lookup first
        List<TeacherCourseClass> sessions = teacherCourseClassRepository.findByStudentId(student.getId());
        boolean enrolled = sessions.stream()
                .anyMatch(s -> s.getCourse() != null && courseId.equals(s.getCourse().getId()));
        if (!enrolled) {
            // Fallback: check if any TeacherCourseClass exists for this courseId (regardless of class link)
            List<TeacherCourseClass> courseSessions = teacherCourseClassRepository.findByCourseId(courseId);
            if (courseSessions.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not enrolled in this course");
            }
            // If there are sessions for this course but none match the student's class,
            // allow the review if student has classId null (no class assigned)
            if (student.getClassId() != null) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not enrolled in this course");
            }
        }
    }

    private void validateRequest(CourseReviewRequestDto request) {
        if (request == null || request.getRating() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating is required");
        }
        if (request.getRating() < 1 || request.getRating() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }
        if (request.getComment() != null && request.getComment().length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment is too long (max 2000 characters)");
        }
    }

    private String normalizeComment(String comment) {
        if (comment == null) {
            return null;
        }
        String trimmed = comment.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private CourseReviewsListDto buildListDto(Long courseId, List<CourseReviewResponseDto> reviews) {
        CourseRatingSummaryDto summary = buildSummary(courseId);
        return CourseReviewsListDto.builder()
                .courseId(courseId)
                .averageRating(summary.getAverageRating())
                .totalReviews(summary.getTotalReviews())
                .reviews(reviews)
                .build();
    }

    private CourseRatingSummaryDto buildSummary(Long courseId) {
        Double avg = courseReviewRepository.averageRatingByCourseId(courseId);
        long count = courseReviewRepository.countByCourseId(courseId);
        return CourseRatingSummaryDto.builder()
                .courseId(courseId)
                .averageRating(avg == null ? 0d : Math.round(avg * 10.0) / 10.0)
                .totalReviews(count)
                .build();
    }

    private Long currentUserIdOrNull() {
        try {
            return storeSecurityService.currentUser().getId();
        } catch (Exception e) {
            return null;
        }
    }

    private CourseReviewResponseDto toDto(CourseReview review, Long currentUserId) {
        User student = review.getStudent();
        return CourseReviewResponseDto.builder()
                .id(review.getId())
                .courseId(review.getCourse() != null ? review.getCourse().getId() : null)
                .studentId(student != null ? student.getId() : null)
                .studentName(buildStudentName(student))
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .mine(currentUserId != null && student != null && student.getId().equals(currentUserId))
                .build();
    }

    private String buildStudentName(User student) {
        if (student == null) {
            return "Student";
        }
        String full = ((student.getPrenom() == null ? "" : student.getPrenom().trim()) + " "
                + (student.getNom() == null ? "" : student.getNom().trim())).trim();
        if (!full.isBlank()) {
            return full;
        }
        return student.getEmail();
    }
}
