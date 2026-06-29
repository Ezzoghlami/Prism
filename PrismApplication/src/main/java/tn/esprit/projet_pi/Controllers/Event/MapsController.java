package tn.esprit.projet_pi.Controllers.Event;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.Event.GeocodingResult;
import tn.esprit.projet_pi.Services.SirineServices.Implementations.Event.GeocodingService;

import java.util.List;

@RestController
@RequestMapping("/api/maps")
public class MapsController {

    @Autowired
    private GeocodingService geocodingService;

    @GetMapping("/geocode")
    public ResponseEntity<?> geocode(@RequestParam String address) {
        try {
            List<GeocodingResult> results = geocodingService.geocode(address);
            return ResponseEntity.ok(results);
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body("Error: " + e.getMessage());
        }
    }

    @GetMapping("/reverse-geocode")
    public ResponseEntity<?> reverseGeocode(@RequestParam double lat, @RequestParam double lon) {
        try {
            GeocodingResult result = geocodingService.reverseGeocode(lat, lon);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body("Error: " + e.getMessage());
        }
    }
}
