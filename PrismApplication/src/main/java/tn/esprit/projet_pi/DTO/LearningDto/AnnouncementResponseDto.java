package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

import java.time.LocalDate;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AnnouncementResponseDto {
    private Long id;
    private String title;
    private String content;
    private LocalDate date;
    private Long courseMaterialId;
}
