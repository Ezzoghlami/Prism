package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LessonRequestDto {
    private String title;
    private String content;
    private String videoUrl;
    private Integer orderIndex;
}
