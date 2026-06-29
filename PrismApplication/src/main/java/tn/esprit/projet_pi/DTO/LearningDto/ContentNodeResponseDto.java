package tn.esprit.projet_pi.DTO.LearningDto;

import lombok.*;
import tn.esprit.projet_pi.Entities.Learning.NodeType;

import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ContentNodeResponseDto {
    private Long id;
    private String title;
    private String data;
    private NodeType nodeType;
    private Long parentId;
    private Long courseModelId;
    private List<ContentNodeResponseDto> children;
}
