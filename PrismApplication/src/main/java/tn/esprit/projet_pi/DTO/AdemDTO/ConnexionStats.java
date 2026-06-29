package tn.esprit.projet_pi.DTO.AdemDTO;

import lombok.*;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class ConnexionStats {
    private Map<String, List<SeriesElement>> series;
}
