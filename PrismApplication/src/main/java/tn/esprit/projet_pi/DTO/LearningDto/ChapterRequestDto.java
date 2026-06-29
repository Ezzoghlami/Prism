package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChapterRequestDto {
    private String title;
    private String description;
    private Integer orderIndex;
    private Boolean visible;
}
