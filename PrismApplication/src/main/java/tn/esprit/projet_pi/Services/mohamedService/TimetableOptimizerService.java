package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.projet_pi.DTO.mohamedDto.OptimizationRequest;
import tn.esprit.projet_pi.DTO.mohamedDto.OptimizationResult;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentTimeSlot;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.mohamedEnums.DayOfWeek;
import tn.esprit.projet_pi.Enums.mohamedEnums.Semester;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentTimeSlotRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

/**
 * AI Timetable Optimizer — local search (hill-climbing with random restarts).
 *
 * Three scoring objectives:
 *   1. Gap penalty       — penalises empty time-holes in a class's day
 *   2. Teacher load      — penalises uneven session spread across Mon–Fri
 *   3. Level grouping    — rewards same-level classes sharing free days
 *
 * The optimizer works by proposing DAY-swaps between pairs of slots that
 * belong to the same timetable (same class, same academic year).  A swap
 * moves slot A to slot B's day and vice-versa, keeping rooms and time-
 * windows intact.  Only feasible swaps (no room/teacher collision) are
 * accepted, and only when they improve the total weighted score.
 */
@Service
@RequiredArgsConstructor
public class TimetableOptimizerService {

    private final TimetableSlotRepository slotRepo;
    private final EstablishmentTimeSlotRepository establishmentTimeSlotRepo;

    // ── ordered Mon-Fri array for index math ───────────────────────────────
    private static final DayOfWeek[] DAYS = {
            DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
            DayOfWeek.THURSDAY, DayOfWeek.FRIDAY
    };

    // ────────────────────────────────────────────────────────────────────────
    //  Public entry point
    // ────────────────────────────────────────────────────────────────────────

    @Transactional
    public OptimizationResult optimize(OptimizationRequest req) {
        // 1. Resolve optimization scope
        List<TimetableSlot> slots = resolveSlots(req);

        if (slots.isEmpty()) {
            OptimizationResult empty = new OptimizationResult();
            empty.setScoreBefore(0);
            empty.setScoreAfter(0);
            return empty;
        }

        // 2. Context for hard constraints (global existing slots)
        List<TimetableSlot> allSlots = slotRepo.findAll();
        Set<Long> workingIds = slots.stream().map(TimetableSlot::getId).collect(Collectors.toSet());
        List<TimetableSlot> fixedContext = allSlots.stream()
                .filter(s -> s.getId() != null && !workingIds.contains(s.getId()))
                .collect(Collectors.toList());

        // 3. Snapshot scores before
        double gapBefore     = computeGapPenalty(slots);
        double loadBefore    = computeTeacherLoadVariance(slots);
        double levelBefore   = computeLevelGroupingPenalty(slots);
        double scoreBefore   = weightedScore(gapBefore, loadBefore, levelBefore, req);

        // 4. Run simulated annealing + local improvement
        OptimizationResult result = new OptimizationResult();
        result.setGapPenaltyBefore(gapBefore);
        result.setTeacherLoadVarianceBefore(loadBefore);
        result.setLevelGroupingPenaltyBefore(levelBefore);
        result.setScoreBefore(scoreBefore);

        int swapsApplied   = 0;
        int iterationsRun  = 0;

        List<TimetableSlot> working = new ArrayList<>(slots);
        List<TimeBlock> candidateBlocks = collectCandidateBlocks(working);
        Random random = new Random();
        double currentScore = scoreBefore;
        double bestScore = scoreBefore;
        Map<Long, SlotPlacement> bestState = snapshotPlacements(working);

        double temperature = 1.0;
        double cooling = 0.995;
        int maxIterations = Math.max(0, req.getMaxIterations());

        for (int iter = 0; iter < maxIterations; iter++) {
            iterationsRun++;
            Move move = proposeMove(working, random, candidateBlocks);
            if (move == null) {
                break;
            }

            if (!moveIsFeasible(move, working, fixedContext)) {
                continue;
            }

            applyMove(move);
            double newScore = weightedScore(
                    computeGapPenalty(working),
                    computeTeacherLoadVariance(working),
                    computeLevelGroupingPenalty(working),
                    req);

            double delta = newScore - currentScore;
            boolean accept = delta <= 0 || Math.exp(-delta / Math.max(temperature, 0.0001)) > random.nextDouble();

            if (accept) {
                if (delta < 0) {
                    OptimizationResult.SwapInfo info = new OptimizationResult.SwapInfo();
                    info.setSlotAId(move.a().getId());
                    info.setSlotBId(move.b() != null ? move.b().getId() : null);
                    info.setScoreDelta(-delta);
                    info.setReason(classifyMoveReason(move, req));
                    result.getSwaps().add(info);
                    swapsApplied++;
                }
                currentScore = newScore;
                if (newScore < bestScore) {
                    bestScore = newScore;
                    bestState = snapshotPlacements(working);
                }
            } else {
                revertMove(move);
            }

            temperature *= cooling;
        }

        restorePlacements(working, bestState);
        swapsApplied += runGreedyPolish(working, fixedContext, req, candidateBlocks, result);

        // 5. Persist all changed slots
        slotRepo.saveAll(working);

        // 6. Fill result
        double gapAfter   = computeGapPenalty(working);
        double loadAfter  = computeTeacherLoadVariance(working);
        double levelAfter = computeLevelGroupingPenalty(working);
        double scoreAfter = weightedScore(gapAfter, loadAfter, levelAfter, req);

        result.setGapPenaltyAfter(gapAfter);
        result.setTeacherLoadVarianceAfter(loadAfter);
        result.setLevelGroupingPenaltyAfter(levelAfter);
        result.setScoreAfter(scoreAfter);
        result.setIterationsRun(iterationsRun);
        result.setSwapsApplied(swapsApplied);

        double improvement = (scoreBefore > 0)
                ? (scoreBefore - scoreAfter) / scoreBefore * 100.0
                : 0.0;
        result.setImprovementPercent(Math.max(0, improvement));

        return result;
    }

