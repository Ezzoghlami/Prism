package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.Data;

import java.util.List;

/**
 * Request body for POST /api/timetable/optimize.
 * The client passes the timetable ID to optimize all its slots.
 */
@Data
public class OptimizationRequest {

    /** ID of the Timetable to optimize (all slots within it). */
    private Long timetableId;

    /** IDs of specific TimetableSlots to optimize (optional - if not provided, optimizes all slots in timetable). */
    private List<Long> slotIds;

    /** Establishment scope (professional context-based input). */
    private Long establishmentId;

    /** Academic year filter, e.g. "2025-2026". */
    private String academicYear;

    /** Semester filter, accepted values like "S1", "S2", "Semester 1", "Semester 2". */
    private String semester;

    /** Week start date filter, accepted formats: yyyy-MM-dd or dd/MM/yyyy. */
    private String weekStart;

    /** Scope mode: CLASS, LEVEL, ALL (or ESTABLISHMENT). */
    private String mode;

    /** Class-level filter for mode LEVEL. */
    private String level;

    /** Class name filter for mode CLASS (fallback if classId not provided). */
    private String className;

    /** Class id filter for mode CLASS (preferred when available). */
    private Long classId;

    // ── Scoring weights ─────────────────────────────────────────────────────
    // Each weight is in [0.0 .. 2.0].  Default = 1.0 (all objectives enabled).
    // Set to 0 to disable an objective.

    /** Weight for "minimize gaps in students' day" objective. */
    private double gapWeight = 1.0;

    /** Weight for "balance teacher load across the week" objective. */
    private double teacherLoadWeight = 1.0;

    /** Weight for "group same-level courses on same days" objective. */
    private double levelGroupingWeight = 0.5;

    /** Max iterations of the local-search loop (safety cap, default 500). */
    private int maxIterations = 500;
}