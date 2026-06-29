package tn.esprit.projet_pi.Controllers.StoreControllers;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.format.annotation.DateTimeFormat;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.AdminStoreAnalyticsResponse;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.StoreAnalyticsDto;
import tn.esprit.projet_pi.Services.StoreServices.Implementations.AdminStoreAnalyticsService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/store/analytics")
@CrossOrigin("*")
public class AdminStoreAnalyticsController {

    private final AdminStoreAnalyticsService adminStoreAnalyticsService;

    public AdminStoreAnalyticsController(AdminStoreAnalyticsService adminStoreAnalyticsService) {
        this.adminStoreAnalyticsService = adminStoreAnalyticsService;
    }

    @GetMapping("/overview")
    public AdminStoreAnalyticsResponse overview(
            @RequestParam(defaultValue = "30") Integer days
    ) {
        int safeDays = days == null ? 30 : days;
        return adminStoreAnalyticsService.overview(safeDays);
    }

    @GetMapping("/today")
    public StoreAnalyticsDto today() {
        return adminStoreAnalyticsService.today();
    }

    @GetMapping("/live")
    public StoreAnalyticsDto live() {
        return adminStoreAnalyticsService.live();
    }

    @GetMapping("/range")
    public StoreAnalyticsDto range(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return adminStoreAnalyticsService.range(from, to);
    }
}