    private List<TimetableSlot> resolveSlots(OptimizationRequest req) {
        if (req.getSlotIds() != null && !req.getSlotIds().isEmpty()) {
            return slotRepo.findAllById(req.getSlotIds());
        }
        if (req.getTimetableId() != null) {
            return slotRepo.findByTimetableId(req.getTimetableId());
        }
        if (req.getEstablishmentId() == null || req.getWeekStart() == null || req.getWeekStart().isBlank()) {
            return Collections.emptyList();
        }

        LocalDate weekStart = parseFlexibleDate(req.getWeekStart());
        LocalDate weekEnd = weekStart.plusDays(4);
        List<TimetableSlot> scoped = slotRepo
                .findBySlotDateBetweenAndTimetable_SchoolClass_Department_Establishment_Id(
                        weekStart, weekEnd, req.getEstablishmentId());

        Semester semester = parseSemester(req.getSemester());
        String academicYear = normalize(req.getAcademicYear());
        String mode = normalize(req.getMode());
        String level = normalize(req.getLevel());
        String className = normalize(req.getClassName());
        Long classId = req.getClassId();

        return scoped.stream()
                .filter(s -> academicYear == null || academicYear.equalsIgnoreCase(
                        normalize(s.getTimetable().getAcademicYear())))
                .filter(s -> semester == null || semester == s.getTimetable().getSemester())
                .filter(s -> {
                    if (mode == null || mode.equals("ALL") || mode.equals("ESTABLISHMENT")) {
                        return true;
                    }
                    if (mode.equals("LEVEL")) {
                        return level != null && level.equalsIgnoreCase(
                                normalize(s.getTimetable().getSchoolClass().getLevel()));
                    }
                    if (mode.equals("CLASS")) {
                        if (classId != null) {
                            return classId.equals(s.getTimetable().getSchoolClass().getId());
                        }
                        return className != null && className.equalsIgnoreCase(
                                normalize(s.getTimetable().getSchoolClass().getName()));
                    }
                    return true;
                })
                .collect(Collectors.toList());
    }

