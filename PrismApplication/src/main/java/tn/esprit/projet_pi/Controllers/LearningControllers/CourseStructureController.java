package tn.esprit.projet_pi.Controllers.LearningControllers;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.DTO.LearningDto.*;
import tn.esprit.projet_pi.Enums.LearningEnums.LearningResourceType;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ICourseStructureService;

import java.util.List;

@RestController
@RequestMapping("/api/learning")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class CourseStructureController {

    private final ICourseStructureService courseStructureService;

    // ─── Chapters ───────────────────────────────────────────────────────────

    @GetMapping("/courses/{courseId}/chapters")
    public List<ChapterResponseDto> getChapters(
            @PathVariable Long courseId,
            @RequestParam(required = false) Long studentId) {
        return courseStructureService.getChaptersByCourse(courseId, studentId);
    }

    @PostMapping("/courses/{courseId}/chapters")
    public ChapterResponseDto createChapter(@PathVariable Long courseId, @RequestBody ChapterRequestDto dto) {
        return courseStructureService.createChapter(courseId, dto);
    }

    @PutMapping("/chapters/{chapterId}")
    public ChapterResponseDto updateChapter(@PathVariable Long chapterId, @RequestBody ChapterRequestDto dto) {
        return courseStructureService.updateChapter(chapterId, dto);
    }

    @DeleteMapping("/chapters/{chapterId}")
    public ResponseEntity<Void> deleteChapter(@PathVariable Long chapterId) {
        courseStructureService.deleteChapter(chapterId);
        return ResponseEntity.noContent().build();
    }

    // ─── Lessons ──────────────────────────────────────────────────────────

    @PostMapping("/chapters/{chapterId}/lessons")
    public LessonResponseDto addLesson(@PathVariable Long chapterId, @RequestBody LessonRequestDto dto) {
        return courseStructureService.addLesson(chapterId, dto);
    }

    @DeleteMapping("/lessons/{lessonId}")
    public ResponseEntity<Void> deleteLesson(@PathVariable Long lessonId) {
        courseStructureService.deleteLesson(lessonId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lessons/{lessonId}/view")
    public ResponseEntity<Void> markLessonViewed(
            @PathVariable Long lessonId,
            @RequestParam Long studentId) {
        courseStructureService.markLessonViewed(lessonId, studentId);
        return ResponseEntity.ok().build();
    }

    // ─── Resources ────────────────────────────────────────────────────────

    @PostMapping(value = "/chapters/{chapterId}/resources/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResourceResponseDto uploadResource(
            @PathVariable Long chapterId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "type", required = false) LearningResourceType type) {
        return courseStructureService.uploadResource(chapterId, file, type);
    }

    @DeleteMapping("/resources/{resourceId}")
    public ResponseEntity<Void> deleteResource(@PathVariable Long resourceId) {
        courseStructureService.deleteResource(resourceId);
        return ResponseEntity.noContent().build();
    }

    // ─── TP ─────────────────────────────────────────────────────────────────

    @PostMapping("/chapters/{chapterId}/tp")
    public TpResponseDto createOrUpdateTp(@PathVariable Long chapterId, @RequestBody TpRequestDto dto) {
        return courseStructureService.createOrUpdateTp(chapterId, dto);
    }

    @PostMapping(value = "/chapters/{chapterId}/tp/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public TpResponseDto uploadTpResource(
            @PathVariable Long chapterId,
            @RequestParam("file") MultipartFile file) {
        return courseStructureService.uploadTpResource(chapterId, file);
    }

    @GetMapping("/chapters/{chapterId}/tp")
    public TpResponseDto getTp(
            @PathVariable Long chapterId,
            @RequestParam(required = false) Long studentId) {
        return courseStructureService.getTpByChapter(chapterId, studentId);
    }

    // ─── Submissions ────────────────────────────────────────────────────────

    @PostMapping(value = "/tp/{tpId}/submit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public SubmissionResponseDto submitTp(
            @PathVariable Long tpId,
            @RequestParam Long studentId,
            @RequestParam("file") MultipartFile file) {
        return courseStructureService.submitTp(tpId, studentId, file);
    }

    @GetMapping("/tp/{tpId}/submissions")
    public List<SubmissionResponseDto> getSubmissions(@PathVariable Long tpId) {
        return courseStructureService.getSubmissionsByTp(tpId);
    }

    @PutMapping("/submissions/{submissionId}/grade")
    public SubmissionResponseDto gradeSubmission(
            @PathVariable Long submissionId,
            @RequestBody GradeSubmissionRequestDto dto) {
        return courseStructureService.gradeSubmission(submissionId, dto);
    }

    // ─── Progress ─────────────────────────────────────────────────────────

    @GetMapping("/students/{studentId}/progress/{courseId}")
    public CourseProgressResponseDto getProgress(
            @PathVariable Long studentId,
            @PathVariable Long courseId) {
        return courseStructureService.getStudentProgress(studentId, courseId);
    }
}
