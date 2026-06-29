package tn.esprit.projet_pi.Services.LearningServices.Interfaces;

import tn.esprit.projet_pi.DTO.LearningDto.FlashcardDto;

import java.util.List;

public interface IFlashcardService {

    /** Generate flashcards from PDF bytes for a given lesson */
    List<FlashcardDto.FlashcardResponse> generateFlashcardsForLesson(Long lessonId, byte[] pdfBytes);

    /** Get all flashcards for a lesson */
    List<FlashcardDto.FlashcardResponse> getFlashcardsByLesson(Long lessonId);

    /** Get cards due today for a lesson */
    List<FlashcardDto.FlashcardResponse> getDueFlashcards(Long lessonId);

    /** Submit a review rating and update the SRS schedule */
    FlashcardDto.FlashcardResponse reviewFlashcard(Long flashcardId, int rating);

    /** Delete a single flashcard */
    void deleteFlashcard(Long flashcardId);

    /** Delete all flashcards for a lesson (before regeneration) */
    void deleteFlashcardsByLesson(Long lessonId);

    /** Get stats for a lesson */
    FlashcardDto.FlashcardStatsResponse getStats(Long lessonId);
}
