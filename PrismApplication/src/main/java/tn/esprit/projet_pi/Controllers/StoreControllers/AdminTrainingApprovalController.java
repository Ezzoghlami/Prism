package tn.esprit.projet_pi.Controllers.StoreControllers;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.training.TrainingProposalResponse;
import tn.esprit.projet_pi.DTO.StoreDto.training.TrainingRejectRequest;
import tn.esprit.projet_pi.Enums.StoreEnums.TrainingProposalStatus;
import tn.esprit.projet_pi.Services.StoreServices.TrainingProposalService;

import java.util.List;

@RestController
@RequestMapping("/api/admin/trainings/proposals")
@CrossOrigin("*")
public class AdminTrainingApprovalController {

    private final TrainingProposalService trainingProposalService;

    public AdminTrainingApprovalController(TrainingProposalService trainingProposalService) {
        this.trainingProposalService = trainingProposalService;
    }

    @GetMapping
    public List<TrainingProposalResponse> list(@RequestParam(required = false) TrainingProposalStatus status) {
        return trainingProposalService.listForAdmin(status);
    }

    @PutMapping("/{id}/approve")
    public TrainingProposalResponse approve(@PathVariable Integer id) {
        return trainingProposalService.approve(id);
    }

    @PutMapping("/{id}/reject")
    public TrainingProposalResponse reject(
            @PathVariable Integer id,
            @Valid @RequestBody TrainingRejectRequest request
    ) {
        return trainingProposalService.reject(id, request);
    }
}
