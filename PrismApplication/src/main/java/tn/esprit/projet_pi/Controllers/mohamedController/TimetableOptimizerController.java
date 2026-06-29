package tn.esprit.projet_pi.Controllers.mohamedController;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.projet_pi.DTO.mohamedDto.OptimizationRequest;
import tn.esprit.projet_pi.DTO.mohamedDto.OptimizationResult;
import tn.esprit.projet_pi.Services.mohamedService.TimetableOptimizerService;

/**
 * REST controller for the AI timetable optimizer.
 *
 * POST /api/timetable/optimize
 *   Body: { slotIds: [1,2,3,...], gapWeight: 1.0, teacherLoadWeight: 1.0,
 *            levelGroupingWeight: 0.5, maxIterations: 500 }
 *   Returns: OptimizationResult with score breakdown and applied swaps.
 *
 * GET /api/timetable/optimize/score?slotIds=1,2,3
 *   Returns the current score without applying any changes.
 */
@RestController
@RequestMapping("/api/timetable/optimize")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class TimetableOptimizerController {

    private final TimetableOptimizerService optimizerService;

    /**
     * Run the optimizer on the given slot IDs.
     * Swaps are persisted to the database.
     */
    @PostMapping
    public ResponseEntity<OptimizationResult> optimize(
            @RequestBody OptimizationRequest request) {

        boolean hasSlotIds = request.getSlotIds() != null && !request.getSlotIds().isEmpty();
        boolean hasTimetableId = request.getTimetableId() != null;
        boolean hasScopedFilters = request.getEstablishmentId() != null
                || request.getWeekStart() != null
                || request.getMode() != null;

        if (!hasSlotIds && !hasTimetableId && !hasScopedFilters) {
            return ResponseEntity.badRequest().build();
        }

        OptimizationResult result = optimizerService.optimize(request);
        return ResponseEntity.ok(result);
    }

    /**
     * Dry-run: compute current scores WITHOUT modifying anything.
     * Useful so the front-end can show "before" numbers before the user
     * decides to run the optimizer.
     */
    @GetMapping("/score")
    public ResponseEntity<OptimizationResult> score(
            @RequestParam java.util.List<Long> slotIds) {

        OptimizationRequest dryRun = new OptimizationRequest();
        dryRun.setSlotIds(slotIds);
        dryRun.setMaxIterations(0);   // zero iterations = score only

        OptimizationResult result = optimizerService.optimize(dryRun);
        return ResponseEntity.ok(result);
    }
}