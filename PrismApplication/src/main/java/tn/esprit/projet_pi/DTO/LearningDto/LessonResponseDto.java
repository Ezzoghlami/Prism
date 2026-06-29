package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class LessonResponseDto {
    private Long id;
    private String title;
    private String content;
    private String videoUrl;
    private int orderIndex;
    private boolean viewed;
    private String pdfPath;
    private int flashcardCount;
}
