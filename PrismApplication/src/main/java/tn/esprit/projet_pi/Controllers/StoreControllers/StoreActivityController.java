package tn.esprit.projet_pi.Controllers.StoreControllers;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.analytics.StoreActivityHeartbeatRequest;
import tn.esprit.projet_pi.Services.StoreServices.Implementations.StoreActivityService;

@RestController
@RequestMapping("/api/store/activity")
@CrossOrigin("*")
public class StoreActivityController {

    private final StoreActivityService storeActivityService;

    public StoreActivityController(StoreActivityService storeActivityService) {
        this.storeActivityService = storeActivityService;
    }

    @PostMapping("/heartbeat")
    public void heartbeat(@Valid @RequestBody StoreActivityHeartbeatRequest request) {
        storeActivityService.recordHeartbeat(request.sessionId(), request.path());
    }
}