    private LocalDate parseFlexibleDate(String value) {
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDate.parse(value, DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        } catch (DateTimeParseException ignored) {
        }
        throw new IllegalArgumentException("Invalid weekStart date format. Use yyyy-MM-dd or dd/MM/yyyy.");
    }

    private Semester parseSemester(String raw) {
        String s = normalize(raw);
        if (s == null) return null;
        if (s.equals("S1") || s.equals("SEMESTER1") || s.equals("SEMESTER_1") || s.equals("SEMESTER 1")) {
            return Semester.S1;
        }
        if (s.equals("S2") || s.equals("SEMESTER2") || s.equals("SEMESTER_2") || s.equals("SEMESTER 2")) {
            return Semester.S2;
        }
        return null;
    }

    private String normalize(String s) {
        return s == null ? null : s.trim().toUpperCase();
    }

    private List<TimeBlock> collectCandidateBlocks(List<TimetableSlot> working) {
        if (working.isEmpty()) {
            return Collections.emptyList();
        }
        Long establishmentId = working.get(0).getTimetable()
                .getSchoolClass().getDepartment().getEstablishment().getId();
        List<EstablishmentTimeSlot> configured = establishmentTimeSlotRepo
                .findByEstablishmentIdOrderBySlotOrder(establishmentId);

        List<TimeBlock> blocks = configured.stream()
                .filter(s -> s.getStartTime() != null
                        && s.getEndTime() != null
                        && s.getEndTime().isAfter(s.getStartTime()))
                .map(s -> new TimeBlock(s.getStartTime(), s.getEndTime()))
                .distinct()
                .collect(Collectors.toList());

        if (!blocks.isEmpty()) {
            return blocks;
        }

        return working.stream()
                .map(s -> new TimeBlock(s.getStartTime(), s.getEndTime()))
                .distinct()
                .collect(Collectors.toList());
    }

    // ────────────────────────────────────────────────────────────────────────
    //  Objective 1 — GAP PENALTY
    //  For each class, for each day, count the number of "empty" time slots
    //  between the first and last session of that day.
    //  A day with sessions at slots 1,3,5 has gap = 2.
    // ────────────────────────────────────────────────────────────────────────

