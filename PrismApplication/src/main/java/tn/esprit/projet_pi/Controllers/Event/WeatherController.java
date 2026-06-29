package tn.esprit.projet_pi.Controllers.Event;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.Event.WeatherSuggestionResponseDTO;
import tn.esprit.projet_pi.Services.SirineServices.Implementations.Event.WeatherService;

@RestController
@RequestMapping("/api/weather")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class WeatherController {

    private final WeatherService weatherService;

    @GetMapping("/suggestion")
    public WeatherSuggestionResponseDTO getWeatherSuggestion(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam String date) {
        return weatherService.suggestWeather(lat, lon, date);
    }
}
