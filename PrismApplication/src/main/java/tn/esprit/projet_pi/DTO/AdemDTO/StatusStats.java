package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.*;

import java.util.List;

@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class StatusStats {
    private int amount;
    private List<String> labels;
    private List<SeriesElement> series;
}
