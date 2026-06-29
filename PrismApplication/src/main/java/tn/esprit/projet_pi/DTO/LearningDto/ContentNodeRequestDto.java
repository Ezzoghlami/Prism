package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;
import tn.esprit.projet_pi.Entities.Learning.NodeType;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ContentNodeRequestDto {
    private String title;
    private String data;
    private NodeType nodeType;
    private Long parentId;
    private Long courseModelId;
}
