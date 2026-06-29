package tn.esprit.projet_pi.DTO.StoreDto.review;

import java.time.LocalDateTime;

public record ProductReviewResponse(
        Integer id,
        Long authorId,
        String authorName,
        int rating,
        String comment,
        boolean mine,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
