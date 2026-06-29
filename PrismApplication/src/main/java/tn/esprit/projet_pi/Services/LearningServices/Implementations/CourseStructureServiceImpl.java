package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;
import tn.esprit.projet_pi.DTO.LearningDto.*;
import tn.esprit.projet_pi.Entities.Learning.*;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.LearningEnums.LearningResourceType;
import tn.esprit.projet_pi.Enums.LearningEnums.TpSubmissionStatus;
import tn.esprit.projet_pi.Repositories.LearningRepositories.*;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.CourseRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.ICourseStructureService;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CourseStructureServiceImpl implements ICourseStructureService {

    private static final double LATE_PENALTY_PERCENT = 10.0;

    private final CourseRepository courseRepository;
    private final CourseChapterRepository chapterRepository;
    private final CourseLessonRepository lessonRepository;
    private final CourseResourceRepository resourceRepository;
    private final PracticalWorkRepository tpRepository;
    private final TpSubmissionRepository submissionRepository;
    private final ChapterProgressRepository progressRepository;
    private final UserRepository userRepository;
    private final ApplicationUploadPaths uploadPaths;
    private final FlashcardRepository flashcardRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ChapterResponseDto> getChaptersByCourse(Long courseId, Long studentId) {
        findCourse(courseId);
        List<CourseChapter> chapters = chapterRepository.findByCourseIdOrderByOrderIndexAsc(courseId);
        List<ChapterResponseDto> result = new ArrayList<>();

        for (CourseChapter chapter : chapters) {
            if (studentId != null && !chapter.isVisible()) {
                continue;
            }
            ChapterProgress progress = studentId != null
                    ? progressRepository.findByStudentIdAndChapterId(studentId, chapter.getId()).orElse(null)
                    : null;
            // locked = false: all chapters are freely accessible
            boolean completed = progress != null && progress.isCompleted();
            result.add(toChapterDto(chapter, progress, false, completed, studentId));
        }
        return result;
    }

    @Override
    @Transactional
    public ChapterResponseDto createChapter(Long courseId, ChapterRequestDto dto) {
        Course course = findCourse(courseId);
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw badRequest("Chapter title is required");
        }
        int order = dto.getOrderIndex() != null ? dto.getOrderIndex()
                : (int) chapterRepository.countByCourseId(courseId) + 1;

        CourseChapter chapter = CourseChapter.builder()
                .title(dto.getTitle().trim())
                .description(dto.getDescription())
                .orderIndex(order)
                .course(course)
                .visible(dto.getVisible() != null ? dto.getVisible() : true)
                .build();
        return toChapterDto(chapterRepository.save(chapter), null, false, false, null);
    }

    @Override
    @Transactional
    public ChapterResponseDto updateChapter(Long chapterId, ChapterRequestDto dto) {
        CourseChapter chapter = findChapter(chapterId);
        if (dto.getTitle() != null && !dto.getTitle().isBlank()) {
            chapter.setTitle(dto.getTitle().trim());
        }
        if (dto.getDescription() != null) {
            chapter.setDescription(dto.getDescription());
        }
        if (dto.getOrderIndex() != null) {
            chapter.setOrderIndex(dto.getOrderIndex());
        }
        if (dto.getVisible() != null) {
            chapter.setVisible(dto.getVisible());
        }
        return toChapterDto(chapterRepository.save(chapter), null, false, false, null);
    }

    @Override
    @Transactional
    public void deleteChapter(Long chapterId) {
        findChapter(chapterId);
        chapterRepository.deleteById(chapterId);
    }

    @Override
    @Transactional
    public LessonResponseDto addLesson(Long chapterId, LessonRequestDto dto) {
        CourseChapter chapter = findChapter(chapterId);
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw badRequest("Lesson title is required");
        }
        int order = dto.getOrderIndex() != null ? dto.getOrderIndex()
                : (int) lessonRepository.countByChapterId(chapterId) + 1;

        CourseLesson lesson = CourseLesson.builder()
                .title(dto.getTitle().trim())
                .content(dto.getContent())
                .videoUrl(dto.getVideoUrl())
                .orderIndex(order)
                .chapter(chapter)
                .build();
        return toLessonDto(lessonRepository.save(lesson), false);
    }

    @Override
    @Transactional
    public void deleteLesson(Long lessonId) {
        lessonRepository.findById(lessonId)
                .orElseThrow(() -> notFound("Lesson not found: " + lessonId));
        lessonRepository.deleteById(lessonId);
    }

    @Override
    @Transactional
    public ResourceResponseDto uploadResource(Long chapterId, MultipartFile file, LearningResourceType type) {
        CourseChapter chapter = findChapter(chapterId);
        if (file == null || file.isEmpty()) {
            throw badRequest("File is required");
        }
        LearningResourceType resolvedType = type != null ? type : detectResourceType(file.getOriginalFilename());

        try {
            Path dir = uploadPaths.getLearningDirectory()
                    .resolve("courses")
                    .resolve(String.valueOf(chapter.getCourse().getId()))
                    .resolve("chapters")
                    .resolve(String.valueOf(chapterId))
                    .resolve("resources");
            Files.createDirectories(dir);

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
            String storedName = UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = dir.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String publicUrl = "/uploads/learning/courses/" + chapter.getCourse().getId()
                    + "/chapters/" + chapterId + "/resources/" + storedName;

            CourseResource resource = CourseResource.builder()
                    .fileName(originalName)
                    .fileUrl(publicUrl)
                    .type(resolvedType)
                    .chapter(chapter)
                    .build();
            return toResourceDto(resourceRepository.save(resource));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store file");
        }
    }

    @Override
    @Transactional
    public void deleteResource(Long resourceId) {
        resourceRepository.findById(resourceId)
                .orElseThrow(() -> notFound("Resource not found: " + resourceId));
        resourceRepository.deleteById(resourceId);
    }

    @Override
    @Transactional
    public TpResponseDto createOrUpdateTp(Long chapterId, TpRequestDto dto) {
        CourseChapter chapter = findChapter(chapterId);
        if (dto.getTitle() == null || dto.getTitle().isBlank()) {
            throw badRequest("TP title is required");
        }
        if (dto.getDeadline() == null) {
            throw badRequest("TP deadline is required");
        }

        PracticalWork tp = tpRepository.findFirstByChapterId(chapterId).orElse(null);
        if (tp == null) {
            tp = PracticalWork.builder().chapter(chapter).build();
        }
        tp.setTitle(dto.getTitle().trim());
        tp.setInstructions(dto.getInstructions());
        tp.setDeadline(dto.getDeadline());
        return toTpDto(tpRepository.save(tp), null);
    }

    @Override
    @Transactional
    public TpResponseDto uploadTpResource(Long chapterId, MultipartFile file) {
        CourseChapter chapter = findChapter(chapterId);
        if (file == null || file.isEmpty()) {
            throw badRequest("File is required");
        }
        PracticalWork tp = tpRepository.findFirstByChapterId(chapterId)
                .orElseThrow(() -> notFound("Please save the assignment title and deadline first."));

        try {
            Path dir = uploadPaths.getLearningDirectory()
                    .resolve("courses")
                    .resolve(String.valueOf(chapter.getCourse().getId()))
                    .resolve("chapters")
                    .resolve(String.valueOf(chapterId))
                    .resolve("tp-materials");
            Files.createDirectories(dir);

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "assignment_file.pdf";
            String storedName = UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = dir.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String publicUrl = "/uploads/learning/courses/" + chapter.getCourse().getId()
                    + "/chapters/" + chapterId + "/tp-materials/" + storedName;

            tp.setFileUrl(publicUrl);
            tp.setFileName(originalName);
            return toTpDto(tpRepository.save(tp), null);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store file");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public TpResponseDto getTpByChapter(Long chapterId, Long studentId) {
        PracticalWork tp = tpRepository.findFirstByChapterId(chapterId)
                .orElseThrow(() -> notFound("TP not found for chapter: " + chapterId));
        TpSubmission latest = studentId != null
                ? submissionRepository.findFirstByPracticalWorkIdAndStudentIdOrderByVersionDesc(tp.getId(), studentId).orElse(null)
                : null;
        return toTpDto(tp, latest);
    }

    @Override
    @Transactional
    public SubmissionResponseDto submitTp(Long tpId, Long studentId, MultipartFile file) {
        PracticalWork tp = tpRepository.findById(tpId)
                .orElseThrow(() -> notFound("TP not found: " + tpId));
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> notFound("Student not found: " + studentId));

        if (!isChapterAccessible(studentId, tp.getChapter())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Complete previous chapters before submitting this TP");
        }

        if (file == null || file.isEmpty()) {
            throw badRequest("Submission file is required");
        }

        LocalDateTime now = LocalDateTime.now();
        TpSubmissionStatus status = now.isAfter(tp.getDeadline()) ? TpSubmissionStatus.LATE : TpSubmissionStatus.SUBMITTED;

        Optional<TpSubmission> existing = submissionRepository
                .findFirstByPracticalWorkIdAndStudentIdOrderByVersionDesc(tpId, studentId);
        int version = existing.map(s -> s.getVersion() + 1).orElse(1);

        try {
            Path dir = uploadPaths.getLearningDirectory()
                    .resolve("courses")
                    .resolve(String.valueOf(tp.getChapter().getCourse().getId()))
                    .resolve("submissions")
                    .resolve(String.valueOf(tpId))
                    .resolve(String.valueOf(studentId));
            Files.createDirectories(dir);

            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "rendu";
            String storedName = "v" + version + "_" + UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = dir.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String publicUrl = "/uploads/learning/courses/" + tp.getChapter().getCourse().getId()
                    + "/submissions/" + tpId + "/" + studentId + "/" + storedName;

            TpSubmission submission = TpSubmission.builder()
                    .student(student)
                    .practicalWork(tp)
                    .fileUrl(publicUrl)
                    .fileName(originalName)
                    .submittedAt(now)
                    .status(status)
                    .version(version)
                    .build();
            TpSubmission saved = submissionRepository.save(submission);

            updateProgressAfterSubmission(student, tp.getChapter());
            return toSubmissionDto(saved);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store submission");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionResponseDto> getSubmissionsByTp(Long tpId) {
        tpRepository.findById(tpId).orElseThrow(() -> notFound("TP not found: " + tpId));
        return submissionRepository.findByPracticalWorkIdOrderBySubmittedAtDesc(tpId).stream()
                .map(this::toSubmissionDto)
                .toList();
    }

    @Override
    @Transactional
    public SubmissionResponseDto gradeSubmission(Long submissionId, GradeSubmissionRequestDto dto) {
        TpSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> notFound("Submission not found: " + submissionId));

        double grade = dto.getGrade() != null ? dto.getGrade() : 0;
        if (submission.getStatus() == TpSubmissionStatus.LATE) {
            grade = Math.max(0, grade - LATE_PENALTY_PERCENT);
        }

        submission.setGrade(grade);
        submission.setFeedback(dto.getFeedback());
        submission.setStatus(TpSubmissionStatus.GRADED);
        return toSubmissionDto(submissionRepository.save(submission));
    }

    @Override
    @Transactional
    public void markLessonViewed(Long lessonId, Long studentId) {
        CourseLesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> notFound("Lesson not found: " + lessonId));
        CourseChapter chapter = lesson.getChapter();
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> notFound("Student not found: " + studentId));

        if (!isChapterAccessible(studentId, chapter)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Complete previous chapters first");
        }

        ChapterProgress progress = getOrCreateProgress(student, chapter);
        long totalLessons = lessonRepository.countByChapterId(chapter.getId());
        int viewed = Math.min(progress.getLessonsViewed() + 1, (int) totalLessons);
        progress.setLessonsViewed(viewed);
        evaluateChapterCompletion(progress, chapter);
        progressRepository.save(progress);
    }

    @Override
    @Transactional(readOnly = true)
    public CourseProgressResponseDto getStudentProgress(Long studentId, Long courseId) {
        findCourse(courseId);
        userRepository.findById(studentId).orElseThrow(() -> notFound("Student not found: " + studentId));

        List<ChapterResponseDto> chapters = getChaptersByCourse(courseId, studentId);
        long total = chapterRepository.countByCourseId(courseId);
        long completed = progressRepository.countByStudentIdAndChapter_CourseIdAndCompletedTrue(studentId, courseId);
        double percent = total == 0 ? 0 : Math.round((completed * 100.0 / total) * 10.0) / 10.0;

        return CourseProgressResponseDto.builder()
                .courseId(courseId)
                .studentId(studentId)
                .totalChapters((int) total)
                .completedChapters((int) completed)
                .progressPercent(percent)
                .chapters(chapters)
                .build();
    }

    private void updateProgressAfterSubmission(User student, CourseChapter chapter) {
        ChapterProgress progress = getOrCreateProgress(student, chapter);
        progress.setTpSubmitted(true);
        evaluateChapterCompletion(progress, chapter);
        progressRepository.save(progress);
    }

    private void evaluateChapterCompletion(ChapterProgress progress, CourseChapter chapter) {
        long totalLessons = lessonRepository.countByChapterId(chapter.getId());
        boolean lessonsDone = totalLessons == 0 || progress.getLessonsViewed() >= totalLessons;
        boolean tpDone = progress.isTpSubmitted() || tpRepository.findFirstByChapterId(chapter.getId()).isEmpty();
        boolean quizDone = progress.isQuizPassed();

        if (lessonsDone && tpDone && quizDone && !progress.isCompleted()) {
            progress.setCompleted(true);
            progress.setCompletionDate(LocalDateTime.now());
        }
    }

    private boolean isChapterAccessible(Long studentId, CourseChapter chapter) {
        // All chapters are freely accessible — no sequential locking
        return true;
    }

    private ChapterProgress getOrCreateProgress(User student, CourseChapter chapter) {
        return progressRepository.findByStudentIdAndChapterId(student.getId(), chapter.getId())
                .orElseGet(() -> ChapterProgress.builder()
                        .student(student)
                        .chapter(chapter)
                        .lessonsViewed(0)
                        .tpSubmitted(false)
                        .quizPassed(true)
                        .completed(false)
                        .build());
    }

    private Course findCourse(Long courseId) {
        return courseRepository.findById(courseId)
                .orElseThrow(() -> notFound("Course not found: " + courseId));
    }

    private CourseChapter findChapter(Long chapterId) {
        return chapterRepository.findById(chapterId)
                .orElseThrow(() -> notFound("Chapter not found: " + chapterId));
    }

    private ChapterResponseDto toChapterDto(CourseChapter chapter, ChapterProgress progress,
                                            boolean locked, boolean completed, Long studentId) {
        List<CourseLesson> lessons = lessonRepository.findByChapterIdOrderByOrderIndexAsc(chapter.getId());
        int viewed = progress != null ? progress.getLessonsViewed() : 0;

        List<LessonResponseDto> lessonDtos = new ArrayList<>();
        for (int i = 0; i < lessons.size(); i++) {
            boolean lessonViewed = viewed > i;
            lessonDtos.add(toLessonDto(lessons.get(i), lessonViewed));
        }

        List<ResourceResponseDto> resources = resourceRepository.findByChapterId(chapter.getId()).stream()
                .map(this::toResourceDto)
                .toList();

        TpResponseDto tpDto = null;
        Optional<PracticalWork> tpOpt = tpRepository.findFirstByChapterId(chapter.getId());
        if (tpOpt.isPresent()) {
            TpSubmission latest = studentId != null
                    ? submissionRepository.findFirstByPracticalWorkIdAndStudentIdOrderByVersionDesc(
                    tpOpt.get().getId(), studentId).orElse(null)
                    : null;
            tpDto = toTpDto(tpOpt.get(), latest);
        }

        return ChapterResponseDto.builder()
                .id(chapter.getId())
                .courseId(chapter.getCourse().getId())
                .title(chapter.getTitle())
                .description(chapter.getDescription())
                .orderIndex(chapter.getOrderIndex())
                .locked(locked)
                .completed(completed)
                .visible(chapter.isVisible())
                .lessonsViewed(viewed)
                .totalLessons(lessons.size())
                .lessons(lessonDtos)
                .resources(resources)
                .practicalWork(tpDto)
                .build();
    }

    private LessonResponseDto toLessonDto(CourseLesson lesson, boolean viewed) {
        int count = (int) flashcardRepository.countByLessonId(lesson.getId());
        return LessonResponseDto.builder()
                .id(lesson.getId())
                .title(lesson.getTitle())
                .content(lesson.getContent())
                .videoUrl(lesson.getVideoUrl())
                .orderIndex(lesson.getOrderIndex())
                .viewed(viewed)
                .pdfPath(lesson.getPdfPath())
                .flashcardCount(count)
                .build();
    }

    private ResourceResponseDto toResourceDto(CourseResource resource) {
        return ResourceResponseDto.builder()
                .id(resource.getId())
                .fileName(resource.getFileName())
                .fileUrl(resource.getFileUrl())
                .type(resource.getType())
                .build();
    }

    private TpResponseDto toTpDto(PracticalWork tp, TpSubmission submission) {
        return TpResponseDto.builder()
                .id(tp.getId())
                .chapterId(tp.getChapter().getId())
                .title(tp.getTitle())
                .instructions(tp.getInstructions())
                .deadline(tp.getDeadline())
                .fileUrl(tp.getFileUrl())
                .fileName(tp.getFileName())
                .submitted(submission != null)
                .submissionStatus(submission != null ? submission.getStatus() : null)
                .grade(submission != null ? submission.getGrade() : null)
                .feedback(submission != null ? submission.getFeedback() : null)
                .submissionVersion(submission != null ? submission.getVersion() : 0)
                .build();
    }

    private SubmissionResponseDto toSubmissionDto(TpSubmission s) {
        User student = s.getStudent();
        String name = student != null
                ? ((student.getPrenom() != null ? student.getPrenom() : "") + " "
                + (student.getNom() != null ? student.getNom() : "")).trim()
                : "Student";
        if (name.isBlank() && student != null) {
            name = student.getEmail();
        }
        return SubmissionResponseDto.builder()
                .id(s.getId())
                .tpId(s.getPracticalWork().getId())
                .studentId(student != null ? student.getId() : null)
                .studentName(name)
                .fileUrl(s.getFileUrl())
                .fileName(s.getFileName())
                .submittedAt(s.getSubmittedAt())
                .grade(s.getGrade())
                .feedback(s.getFeedback())
                .status(s.getStatus())
                .version(s.getVersion())
                .build();
    }

    private LearningResourceType detectResourceType(String filename) {
        if (filename == null) return LearningResourceType.PDF;
        String lower = filename.toLowerCase();
        if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov")) {
            return LearningResourceType.VIDEO;
        }
        if (lower.endsWith(".ppt") || lower.endsWith(".pptx")) {
            return LearningResourceType.PPT;
        }
        return LearningResourceType.PDF;
    }

    private ResponseStatusException notFound(String msg) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, msg);
    }

    private ResponseStatusException badRequest(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }
}
