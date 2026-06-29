package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
public class ChapterResponseDto {
    private Long id;
    private Long courseId;
    private String title;
    private String description;
    private int orderIndex;
    private boolean locked;
    private boolean completed;
    private boolean visible;
    private int lessonsViewed;
    private int totalLessons;
    private List<LessonResponseDto> lessons;
    private List<ResourceResponseDto> resources;
    private TpResponseDto practicalWork;
}
