package tn.esprit.projet_pi.Services.SirineServices.Implementations.Event;

import lombok.extern.slf4j.Slf4j;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import org.json.JSONArray;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.Event.WeatherSuggestionResponseDTO;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;

@Slf4j
@Service
public class WeatherService {

    @Value("${weather.api.key}")
    private String apiKey;

    @Value("${weather.api.url}")
    private String apiUrl; // https://api.openweathermap.org/data/2.5/weather

    private final OkHttpClient client = new OkHttpClient();

    public WeatherSuggestionResponseDTO suggestWeather(double lat, double lon, String dateStr) {
        try {
            LocalDateTime eventDate = LocalDateTime.parse(dateStr, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
            LocalDateTime now = LocalDateTime.now();

            long hoursDifference = ChronoUnit.HOURS.between(now, eventDate);

            if (hoursDifference < 0) {
                return WeatherSuggestionResponseDTO.builder()
                        .isOutdoorSafe(true)
                        .recommendation("The event date is in the past. Weather suggestion is not applicable.")
                        .currentCondition("N/A")
                        .build();
            }

            if (hoursDifference > 120) { // More than 5 days
                return WeatherSuggestionResponseDTO.builder()
                        .isOutdoorSafe(true)
                        .recommendation("Weather forecast is only available up to 5 days in advance. Please check back closer to the event date!")
                        .currentCondition("Unknown")
                        .build();
            }

            // Use Forecast API (5 days / 3 hours)
            String forecastUrl = apiUrl.replace("/weather", "/forecast") + "?lat=" + lat + "&lon=" + lon + "&appid=" + apiKey + "&units=metric";
            
            Request request = new Request.Builder()
                    .url(forecastUrl)
                    .build();

            try (Response response = client.newCall(request).execute()) {
                if (!response.isSuccessful()) {
                    log.error("Weather API call failed: {}", response.code());
                    return errorResponse("Unable to fetch weather data at this moment.");
                }

                String body = response.body().string();
                JSONObject json = new JSONObject(body);
                JSONArray list = json.getJSONArray("list");

                // Find the forecast closest to the event time
                long eventEpoch = eventDate.toEpochSecond(ZoneOffset.UTC);
                JSONObject bestMatch = null;
                long minDiff = Long.MAX_VALUE;

                for (int i = 0; i < list.length(); i++) {
                    JSONObject entry = list.getJSONObject(i);
                    long entryEpoch = entry.getLong("dt");
                    long diff = Math.abs(eventEpoch - entryEpoch);
                    if (diff < minDiff) {
                        minDiff = diff;
                        bestMatch = entry;
                    }
                }

                if (bestMatch != null) {
                    return analyzeWeather(bestMatch);
                }
            }

        } catch (Exception e) {
            log.error("Error in weather suggestion: {}", e.getMessage());
        }

        return errorResponse("An error occurred while analyzing the weather.");
    }

    private WeatherSuggestionResponseDTO analyzeWeather(JSONObject forecast) {
        JSONObject main = forecast.getJSONObject("main");
        JSONArray weatherArr = forecast.getJSONArray("weather");
        JSONObject weather = weatherArr.getJSONObject(0);
        JSONObject wind = forecast.getJSONObject("wind");

        double temp = main.getDouble("temp");
        String condition = weather.getString("main");
        String description = weather.getString("description");
        double windSpeed = wind.getDouble("speed");
        String icon = weather.getString("icon");

        boolean isSafe = true;
        StringBuilder recommendation = new StringBuilder();

        // Condition Check
        if (condition.equalsIgnoreCase("Rain") || condition.equalsIgnoreCase("Drizzle") || condition.equalsIgnoreCase("Thunderstorm")) {
            isSafe = false;
            recommendation.append("Rainy conditions detected. ");
        } else if (condition.equalsIgnoreCase("Snow")) {
            isSafe = false;
            recommendation.append("Snowy conditions detected. ");
        }

        // Temperature Check
        if (temp < 10) {
            isSafe = false;
            recommendation.append("It might be too cold (").append(String.format("%.1f", temp)).append("°C). ");
        } else if (temp > 32) {
            isSafe = false;
            recommendation.append("Extreme heat detected (").append(String.format("%.1f", temp)).append("°C). It is highly recommended to move the event to an air-conditioned indoor room to ensure the comfort and safety of your guests. ");
        }

        // Wind Check
        if (windSpeed > 10) { // 10 m/s is quite windy
            isSafe = false;
            recommendation.append("High wind speeds detected (").append(String.format("%.1f", windSpeed)).append("m/s). ");
        }

        if (isSafe) {
            recommendation.append("The weather looks great for an outdoor event! Enjoy the ").append(description).append(".");
        } else {
            recommendation.append("It is recommended to move the event indoors for better comfort and safety.");
        }

        return WeatherSuggestionResponseDTO.builder()
                .isOutdoorSafe(isSafe)
                .recommendation(recommendation.toString().trim())
                .currentCondition(description)
                .temperature(temp)
                .humidity(main.getDouble("humidity"))
                .windSpeed(windSpeed)
                .icon(icon)
                .build();
    }

    private WeatherSuggestionResponseDTO errorResponse(String message) {
        return WeatherSuggestionResponseDTO.builder()
                .isOutdoorSafe(true)
                .recommendation(message)
                .currentCondition("Error")
                .build();
    }
}