    double computeGapPenalty(List<TimetableSlot> slots) {
        // Group by (timetableId, dayOfWeek)
        Map<String, List<TimetableSlot>> byClassDay = slots.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getTimetable().getId() + "_" + s.getDayOfWeek()));

        double totalGap = 0;
        for (List<TimetableSlot> daySlots : byClassDay.values()) {
            if (daySlots.size() < 2) continue;

            // Sort by start time
            List<LocalTime> starts = daySlots.stream()
                    .map(TimetableSlot::getStartTime)
                    .sorted()
                    .collect(Collectors.toList());

            LocalTime earliest = starts.get(0);
            LocalTime latest   = daySlots.stream()
                    .map(TimetableSlot::getEndTime)
                    .max(Comparator.naturalOrder())
                    .orElse(earliest);

            // Total span in minutes
            long spanMinutes = java.time.Duration.between(earliest, latest).toMinutes();

            // Occupied minutes
            long occupiedMinutes = daySlots.stream()
                    .mapToLong(s -> java.time.Duration.between(
                            s.getStartTime(), s.getEndTime()).toMinutes())
                    .sum();

            totalGap += Math.max(0, spanMinutes - occupiedMinutes);
        }
        // Normalise to hours
        return totalGap / 60.0;
    }

    // ────────────────────────────────────────────────────────────────────────
    //  Objective 2 — TEACHER LOAD VARIANCE
    //  For each teacher, count sessions per day and compute the variance
    //  across Mon–Fri.  High variance = sessions are bunched on few days.
    // ────────────────────────────────────────────────────────────────────────

    double computeTeacherLoadVariance(List<TimetableSlot> slots) {
        // Group by teacherId → dayOfWeek → count
        Map<Long, Map<DayOfWeek, Long>> byTeacher = slots.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getTeacher() != null ? s.getTeacher().getId() : null,
                        Collectors.groupingBy(
                                TimetableSlot::getDayOfWeek,
                                Collectors.counting())));

        double totalVariance = 0;
        for (Map<DayOfWeek, Long> dayMap : byTeacher.values()) {
            double mean = dayMap.values().stream()
                    .mapToLong(Long::longValue).average().orElse(0);

            // Variance across all 5 days (days with 0 sessions count as 0)
            double var = 0;
            for (DayOfWeek d : DAYS) {
                double count = dayMap.getOrDefault(d, 0L);
                var += Math.pow(count - mean, 2);
            }
            totalVariance += var / 5.0;
        }
        return totalVariance;
    }

    // ────────────────────────────────────────────────────────────────────────
    //  Objective 3 — LEVEL GROUPING PENALTY
    //  For two classes at the same level, count the number of days where
    //  one class has sessions and the other does not (misaligned free days).
    //  Lower = better (free days are aligned → shared resources can be freed).
    // ────────────────────────────────────────────────────────────────────────

    double computeLevelGroupingPenalty(List<TimetableSlot> slots) {
        // Map level → set of timetable IDs
        Map<String, List<Long>> levelToTimetables = slots.stream()
                .collect(Collectors.groupingBy(
                        s -> Optional.ofNullable(
                                        s.getTimetable().getSchoolClass().getLevel())
                                .orElse("UNKNOWN"),
                        Collectors.mapping(
                                s -> s.getTimetable().getId(),
                                Collectors.toList())))
                .entrySet().stream()
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        e -> e.getValue().stream().distinct().collect(Collectors.toList())));

        // For each level with multiple timetables, compute day-activity mismatch
        double penalty = 0;
        for (Map.Entry<String, List<Long>> entry : levelToTimetables.entrySet()) {
            List<Long> timetableIds = entry.getValue();
            if (timetableIds.size() < 2) continue;

            // Which days does each timetable have sessions?
            Map<Long, Set<DayOfWeek>> activeDays = new HashMap<>();
            for (TimetableSlot s : slots) {
                if (timetableIds.contains(s.getTimetable().getId())) {
                    activeDays.computeIfAbsent(
                                    s.getTimetable().getId(), k -> new HashSet<>())
                            .add(s.getDayOfWeek());
                }
            }

            // Pairwise mismatch: count days one has sessions but the other doesn't
            List<Long> ids = new ArrayList<>(activeDays.keySet());
            for (int i = 0; i < ids.size() - 1; i++) {
                for (int j = i + 1; j < ids.size(); j++) {
                    Set<DayOfWeek> a = activeDays.getOrDefault(ids.get(i), Set.of());
                    Set<DayOfWeek> b = activeDays.getOrDefault(ids.get(j), Set.of());
                    // Symmetric difference
                    Set<DayOfWeek> diff = new HashSet<>(a);
                    diff.addAll(b);
                    Set<DayOfWeek> intersection = new HashSet<>(a);
                    intersection.retainAll(b);
                    diff.removeAll(intersection);
                    penalty += diff.size();
                }
            }
        }
        return penalty;
    }

    // ────────────────────────────────────────────────────────────────────────
    //  Combined weighted score (lower = better)
    // ────────────────────────────────────────────────────────────────────────

    private double weightedScore(double gap, double load, double level,
                                 OptimizationRequest req) {
        return req.getGapWeight()          * gap
                + req.getTeacherLoadWeight()  * load
                + req.getLevelGroupingWeight() * level;
    }

    // ────────────────────────────────────────────────────────────────────────
    //  Swap helpers
    // ────────────────────────────────────────────────────────────────────────

    /**
     * A day-swap is feasible when:
     *  - Neither slot would get a room collision on the new day
     *    (another slot already using the same room at the same time on that day)
     *  - Neither slot would get a teacher collision on the new day
     *
     * We check within the in-memory working list only — fast, no DB calls.
     */
    private boolean moveIsFeasible(Move move, List<TimetableSlot> working, List<TimetableSlot> fixedContext) {
        if (move.type() == MoveType.SWAP) {
            applyMove(move);
            boolean valid = slotHasNoConflict(move.a(), working, fixedContext)
                    && slotHasNoConflict(move.b(), working, fixedContext);
            revertMove(move);
            return valid;
        }
        applyMove(move);
        boolean valid = slotHasNoConflict(move.a(), working, fixedContext);
        revertMove(move);
        return valid;
    }

    private boolean slotHasNoConflict(TimetableSlot candidate, List<TimetableSlot> working, List<TimetableSlot> fixedContext) {
        for (TimetableSlot other : working) {
            if (other == candidate) continue;
            if (isSameDateAndOverlap(candidate, other)) {
                if (other.getRoom().getId().equals(candidate.getRoom().getId())) return false;
                if (other.getTeacher() != null && candidate.getTeacher() != null 
                    && other.getTeacher().getId().equals(candidate.getTeacher().getId())) return false;
                if (other.getTimetable().getSchoolClass().getId()
                        .equals(candidate.getTimetable().getSchoolClass().getId())) return false;
            }
        }
        for (TimetableSlot other : fixedContext) {
            if (isSameDateAndOverlap(candidate, other)) {
                if (other.getRoom().getId().equals(candidate.getRoom().getId())) return false;
                if (other.getTeacher() != null && candidate.getTeacher() != null 
                    && other.getTeacher().getId().equals(candidate.getTeacher().getId())) return false;
                if (other.getTimetable().getSchoolClass().getId()
                        .equals(candidate.getTimetable().getSchoolClass().getId())) return false;
            }
        }
        return true;
    }

    private boolean isSameDateAndOverlap(TimetableSlot a, TimetableSlot b) {
        if (a.getSlotDate() != null && b.getSlotDate() != null) {
            if (!a.getSlotDate().equals(b.getSlotDate())) return false;
        } else if (a.getDayOfWeek() != b.getDayOfWeek()) {
            return false;
        }
        return a.getStartTime().isBefore(b.getEndTime())
                && a.getEndTime().isAfter(b.getStartTime());
    }

    private Move proposeMove(List<TimetableSlot> working, Random random, List<TimeBlock> candidateBlocks) {
        if (working.isEmpty()) return null;
        TimetableSlot a = working.get(random.nextInt(working.size()));
        double roll = random.nextDouble();
        boolean doSwap = working.size() > 1 && roll < 0.45;
        boolean doRetime = !candidateBlocks.isEmpty() && roll >= 0.45 && roll < 0.80;

        if (doSwap) {
            TimetableSlot b = working.get(random.nextInt(working.size()));
            int guard = 0;
            while ((b == a || b.getDayOfWeek() == a.getDayOfWeek()) && guard++ < 10) {
                b = working.get(random.nextInt(working.size()));
            }
            if (b == a || b.getDayOfWeek() == a.getDayOfWeek()) {
                return null;
            }
            return new Move(MoveType.SWAP, a, b);
        }

        if (doRetime) {
            TimeBlock target = candidateBlocks.get(random.nextInt(candidateBlocks.size()));
            if (!target.start().equals(a.getStartTime()) || !target.end().equals(a.getEndTime())) {
                return new Move(MoveType.RETIME, a, null, target.start(), target.end(), null);
            }
        }

        DayOfWeek newDay = DAYS[random.nextInt(DAYS.length)];
        if (newDay == a.getDayOfWeek()) return null;
        return new Move(MoveType.SINGLE_MOVE, a, null, null, null, newDay);
    }

    private void applyMove(Move move) {
        if (move.type() == MoveType.SWAP) {
            DayOfWeek aDay = move.a().getDayOfWeek();
            move.a().setDayOfWeek(move.b().getDayOfWeek());
            move.b().setDayOfWeek(aDay);
            if (move.a().getSlotDate() != null && move.b().getSlotDate() != null) {
                var tmp = move.a().getSlotDate();
                move.a().setSlotDate(move.b().getSlotDate());
                move.b().setSlotDate(tmp);
            }
            return;
        }
        if (move.type() == MoveType.RETIME) {
            move.a().setStartTime(move.targetStart());
            move.a().setEndTime(move.targetEnd());
            return;
        }
        move.a().setDayOfWeek(move.targetDay());
        if (move.a().getSlotDate() != null) {
            move.a().setSlotDate(shiftDateToDayOfWeek(move.a().getSlotDate(), move.targetDay()));
        }
    }

    private void revertMove(Move move) {
        move.a().setDayOfWeek(move.originalDayA());
        move.a().setSlotDate(move.originalDateA());
        move.a().setStartTime(move.originalStartA());
        move.a().setEndTime(move.originalEndA());
        if (move.type() == MoveType.SWAP && move.b() != null) {
            move.b().setDayOfWeek(move.originalDayB());
            move.b().setSlotDate(move.originalDateB());
            move.b().setStartTime(move.originalStartB());
            move.b().setEndTime(move.originalEndB());
        }
    }

    private LocalDate shiftDateToDayOfWeek(LocalDate baseDate, DayOfWeek target) {
        LocalDate weekStart = baseDate.minusDays(baseDate.getDayOfWeek().getValue() - 1L);
        int idx = Arrays.asList(DAYS).indexOf(target);
        if (idx < 0) return baseDate;
        return weekStart.plusDays(idx);
    }

    private Map<Long, SlotPlacement> snapshotPlacements(List<TimetableSlot> slots) {
        Map<Long, SlotPlacement> snapshot = new HashMap<>();
        for (TimetableSlot s : slots) {
            snapshot.put(s.getId(), new SlotPlacement(s.getDayOfWeek(), s.getSlotDate()));
        }
        return snapshot;
    }

    private void restorePlacements(List<TimetableSlot> slots, Map<Long, SlotPlacement> snapshot) {
        for (TimetableSlot s : slots) {
            SlotPlacement p = snapshot.get(s.getId());
            if (p != null) {
                s.setDayOfWeek(p.day());
                s.setSlotDate(p.date());
            }
        }
    }

    /** Best-effort label for what objective a swap primarily served. */
    private String classifySwapReason(TimetableSlot a, TimetableSlot b,
                                      OptimizationRequest req) {
        if (req.getGapWeight() >= req.getTeacherLoadWeight()
                && req.getGapWeight() >= req.getLevelGroupingWeight()) {
            return "gap-reduction";
        }
        if (req.getTeacherLoadWeight() >= req.getLevelGroupingWeight()) {
            return "load-balance";
        }
        return "level-group";
    }

    private String classifyMoveReason(Move move, OptimizationRequest req) {
        if (move.type() == MoveType.RETIME) {
            return "gap-reduction-retime";
        }
        if (move.type() == MoveType.SINGLE_MOVE) {
            return "annealing-day-move";
        }
        return classifySwapReason(move.a(), move.b(), req);
    }

    private int runGreedyPolish(List<TimetableSlot> working,
                                List<TimetableSlot> fixedContext,
                                OptimizationRequest req,
                                List<TimeBlock> candidateBlocks,
                                OptimizationResult result) {
        int applied = 0;
        boolean improved;
        do {
            improved = false;
            Move bestMove = null;
            double bestGain = 0;
            double base = weightedScore(
                    computeGapPenalty(working),
                    computeTeacherLoadVariance(working),
                    computeLevelGroupingPenalty(working),
                    req);

            for (TimetableSlot slot : working) {
                for (DayOfWeek day : DAYS) {
                    if (day == slot.getDayOfWeek()) continue;
                    Move move = new Move(MoveType.SINGLE_MOVE, slot, null, null, null, day);
                    if (!moveIsFeasible(move, working, fixedContext)) continue;
                    applyMove(move);
                    double score = weightedScore(
                            computeGapPenalty(working),
                            computeTeacherLoadVariance(working),
                            computeLevelGroupingPenalty(working),
                            req);
                    revertMove(move);
                    double gain = base - score;
                    if (gain > bestGain) {
                        bestGain = gain;
                        bestMove = move;
                    }
                }
                for (TimeBlock block : candidateBlocks) {
                    if (block.start().equals(slot.getStartTime()) && block.end().equals(slot.getEndTime())) continue;
                    Move move = new Move(MoveType.RETIME, slot, null, block.start(), block.end(), null);
                    if (!moveIsFeasible(move, working, fixedContext)) continue;
                    applyMove(move);
                    double score = weightedScore(
                            computeGapPenalty(working),
                            computeTeacherLoadVariance(working),
                            computeLevelGroupingPenalty(working),
                            req);
                    revertMove(move);
                    double gain = base - score;
                    if (gain > bestGain) {
                        bestGain = gain;
                        bestMove = move;
                    }
                }
            }

            if (bestMove != null && bestGain > 1e-6) {
                applyMove(bestMove);
                OptimizationResult.SwapInfo info = new OptimizationResult.SwapInfo();
                info.setSlotAId(bestMove.a().getId());
                info.setSlotBId(bestMove.b() != null ? bestMove.b().getId() : null);
                info.setScoreDelta(bestGain);
                info.setReason("greedy-polish-" + classifyMoveReason(bestMove, req));
                result.getSwaps().add(info);
                applied++;
                improved = true;
            }
        } while (improved);
        return applied;
    }

    private enum MoveType { SWAP, SINGLE_MOVE, RETIME }

    private record SlotPlacement(DayOfWeek day, LocalDate date) {}

    private record TimeBlock(LocalTime start, LocalTime end) {}

    private record Move(
            MoveType type,
            TimetableSlot a,
            TimetableSlot b,
            DayOfWeek originalDayA,
            DayOfWeek originalDayB,
            LocalDate originalDateA,
            LocalDate originalDateB,
            LocalTime originalStartA,
            LocalTime originalEndA,
            LocalTime originalStartB,
            LocalTime originalEndB,
            LocalTime targetStart,
            LocalTime targetEnd,
            DayOfWeek targetDay
    ) {
        Move(MoveType type, TimetableSlot a, TimetableSlot b) {
            this(type, a, b,
                    a.getDayOfWeek(),
                    b != null ? b.getDayOfWeek() : null,
                    a.getSlotDate(),
                    b != null ? b.getSlotDate() : null,
                    a.getStartTime(),
                    a.getEndTime(),
                    b != null ? b.getStartTime() : null,
                    b != null ? b.getEndTime() : null,
                    null, null, null);
        }

        Move(MoveType type, TimetableSlot a, TimetableSlot b, LocalTime targetStart, LocalTime targetEnd, DayOfWeek targetDay) {
            this(type, a, b,
                    a.getDayOfWeek(),
                    b != null ? b.getDayOfWeek() : null,
                    a.getSlotDate(),
                    b != null ? b.getSlotDate() : null,
                    a.getStartTime(),
                    a.getEndTime(),
                    b != null ? b.getStartTime() : null,
                    b != null ? b.getEndTime() : null,
                    targetStart, targetEnd, targetDay);
        }
    }
}