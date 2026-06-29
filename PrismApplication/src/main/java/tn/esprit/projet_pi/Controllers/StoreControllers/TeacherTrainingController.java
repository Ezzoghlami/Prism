package tn.esprit.projet_pi.Controllers.StoreControllers;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.StoreDto.training.TeacherTrainingDashboardResponse;
import tn.esprit.projet_pi.DTO.StoreDto.training.TrainingProposalRequest;
import tn.esprit.projet_pi.DTO.StoreDto.training.TrainingProposalResponse;
import tn.esprit.projet_pi.Services.StoreServices.TrainingProposalService;

import java.util.List;

@RestController
@RequestMapping("/api/teacher/trainings")
@CrossOrigin("*")
public class TeacherTrainingController {

    private final TrainingProposalService trainingProposalService;

    public TeacherTrainingController(TrainingProposalService trainingProposalService) {
        this.trainingProposalService = trainingProposalService;
    }

    @PostMapping
    public TrainingProposalResponse create(@Valid @RequestBody TrainingProposalRequest request) {
        return trainingProposalService.createForTeacher(request);
    }

    @GetMapping("/mine")
    public List<TrainingProposalResponse> listMine() {
        return trainingProposalService.listMine();
    }

    @PutMapping("/{id}")
    public TrainingProposalResponse update(
            @PathVariable Integer id,
            @Valid @RequestBody TrainingProposalRequest request
    ) {
        return trainingProposalService.updateMine(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Integer id) {
        trainingProposalService.deleteMine(id);
    }

    @GetMapping("/dashboard")
    public TeacherTrainingDashboardResponse dashboard() {
        return trainingProposalService.getMyDashboard();
    }
}
