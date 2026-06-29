package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WhiteboardRequestDto {
    private String title;
    private String data;
    private boolean visible;
    private Long courseMaterialId;
}
