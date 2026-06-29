package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.*;

@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsDTO {
    private StatusStats candidatures;
    private StatusStats acceptees;
    private StatusStats refusees;
    private java.util.Map<String, Integer> totals;
    private Double successRate;
    private java.util.List<Integer> dailyAppliedStats;
}
