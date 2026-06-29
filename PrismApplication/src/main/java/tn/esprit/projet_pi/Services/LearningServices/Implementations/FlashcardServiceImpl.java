package tn.esprit.projet_pi.Services.LearningServices.Implementations;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.DTO.LearningDto.FlashcardDto;
import tn.esprit.projet_pi.Entities.Learning.Flashcard;
import tn.esprit.projet_pi.Entities.Learning.CourseLesson;
import tn.esprit.projet_pi.Repositories.LearningRepositories.FlashcardRepository;
import tn.esprit.projet_pi.Repositories.LearningRepositories.CourseLessonRepository;
import tn.esprit.projet_pi.Services.LearningServices.Interfaces.IFlashcardService;

import tn.esprit.projet_pi.Config.MaraneConfig.ApplicationUploadPaths;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class FlashcardServiceImpl implements IFlashcardService {

    private final FlashcardRepository flashcardRepository;
    private final CourseLessonRepository courseLessonRepository;
    private final PdfFlashcardExtractorService extractorService;
    private final ApplicationUploadPaths uploadPaths;

    // ─── Generate ────────────────────────────────────────────────────────────

    @Override
    public List<FlashcardDto.FlashcardResponse> generateFlashcardsForLesson(Long lessonId, byte[] pdfBytes) {
        CourseLesson lesson = courseLessonRepository.findById(lessonId)
                .orElseThrow(() -> new RuntimeException("Lesson not found: " + lessonId));

        // Save PDF file to upload directory
        try {
            Path sessionDir = uploadPaths.getLearningDirectory().resolve("lessons");
            Files.createDirectories(sessionDir);
            String storedName = UUID.randomUUID() + "_lesson_" + lessonId + ".pdf";
            Path target = sessionDir.resolve(storedName);
            Files.write(target, pdfBytes);
            String publicUrl = "/uploads/learning/lessons/" + storedName;
            lesson.setPdfPath(publicUrl);
            courseLessonRepository.save(lesson);
        } catch (IOException e) {
            log.error("Failed to save lesson PDF for lesson {}: {}", lessonId, e.getMessage());
            throw new RuntimeException("Failed to save lesson PDF: " + e.getMessage());
        }

        // Remove old flashcards before regenerating
        flashcardRepository.deleteAllByLessonId(lessonId);

        List<String[]> pairs = extractorService.extractFlashcards(pdfBytes);
        log.info("Extracted {} flashcard pairs from PDF for lesson {}", pairs.size(), lessonId);

        List<Flashcard> cards = pairs.stream()
                .map(pair -> Flashcard.builder()
                        .question(pair[0])
                        .answer(pair[1])
                        .reviewLevel(0)
                        .nextReviewDate(LocalDate.now())
                        .intervalDays(1)
                        .easeFactor(2.5)
                        .lesson(lesson)
                        .build())
                .collect(Collectors.toList());

        List<Flashcard> saved = flashcardRepository.saveAll(cards);
        return saved.stream().map(this::toResponse).collect(Collectors.toList());
    }

    // ─── Read ─────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public List<FlashcardDto.FlashcardResponse> getFlashcardsByLesson(Long lessonId) {
        return flashcardRepository.findByLessonId(lessonId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<FlashcardDto.FlashcardResponse> getDueFlashcards(Long lessonId) {
        return flashcardRepository
                .findByLessonIdAndNextReviewDateLessThanEqual(lessonId, LocalDate.now())
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    // ─── Review (SM-2 Simplified) ─────────────────────────────────────────────

    @Override
    public FlashcardDto.FlashcardResponse reviewFlashcard(Long flashcardId, int rating) {
        Flashcard card = flashcardRepository.findById(flashcardId)
                .orElseThrow(() -> new RuntimeException("Flashcard not found: " + flashcardId));

        // SM-2 simplified algorithm
        // rating: 0=AGAIN, 1=HARD, 2=GOOD, 3=EASY
        switch (rating) {
            case 0: // AGAIN — reset
                card.setReviewLevel(0);
                card.setIntervalDays(1);
                card.setEaseFactor(Math.max(1.3, card.getEaseFactor() - 0.3));
                break;
            case 1: // HARD
                card.setIntervalDays((int) Math.round(card.getIntervalDays() * 1.2));
                card.setEaseFactor(Math.max(1.3, card.getEaseFactor() - 0.15));
                card.setReviewLevel(Math.max(0, card.getReviewLevel() - 1));
                break;
            case 2: // GOOD
                card.setIntervalDays((int) Math.round(card.getIntervalDays() * card.getEaseFactor()));
                card.setReviewLevel(card.getReviewLevel() + 1);
                break;
            case 3: // EASY
                card.setIntervalDays((int) Math.round(card.getIntervalDays() * card.getEaseFactor() * 1.3));
                card.setEaseFactor(card.getEaseFactor() + 0.15);
                card.setReviewLevel(card.getReviewLevel() + 2);
                break;
            default:
                throw new IllegalArgumentException("Rating must be 0-3, got: " + rating);
        }

        // Clamp interval to reasonable bounds
        card.setIntervalDays(Math.max(1, Math.min(card.getIntervalDays(), 365)));
        card.setNextReviewDate(LocalDate.now().plusDays(card.getIntervalDays()));

        Flashcard saved = flashcardRepository.save(card);
        return toResponse(saved);
    }

    // ─── Delete ───────────────────────────────────────────────────────────────

    @Override
    public void deleteFlashcard(Long flashcardId) {
        flashcardRepository.deleteById(flashcardId);
    }

    @Override
    public void deleteFlashcardsByLesson(Long lessonId) {
        flashcardRepository.deleteAllByLessonId(lessonId);
    }

    // ─── Stats ────────────────────────────────────────────────────────────────

    @Override
    @Transactional(readOnly = true)
    public FlashcardDto.FlashcardStatsResponse getStats(Long lessonId) {
        List<Flashcard> all = flashcardRepository.findByLessonId(lessonId);
        long total    = all.size();
        long dueToday = all.stream()
                .filter(c -> c.getNextReviewDate() != null && !c.getNextReviewDate().isAfter(LocalDate.now()))
                .count();
        long mastered = all.stream().filter(c -> c.getReviewLevel() >= 5).count();
        long newCards = all.stream().filter(c -> c.getReviewLevel() == 0).count();

        return FlashcardDto.FlashcardStatsResponse.builder()
                .total(total)
                .dueToday(dueToday)
                .mastered(mastered)
                .newCards(newCards)
                .build();
    }

    // ─── Mapper ───────────────────────────────────────────────────────────────

    private FlashcardDto.FlashcardResponse toResponse(Flashcard card) {
        return FlashcardDto.FlashcardResponse.builder()
                .id(card.getId())
                .question(card.getQuestion())
                .answer(card.getAnswer())
                .reviewLevel(card.getReviewLevel())
                .nextReviewDate(card.getNextReviewDate())
                .intervalDays(card.getIntervalDays())
                .easeFactor(card.getEaseFactor())
                .lessonId(card.getLesson().getId())
                .lessonTitle(card.getLesson().getTitle())
                .build();
    }
}
