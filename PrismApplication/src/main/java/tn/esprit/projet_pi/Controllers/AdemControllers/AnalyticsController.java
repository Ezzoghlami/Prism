package tn.esprit.projet_pi.Controllers.AdemControllers;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.AdemDTO.AnalyticsDTO;
import tn.esprit.projet_pi.Services.AdemServices.Interfaces.IAnalyticsService;


@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/analytics")
@AllArgsConstructor
public class AnalyticsController {

    private final IAnalyticsService analyticsService;

    @GetMapping("/student/{userId}/{year}")
    public AnalyticsDTO getStudentAnalytics(@PathVariable Long userId, @PathVariable int year) {
        return analyticsService.getAnalyticsForStudent(userId, year);
    }

    @GetMapping("/teacher/{userId}/{year}")
    public AnalyticsDTO getTeacherAnalytics(@PathVariable Long userId, @PathVariable int year) {
        return analyticsService.getAnalyticsForTeacher(userId, year);
    }

    @GetMapping("/entreprise/{userId}/{year}/{month}")
    public AnalyticsDTO getEntrepriseAnalytics(@PathVariable Long userId, @PathVariable int year, @PathVariable int month) {
        return analyticsService.getAnalyticsForEntreprise(userId, year, month);
    }
}
