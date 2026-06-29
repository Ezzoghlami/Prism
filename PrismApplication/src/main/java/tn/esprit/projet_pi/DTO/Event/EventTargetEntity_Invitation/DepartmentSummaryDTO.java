// tn/esprit/DTOs/Event/DepartmentSummaryDTO.java
package tn.esprit.projet_pi.DTO.Event.EventTargetEntity_Invitation;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DepartmentSummaryDTO {

    private Long id;
    private String name;
    private String code;
}