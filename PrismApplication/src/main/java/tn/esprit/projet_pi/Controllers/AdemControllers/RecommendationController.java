package tn.esprit.projet_pi.Controllers.AdemControllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;
import tn.esprit.projet_pi.Services.AdemServices.Implementations.AIPredictionService;
import tn.esprit.projet_pi.Services.AdemServices.Implementations.ScrapingService;


import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stages")
@CrossOrigin("*")
public class RecommendationController {

    @Autowired
    private ScrapingService scrapingService;

    @Autowired
    private AIPredictionService aiPredictionService;

    @PostMapping("/ai-recommend")
    public List<Map<String, Object>> getAIRecommendations(@RequestBody AIPredictionService.StudentProfile profile) {
        String keyword = profile.getDomain_recherche();
        if (keyword == null || keyword.isEmpty()) {
            keyword = profile.getSpecialite();
        }
        
        System.out.println("AI Recommendation requested for keyword: " + keyword);
        
        List<Stage> liveJobs = scrapingService.scrapeExternalJobs(keyword);
        System.out.println("Scraper found " + (liveJobs != null ? liveJobs.size() : 0) + " jobs total.");
        
        if (liveJobs == null || liveJobs.isEmpty()) {
            System.err.println("Warning: No jobs found by scrapers. Result will be empty.");
            return new ArrayList<>();
        }
        
        List<Map<String, Object>> recommendations = aiPredictionService.getRecommendations(profile, liveJobs);
        System.out.println("AI Engine returned " + (recommendations != null ? recommendations.size() : 0) + " recommendations.");
        
        return recommendations;
    }
}
