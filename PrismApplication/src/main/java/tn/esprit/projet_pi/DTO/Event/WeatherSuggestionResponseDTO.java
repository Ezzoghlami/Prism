package tn.esprit.projet_pi.DTO.Event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WeatherSuggestionResponseDTO {
    private boolean isOutdoorSafe;
    private String recommendation;
    private String currentCondition;
    private double temperature;
    private double humidity;
    private double windSpeed;
    private String icon;
}
