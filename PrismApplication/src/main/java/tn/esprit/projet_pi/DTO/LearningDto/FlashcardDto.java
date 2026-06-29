package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

import java.time.LocalDate;

public class FlashcardDto {

    // ─── Request DTO ────────────────────────────────────────────────────────

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FlashcardCreateRequest {
        private String question;
        private String answer;
    }

    // ─── Review Request ─────────────────────────────────────────────────────
    // rating: 0=AGAIN, 1=HARD, 2=GOOD, 3=EASY

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FlashcardReviewRequest {
        private int rating; // 0-3
    }

    // ─── Response DTO ───────────────────────────────────────────────────────

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FlashcardResponse {
        private Long id;
        private String question;
        private String answer;
        private int reviewLevel;
        private LocalDate nextReviewDate;
        private int intervalDays;
        private double easeFactor;
        private Long lessonId;
        private String lessonTitle;
    }

    // ─── Stats DTO ──────────────────────────────────────────────────────────

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FlashcardStatsResponse {
        private long total;
        private long dueToday;
        private long mastered; // reviewLevel >= 5
        private long newCards;  // reviewLevel == 0
    }
}
