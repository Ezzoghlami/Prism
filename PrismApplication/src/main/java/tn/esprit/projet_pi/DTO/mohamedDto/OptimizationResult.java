package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

/**
 * Returned by POST /api/timetable/optimize.
 * Contains the final score, per-objective breakdown, and a list of swaps applied.
 */
@Data
public class OptimizationResult {

    // ── Scores ───────────────────────────────────────────────────────────────

    /** Score before optimization (lower = worse). */
    private double scoreBefore;

    /** Score after optimization (lower = better). */
    private double scoreAfter;

    /** Improvement in percent: (scoreBefore - scoreAfter) / scoreBefore * 100 */
    private double improvementPercent;

    // ── Per-objective breakdown ───────────────────────────────────────────────

    private double gapPenaltyBefore;
    private double gapPenaltyAfter;

    private double teacherLoadVarianceBefore;
    private double teacherLoadVarianceAfter;

    private double levelGroupingPenaltyBefore;
    private double levelGroupingPenaltyAfter;

    // ── Search stats ─────────────────────────────────────────────────────────

    private int iterationsRun;
    private int swapsApplied;

    // ── Applied swaps log ────────────────────────────────────────────────────

    private List<SwapInfo> swaps = new ArrayList<>();

    @Data
    public static class SwapInfo {
        private Long slotAId;
        private Long slotBId;
        private String reason;      // e.g. "gap-reduction", "load-balance", "level-group"
        private double scoreDelta;  // how much the total score improved
    }
}