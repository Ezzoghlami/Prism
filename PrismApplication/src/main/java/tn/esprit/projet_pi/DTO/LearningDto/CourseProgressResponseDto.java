package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
public class CourseProgressResponseDto {
    private Long courseId;
    private Long studentId;
    private int totalChapters;
    private int completedChapters;
    private double progressPercent;
    private List<ChapterResponseDto> chapters;
}
