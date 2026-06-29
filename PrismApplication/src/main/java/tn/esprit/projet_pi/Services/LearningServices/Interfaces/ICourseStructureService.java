package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.LearningDto.*;
import tn.esprit.projet_pi.Enums.LearningEnums.LearningResourceType;

import java.util.List;

public interface ICourseStructureService {

    List<ChapterResponseDto> getChaptersByCourse(Long courseId, Long studentId);

    ChapterResponseDto createChapter(Long courseId, ChapterRequestDto dto);

    ChapterResponseDto updateChapter(Long chapterId, ChapterRequestDto dto);

    void deleteChapter(Long chapterId);

    LessonResponseDto addLesson(Long chapterId, LessonRequestDto dto);

    void deleteLesson(Long lessonId);

    ResourceResponseDto uploadResource(Long chapterId, MultipartFile file, LearningResourceType type);

    void deleteResource(Long resourceId);

    TpResponseDto createOrUpdateTp(Long chapterId, TpRequestDto dto);

    TpResponseDto uploadTpResource(Long chapterId, MultipartFile file);

    TpResponseDto getTpByChapter(Long chapterId, Long studentId);

    SubmissionResponseDto submitTp(Long tpId, Long studentId, MultipartFile file);

    List<SubmissionResponseDto> getSubmissionsByTp(Long tpId);

    SubmissionResponseDto gradeSubmission(Long submissionId, GradeSubmissionRequestDto dto);

    void markLessonViewed(Long lessonId, Long studentId);

    CourseProgressResponseDto getStudentProgress(Long studentId, Long courseId);
}
