package tn.esprit.projet_pi.Services.mohamedService;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.DTO.mohamedDto.*;

import tn.esprit.projet_pi.Entities.Learning.Course;
import tn.esprit.projet_pi.Entities.Learning.TeacherCourseClass;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.*;
import tn.esprit.projet_pi.Enums.mohamedEnums.DayOfWeek;
import tn.esprit.projet_pi.Enums.mohamedEnums.Semester;
import tn.esprit.projet_pi.Enums.mohamedEnums.SessionCategory;
import tn.esprit.projet_pi.Enums.mohamedEnums.SessionType;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.*;

@Service
@RequiredArgsConstructor
public class TimetableService {

    private final TimetableRepository timetableRepo;
    private final TimetableSlotRepository slotRepo;
    private final SchoolClassRepository classRepo;
    private final RoomRepository roomRepo;

    private final CourseRepository courseRepo;
    private final TeacherCourseRepository teacherCourseRepo;
    private final TeacherCourseClassRepository teacherCourseClassRepo;
    private final EstablishmentTimeSlotRepository timeSlotRepo;
    private final PublicHolidayService holidayService;
    private final UserRepository userRepository;

    private static final String COUNTRY_CODE = "TN";

    private static final DayOfWeek[] ALL_DAYS = {
            DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
            DayOfWeek.THURSDAY, DayOfWeek.FRIDAY
    };
    private DayOfWeek toDayOfWeek(LocalDate date) {
        return switch (date.getDayOfWeek()) {
            case MONDAY -> DayOfWeek.MONDAY;
            case TUESDAY -> DayOfWeek.TUESDAY;
            case WEDNESDAY -> DayOfWeek.WEDNESDAY;
            case THURSDAY -> DayOfWeek.THURSDAY;
            case FRIDAY -> DayOfWeek.FRIDAY;
            default -> DayOfWeek.MONDAY;
        };
    }

    @PersistenceContext
    private EntityManager entityManager;
    @Transactional
    public TimetableSlot addRattrapage(RattrapageDTO dto) {
        SchoolClass sc = classRepo.findById(dto.getClassId())
                .orElseThrow(() -> new RuntimeException("Class not found"));

        Timetable timetable = timetableRepo
                .findBySchoolClassIdAndSemesterAndAcademicYear(
                        sc.getId(),
                        Semester.valueOf(dto.getSemester()),
                        dto.getAcademicYear())
                .orElseGet(() -> {
                    Timetable t = new Timetable();
                    t.setSchoolClass(sc);
                    t.setSemester(Semester.valueOf(dto.getSemester()));
                    t.setAcademicYear(dto.getAcademicYear());
                    return timetableRepo.save(t);
                });

        Room room = roomRepo.findById(dto.getRoomId())
                .orElseThrow(() -> new RuntimeException("Room not found"));

        User teacher = userRepository.findById(dto.getTeacherId())
                .orElseThrow(() -> new RuntimeException("Teacher not found with ID: " + dto.getTeacherId()));

        DayOfWeek day = switch (dto.getDate().getDayOfWeek()) {
            case MONDAY -> DayOfWeek.MONDAY;
            case TUESDAY -> DayOfWeek.TUESDAY;
            case WEDNESDAY -> DayOfWeek.WEDNESDAY;
            case THURSDAY -> DayOfWeek.THURSDAY;
            case FRIDAY -> DayOfWeek.FRIDAY;
            case SATURDAY -> DayOfWeek.SATURDAY;
            case SUNDAY -> DayOfWeek.SUNDAY;
        };

        TimetableSlot slot = new TimetableSlot();
        slot.setTimetable(timetable);
        slot.setCourseId(dto.getCourseId());
        slot.setTeacher(teacher);
        slot.setRoom(room);
        slot.setDayOfWeek(day);
        slot.setSlotDate(dto.getDate());
        slot.setStartTime(dto.getStartTime());
        slot.setEndTime(dto.getEndTime());
        slot.setSessionType(dto.getSessionType());
        slot.setSessionCategory(SessionCategory.RATTRAPAGE);

        slot = slotRepo.save(slot);
        ensureTeacherCourseClassLink(teacher, dto.getCourseId(), sc);
        return slot;
    }

    public List<User> getTeachersByClass(Long classId) {
        return slotRepo.findDistinctTeachersByClassId(classId);
    }

    @Transactional
    public TimetableGenerationResult generateTimetable(
            Long establishmentId, Long classId, String level,
            Semester semester, String academicYear,
            List<Long> courseIds, LocalDate weekStart) {
        LocalDate weekEnd = weekStart.plusDays(4); // Friday
        TimetableGenerationResult result = new TimetableGenerationResult();
        String countryCode = "TN";

        // Build real working days for this specific week
        List<LocalDate> workingDays = new ArrayList<>();
        List<String> skippedHolidays = new ArrayList<>();

        for (int i = 0; i < 5; i++) {
            LocalDate day = weekStart.plusDays(i);
            // Skip weekends just in case weekStart is not Monday
            if (day.getDayOfWeek() == java.time.DayOfWeek.SATURDAY
                    || day.getDayOfWeek() == java.time.DayOfWeek.SUNDAY) continue;

            if (holidayService.isHoliday(day, countryCode)) {
                String name = holidayService.getHolidayName(day, countryCode);
                skippedHolidays.add(day + " â€” " + (name != null ? name : "Public holiday"));
            } else {
                workingDays.add(day);
            }
            result.getWeekDates().add(day.toString());
        }

        result.getSkippedHolidays().addAll(skippedHolidays);

        List<SchoolClass> classes = resolveTargetClasses(establishmentId, classId, level);

        if (classes.isEmpty()) {
            TimetableGenerationResult.UnscheduledCourseInfo info =
                    new TimetableGenerationResult.UnscheduledCourseInfo();
            info.setCourseId(null);
            info.setReason("NO_CLASSES_FOUND");
            info.setDetail(classId != null
                    ? "No active class found for classId '" + classId + "'."
                    : "No active classes found for level '" + level + "'.");
            result.getUnscheduledCourses().add(info);
            return result;
        }

        // Check rooms
        List<Room> availableRooms = roomRepo
                .findByEstablishmentIdAndIsAvailableTrue(establishmentId);

        if (availableRooms.isEmpty()) {
            for (Long courseId : courseIds) {
                TimetableGenerationResult.UnscheduledCourseInfo info =
                        new TimetableGenerationResult.UnscheduledCourseInfo();
                info.setCourseId(courseId);
                info.setReason("NO_ROOMS_AVAILABLE");
                info.setDetail("No available rooms in this establishment.");
                result.getUnscheduledCourses().add(info);
            }
            return result;
        }

        // Load time slots
        List<EstablishmentTimeSlot> timeSlots = timeSlotRepo
                .findByEstablishmentIdOrderBySlotOrder(establishmentId);
        if (timeSlots.isEmpty()) {
            timeSlots = List.of(
                    createDefaultSlot(1, 8, 0, 10, 0),
                    createDefaultSlot(2, 10, 0, 12, 0)
            );
        }

        if (workingDays.isEmpty()) {
            for (Long courseId : courseIds) {
                TimetableGenerationResult.UnscheduledCourseInfo info =
                        new TimetableGenerationResult.UnscheduledCourseInfo();
                info.setCourseId(courseId);
                info.setReason("NO_AVAILABLE_DAYS");
                info.setDetail("All days this week are public holidays. " +
                        "Choose a different week.");
                result.getUnscheduledCourses().add(info);
            }
            return result;
        }

        result.setClassesProcessed(classes.size());
        List<TimetableSlot> scopedWeekSlots = new ArrayList<>(
                slotRepo.findBySlotDateBetweenAndTimetable_SchoolClass_Department_Establishment_Id(
                        weekStart, weekEnd, establishmentId));

        for (SchoolClass sc : classes) {

            Timetable timetable = timetableRepo
                    .findBySchoolClassIdAndSemesterAndAcademicYear(
                            sc.getId(), semester, academicYear)
                    .orElseGet(() -> {
                        Timetable t = new Timetable();
                        t.setSchoolClass(sc);
                        t.setSemester(semester);
                        t.setAcademicYear(academicYear);
                        return timetableRepo.save(t);
                    });

            clearExistingWeekForTimetable(timetable, weekStart, weekEnd, scopedWeekSlots);
            List<Long> sortedCourses = sortByFewestTeachers(courseIds);

            for (Long courseId : sortedCourses) {
                PlacementDecision decision = findBestPlacement(
                        courseId, sc, timetable, availableRooms, workingDays, timeSlots, scopedWeekSlots, weekStart, weekEnd);

                if (decision.placement() != null) {
                    PlacementCandidate placement = decision.placement();
                    TimetableSlot slot = new TimetableSlot();
                    slot.setTimetable(timetable);
                    slot.setCourseId(courseId);
                    slot.setTeacher(placement.teacher());
                    slot.setRoom(placement.room());
                    slot.setDayOfWeek(placement.dayOfWeek());
                    slot.setSlotDate(placement.slotDate());
                    slot.setStartTime(placement.startTime());
                    slot.setEndTime(placement.endTime());
                    slot.setSessionType(SessionType.LECTURE);
                    slot.setSessionCategory(SessionCategory.NORMAL);
                    slot = slotRepo.save(slot);
                    ensureTeacherCourseClassLink(placement.teacher(), courseId, sc);
                    entityManager.flush();
                    scopedWeekSlots.add(slot);
                    result.setScheduledCourses(result.getScheduledCourses() + 1);

                    TimetableGenerationResult.ScheduledSlotInfo info =
                            new TimetableGenerationResult.ScheduledSlotInfo();
                    info.setCourseId(courseId);
                    info.setTeacherId(placement.teacher().getId());
                    info.setRoomName(placement.room().getName());
                    info.setDayOfWeek(placement.dayOfWeek().name());
                    info.setSlotDate(placement.slotDate().toString());
                    info.setStartTime(placement.startTime().toString());
                    info.setEndTime(placement.endTime().toString());
                    info.setClassName(sc.getName());
                    result.getScheduledSlots().add(info);
                } else {
                    TimetableGenerationResult.UnscheduledCourseInfo info =
                            new TimetableGenerationResult.UnscheduledCourseInfo();
                    info.setCourseId(courseId);
                    info.setReason(decision.diagnosis().reason());
                    info.setDetail(decision.diagnosis().detail());
                    info.setSuggestions(decision.diagnosis().suggestions());
                    result.getUnscheduledCourses().add(info);
                }
            }
        }

        return result;
    }

    // --- Build working days, skipping public holidays ---
    private List<DayOfWeek> buildAvailableDays(int year) {
        List<DayOfWeek> availableDays = new ArrayList<>();
        Set<LocalDate> holidays = holidayService.getHolidays(year, COUNTRY_CODE);

        // Find the first full Mon-Fri week of September
        LocalDate weekStart = LocalDate.of(year, 9, 1);
        while (weekStart.getDayOfWeek() != java.time.DayOfWeek.MONDAY) {
            weekStart = weekStart.plusDays(1);
        }

        for (int i = 0; i < 5; i++) {
            LocalDate day = weekStart.plusDays(i);
            DayOfWeek mapped = holidayService.toDayOfWeek(day);
            if (mapped != null) {
                if (holidays.contains(day)) {
                    String holidayName = holidayService.getHolidayName(day, COUNTRY_CODE);
                    String label = day + " (" + (holidayName != null ? holidayName : "Public holiday") + ")";
                    // Don't add to available days â€” it's a holiday
                    // We still want to record it was skipped
                } else {
                    availableDays.add(mapped);
                }
            }
        }

        // If fewer than 5 days available, check next week too
        if (availableDays.size() < 5) {
            LocalDate nextWeek = weekStart.plusWeeks(1);
            for (int i = 0; i < 5 && availableDays.size() < 5; i++) {
                LocalDate day = nextWeek.plusDays(i);
                DayOfWeek mapped = holidayService.toDayOfWeek(day);
                if (mapped != null && !holidays.contains(day)
                        && !availableDays.contains(mapped)) {
                    availableDays.add(mapped);
                }
            }
        }

        return availableDays;
    }

    // --- Build skipped holidays list for result ---
    public List<String> getSkippedHolidays(int year) {
        List<String> skipped = new ArrayList<>();
        Set<LocalDate> holidays = holidayService.getHolidays(year, COUNTRY_CODE);

        LocalDate weekStart = LocalDate.of(year, 9, 1);
        while (weekStart.getDayOfWeek() != java.time.DayOfWeek.MONDAY) {
            weekStart = weekStart.plusDays(1);
        }

        for (int i = 0; i < 5; i++) {
            LocalDate day = weekStart.plusDays(i);
            if (holidays.contains(day)) {
                String name = holidayService.getHolidayName(day, COUNTRY_CODE);
                skipped.add(day + " â€” " + (name != null ? name : "Public holiday"));
            }
        }
        return skipped;
    }

    private FailureDiagnosis diagnoseFailure(Long courseId, int classSize,
                                            List<Room> availableRooms,
                                            String academicYear,
                                            List<LocalDate> workingDays,
                                            LocalDate weekStart) {

        List<TeacherCourse> eligible = teacherCourseRepo.findByCourseId(courseId);

        if (eligible.isEmpty()) {
            return diagnosis(
                    "NO_TEACHER_ASSIGNED",
                    "No teacher is assigned to course " + courseId + ". Assign at least one teacher before generating.",
                    "Assign at least one teacher to this course in teacher-course mapping.",
                    "If teachers exist, verify course ID " + courseId + " is correctly mapped.");
        }

        LocalDate weekEnd = workingDays.isEmpty()
                ? weekStart.plusDays(4)
                : workingDays.get(workingDays.size() - 1);

        boolean allFull = eligible.stream().allMatch(tc -> {
            long count = slotRepo.countByTeacherIdAndWeek(
                    tc.getTeacher().getId(), weekStart, weekEnd);
            return count >= 5;
        });

        if (allFull) {
            return diagnosis(
                    "TEACHER_OVERLOADED",
                    "All teachers for course " + courseId + " already have 5 courses this week.",
                    "Add another qualified teacher for this course.",
                    "Generate another week or reduce assigned courses for one teacher.");
        }


        boolean noRoomAvailable = availableRooms.stream()
                .filter(r -> r.getCapacity() >= classSize)
                .allMatch(r -> {
                    for (LocalDate d : workingDays) {
                        DayOfWeek dow = toDayOfWeek(d);
                        // If any working day has a free room, it's not a room problem
                        long conflicts = slotRepo.countRoomConflictsInWeek(
                                r.getId(), weekStart, weekEnd, dow,
                                LocalTime.of(8, 0), LocalTime.of(20, 0));
                        if (conflicts == 0) return false;
                    }
                    return true;
                });

        if (availableRooms.stream().noneMatch(r -> r.getCapacity() >= classSize)) {
            return diagnosis(
                    "NO_SUITABLE_ROOM",
                    "No room has enough capacity for " + classSize + " students.",
                    "Increase class room capacity or split this class into smaller groups.",
                    "Mark a larger room as available for this establishment.");
        }

        if (noRoomAvailable) {
            return diagnosis(
                    "NO_SUITABLE_ROOM",
                    "All rooms are fully booked this week. Try a different week or add more rooms.",
                    "Try generating another week.",
                    "Add additional slots or free up room allocations.");
        }

        if (workingDays.isEmpty()) {
            return diagnosis(
                    "NO_AVAILABLE_DAYS",
                    "All days this week are public holidays.",
                    "Select a week with working days.",
                    "Adjust academic calendar and holiday definitions if needed.");
        }

        return diagnosis(
                "NO_FREE_SLOT",
                "All slots for the week are occupied for course " + courseId +
                        ". Add more time slots in schedule configuration.",
                "Create extra establishment time slots.",
                "Reduce weekly load for this level or generate on another week.");
    }

    private FailureDiagnosis diagnosis(String reason, String detail, String... suggestions) {
        return new FailureDiagnosis(reason, detail, Arrays.asList(suggestions));
    }

    private record FailureDiagnosis(String reason, String detail, List<String> suggestions) { }

    private record PlacementCandidate(
            LocalDate slotDate,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            User teacher,
            Room room,
            int score) { }

    private record PlacementDecision(
            PlacementCandidate placement,
            FailureDiagnosis diagnosis) { }

    private List<SchoolClass> resolveTargetClasses(Long establishmentId, Long classId, String level) {
        if (classId != null) {
            return classRepo.findById(classId)
                    .filter(sc -> Boolean.TRUE.equals(sc.getActive()))
                    .filter(sc -> sc.getDepartment() != null
                            && sc.getDepartment().getEstablishment() != null
                            && Objects.equals(sc.getDepartment().getEstablishment().getId(), establishmentId))
                    .map(List::of)
                    .orElseGet(List::of);
        }
        if (level == null || level.isBlank()) {
            throw new IllegalArgumentException("Either classId or level must be provided.");
        }
        return classRepo.findByDepartmentEstablishmentIdAndLevelAndActiveTrue(establishmentId, level);
    }

    private void clearExistingWeekForTimetable(
            Timetable timetable,
            LocalDate weekStart,
            LocalDate weekEnd,
            List<TimetableSlot> scopedWeekSlots) {
        List<TimetableSlot> existingWeekSlots = slotRepo.findByTimetableId(timetable.getId()).stream()
                .filter(slot -> slot.getSlotDate() != null
                        && !slot.getSlotDate().isBefore(weekStart)
                        && !slot.getSlotDate().isAfter(weekEnd))
                .toList();

        if (existingWeekSlots.isEmpty()) {
            return;
        }

        Set<Long> existingIds = existingWeekSlots.stream()
                .map(TimetableSlot::getId)
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        slotRepo.deleteAll(existingWeekSlots);
        scopedWeekSlots.removeIf(slot -> slot.getId() != null && existingIds.contains(slot.getId()));
    }

    private PlacementDecision findBestPlacement(
            Long courseId,
            SchoolClass schoolClass,
            Timetable timetable,
            List<Room> availableRooms,
            List<LocalDate> workingDays,
            List<EstablishmentTimeSlot> timeSlots,
            List<TimetableSlot> scopedWeekSlots,
            LocalDate weekStart,
            LocalDate weekEnd) {
        List<TeacherCourse> eligibleAssignments = teacherCourseRepo.findByCourseId(courseId).stream()
                .filter(tc -> tc.getTeacher() != null)
                .toList();

        if (eligibleAssignments.isEmpty()) {
            return new PlacementDecision(null, diagnosis(
                    "NO_TEACHER_ASSIGNED",
                    "Course " + courseId + " has no teacher mapping.",
                    "Assign at least one teacher to this course before generating."));
        }

        List<User> teachers = eligibleAssignments.stream()
                .map(TeacherCourse::getTeacher)
                .filter(Objects::nonNull)
                .distinct()
                .sorted(Comparator
                        .comparingLong((User teacher) -> countTeacherWeeklyLoad(teacher.getId(), scopedWeekSlots, weekStart, weekEnd))
                        .thenComparing(User::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        boolean hasCapacityRoom = availableRooms.stream()
                .anyMatch(room -> room.getCapacity() >= schoolClass.getMaxStudents());
        if (!hasCapacityRoom) {
            return new PlacementDecision(null, diagnosis(
                    "NO_SUITABLE_ROOM",
                    "No room in the establishment can host class " + schoolClass.getName()
                            + " (" + schoolClass.getMaxStudents() + " students).",
                    "Increase room capacity or reduce class size."));
        }

        int classConflictCount = 0;
        int teacherConflictCount = 0;
        int teacherOverloadCount = 0;
        int roomConflictCount = 0;
        PlacementCandidate best = null;

        for (LocalDate realDate : workingDays) {
            DayOfWeek day = toDayOfWeek(realDate);
            for (EstablishmentTimeSlot timeSlot : timeSlots) {
                LocalTime start = timeSlot.getStartTime();
                LocalTime end = timeSlot.getEndTime();

                if (hasClassConflict(schoolClass.getId(), realDate, start, end, scopedWeekSlots)) {
                    classConflictCount++;
                    continue;
                }

                for (User teacher : teachers) {
                    long teacherLoad = countTeacherWeeklyLoad(teacher.getId(), scopedWeekSlots, weekStart, weekEnd);
                    if (teacherLoad >= 5) {
                        teacherOverloadCount++;
                        continue;
                    }
                    if (hasTeacherConflict(teacher.getId(), realDate, start, end, scopedWeekSlots)) {
                        teacherConflictCount++;
                        continue;
                    }

                    List<Room> candidateRooms = availableRooms.stream()
                            .filter(room -> room.getCapacity() >= schoolClass.getMaxStudents())
                            .filter(room -> !hasRoomConflict(room.getId(), realDate, start, end, scopedWeekSlots))
                            .sorted(Comparator
                                    .comparingLong((Room room) -> countRoomWeeklyUse(room.getId(), scopedWeekSlots, weekStart, weekEnd))
                                    .thenComparing(Room::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                            .toList();

                    if (candidateRooms.isEmpty()) {
                        roomConflictCount++;
                        continue;
                    }

                    for (Room room : candidateRooms) {
                        PlacementCandidate candidate = new PlacementCandidate(
                                realDate, day, start, end, teacher, room,
                                scorePlacement(schoolClass.getId(), teacher.getId(), room.getId(), realDate, start, end,
                                        scopedWeekSlots, weekStart, weekEnd));
                        if (best == null || candidate.score() < best.score()) {
                            best = candidate;
                        }
                    }
                }
            }
        }

        if (best != null) {
            return new PlacementDecision(best, null);
        }

        return new PlacementDecision(null, buildPlacementFailureDiagnosis(
                courseId, schoolClass, teachers.size(), hasCapacityRoom,
                classConflictCount, teacherConflictCount, teacherOverloadCount, roomConflictCount,
                workingDays.size(), timeSlots.size()));
    }

    private FailureDiagnosis buildPlacementFailureDiagnosis(
            Long courseId,
            SchoolClass schoolClass,
            int eligibleTeacherCount,
            boolean hasCapacityRoom,
            int classConflictCount,
            int teacherConflictCount,
            int teacherOverloadCount,
            int roomConflictCount,
            int workingDayCount,
            int timeSlotCount) {
        int totalBlocks = workingDayCount * Math.max(timeSlotCount, 1);

        if (eligibleTeacherCount == 0) {
            return diagnosis(
                    "NO_TEACHER_ASSIGNED",
                    "Course " + courseId + " has no eligible teachers.",
                    "Assign one or more teachers to the course.");
        }
        if (!hasCapacityRoom) {
            return diagnosis(
                    "NO_SUITABLE_ROOM",
                    "No room can host class " + schoolClass.getName() + ".",
                    "Increase room capacity or split the class.");
        }
        if (classConflictCount >= totalBlocks && totalBlocks > 0) {
            return diagnosis(
                    "CLASS_FULLY_BOOKED",
                    "Class " + schoolClass.getName() + " is already occupied in every configured slot for the target week.",
                    "Clear old slots for the week or add more time slots.");
        }
        if (teacherOverloadCount > 0 && teacherConflictCount == 0 && roomConflictCount == 0) {
            return diagnosis(
                    "TEACHER_OVERLOADED",
                    "All eligible teachers for course " + courseId + " reached the weekly cap of 5 sessions.",
                    "Add another qualified teacher or reduce weekly teacher load.");
        }
        if (teacherConflictCount > 0 && roomConflictCount == 0) {
            return diagnosis(
                    "TEACHER_TIME_CONFLICT",
                    "Eligible teachers for course " + courseId + " are already busy in the target week for the available slots.",
                    "Try another week or free one of the teachers in this week.");
        }
        if (roomConflictCount > 0 && teacherConflictCount == 0) {
            return diagnosis(
                    "ROOM_TIME_CONFLICT",
                    "Suitable rooms are already occupied during the available slots for class " + schoolClass.getName() + ".",
                    "Add more room slots or free a room in the target week.");
        }
        return diagnosis(
                "NO_FEASIBLE_PLACEMENT",
                "Course " + courseId + " could not be placed because class, teacher, and room constraints never aligned in the target week."
                        + " Checked " + totalBlocks + " configured block(s), class conflicts=" + classConflictCount
                        + ", teacher conflicts=" + teacherConflictCount
                        + ", teacher overload hits=" + teacherOverloadCount
                        + ", room conflicts=" + roomConflictCount + ".",
                "Reduce constraints, add slots, or generate per class instead of for the full level.");
    }

    private int scorePlacement(
            Long classId,
            Long teacherId,
            Long roomId,
            LocalDate slotDate,
            LocalTime start,
            LocalTime end,
            List<TimetableSlot> scopedWeekSlots,
            LocalDate weekStart,
            LocalDate weekEnd) {
        List<TimetableSlot> classWeekSlots = scopedWeekSlots.stream()
                .filter(slot -> slot.getTimetable() != null
                        && slot.getTimetable().getSchoolClass() != null
                        && Objects.equals(slot.getTimetable().getSchoolClass().getId(), classId))
                .toList();
        List<TimetableSlot> classDaySlots = classWeekSlots.stream()
                .filter(slot -> Objects.equals(slot.getSlotDate(), slotDate))
                .sorted(Comparator.comparing(TimetableSlot::getStartTime))
                .toList();

        long classDailyLoad = classDaySlots.size();
        long teacherLoad = countTeacherWeeklyLoad(teacherId, scopedWeekSlots, weekStart, weekEnd);
        long roomLoad = countRoomWeeklyUse(roomId, scopedWeekSlots, weekStart, weekEnd);
        long activeClassDays = classWeekSlots.stream()
                .map(TimetableSlot::getSlotDate)
                .filter(Objects::nonNull)
                .distinct()
                .count();

        int score = 0;
        score += (int) (classDailyLoad * 25);
        score += (int) (teacherLoad * 10);
        score += (int) (roomLoad * 4);
        if (classDailyLoad == 0 && activeClassDays < 5) {
            score -= 12;
        }
        score += gapPenalty(classDaySlots, start, end);
        return score;
    }

    private int gapPenalty(List<TimetableSlot> daySlots, LocalTime start, LocalTime end) {
        if (daySlots.isEmpty()) {
            return 0;
        }

        LocalTime previousEnd = null;
        LocalTime nextStart = null;
        for (TimetableSlot slot : daySlots) {
            if (slot.getEndTime() != null && !slot.getEndTime().isAfter(start)) {
                previousEnd = slot.getEndTime();
            } else if (slot.getStartTime() != null && !slot.getStartTime().isBefore(end)) {
                nextStart = slot.getStartTime();
                break;
            }
        }

        int penalty = 0;
        if (previousEnd != null) {
            long gapBefore = java.time.Duration.between(previousEnd, start).toMinutes();
            if (gapBefore > 0) {
                penalty += (int) Math.min(gapBefore / 15, 20);
            }
        }
        if (nextStart != null) {
            long gapAfter = java.time.Duration.between(end, nextStart).toMinutes();
            if (gapAfter > 0) {
                penalty += (int) Math.min(gapAfter / 15, 20);
            }
        }
        return penalty;
    }

    private boolean hasClassConflict(
            Long classId,
            LocalDate slotDate,
            LocalTime start,
            LocalTime end,
            List<TimetableSlot> scopedWeekSlots) {
        return scopedWeekSlots.stream()
                .filter(slot -> slot.getTimetable() != null
                        && slot.getTimetable().getSchoolClass() != null
                        && Objects.equals(slot.getTimetable().getSchoolClass().getId(), classId))
                .anyMatch(slot -> isSameDateAndOverlap(slot, slotDate, start, end));
    }

    private boolean hasTeacherConflict(
            Long teacherId,
            LocalDate slotDate,
            LocalTime start,
            LocalTime end,
            List<TimetableSlot> scopedWeekSlots) {
        return scopedWeekSlots.stream()
                .filter(slot -> slot.getTeacher() != null
                        && Objects.equals(slot.getTeacher().getId(), teacherId))
                .anyMatch(slot -> isSameDateAndOverlap(slot, slotDate, start, end));
    }

    private boolean hasRoomConflict(
            Long roomId,
            LocalDate slotDate,
            LocalTime start,
            LocalTime end,
            List<TimetableSlot> scopedWeekSlots) {
        return scopedWeekSlots.stream()
                .filter(slot -> slot.getRoom() != null
                        && Objects.equals(slot.getRoom().getId(), roomId))
                .anyMatch(slot -> isSameDateAndOverlap(slot, slotDate, start, end));
    }

    private boolean isSameDateAndOverlap(TimetableSlot slot, LocalDate slotDate, LocalTime start, LocalTime end) {
        return Objects.equals(slot.getSlotDate(), slotDate)
                && slot.getStartTime() != null
                && slot.getEndTime() != null
                && slot.getStartTime().isBefore(end)
                && slot.getEndTime().isAfter(start);
    }

    private long countTeacherWeeklyLoad(
            Long teacherId,
            List<TimetableSlot> scopedWeekSlots,
            LocalDate weekStart,
            LocalDate weekEnd) {
        return scopedWeekSlots.stream()
                .filter(slot -> slot.getTeacher() != null
                        && Objects.equals(slot.getTeacher().getId(), teacherId))
                .filter(slot -> slot.getSlotDate() != null
                        && !slot.getSlotDate().isBefore(weekStart)
                        && !slot.getSlotDate().isAfter(weekEnd))
                .count();
    }

    private long countRoomWeeklyUse(
            Long roomId,
            List<TimetableSlot> scopedWeekSlots,
            LocalDate weekStart,
            LocalDate weekEnd) {
        return scopedWeekSlots.stream()
                .filter(slot -> slot.getRoom() != null
                        && Objects.equals(slot.getRoom().getId(), roomId))
                .filter(slot -> slot.getSlotDate() != null
                        && !slot.getSlotDate().isBefore(weekStart)
                        && !slot.getSlotDate().isAfter(weekEnd))
                .count();
    }

    private List<Long> sortByFewestTeachers(List<Long> courseIds) {
        List<Long> sorted = new ArrayList<>(courseIds);
        sorted.sort(Comparator.comparingInt(
                id -> teacherCourseRepo.findByCourseId(id).size()
        ));
        return sorted;
    }

    private User findAvailableTeacherSimple(Long courseId, DayOfWeek day,
                                            LocalTime start, LocalTime end,
                                            LocalDate weekStart, LocalDate weekEnd) {
        List<TeacherCourse> eligible = teacherCourseRepo.findByCourseId(courseId);
        for (TeacherCourse tc : eligible) {
            User teacher = tc.getTeacher();
            if (teacher == null) continue;

            boolean doubleBooked = slotRepo
                    .existsByTeacherIdAndDayOfWeekAndStartTimeLessThanAndEndTimeGreaterThan(
                            teacher.getId(), day, end, start);

            long weeklyCount = slotRepo.countByTeacherIdAndWeek(
                    teacher.getId(), weekStart, weekEnd);

            if (!doubleBooked && weeklyCount < 5) return teacher;
        }
        return null;
    }

    private Room findAvailableRoom(List<Room> rooms, int minCapacity,
                                   DayOfWeek day, LocalTime start, LocalTime end,
                                   LocalDate weekStart, LocalDate weekEnd) {
        for (Room room : rooms) {
            if (room.getCapacity() < minCapacity) continue;

            // Week-specific conflict check
            long conflicts = slotRepo.countRoomConflictsInWeek(
                    room.getId(), weekStart, weekEnd, day, start, end);

            if (conflicts == 0) return room;
        }
        return null;
    }

    public List<TimetableSlot> getSlotsByClass(Long classId) {
        List<Timetable> timetables = timetableRepo.findBySchoolClassId(classId);
        List<TimetableSlot> allSlots = new ArrayList<>();
        for (Timetable t : timetables) {
            allSlots.addAll(slotRepo.findByTimetableId(t.getId()));
        }
        return allSlots;
    }

    public List<TimetableSlot> getSlotsByTeacher(Long teacherId) {
        return slotRepo.findByTeacherId(teacherId);
    }

    public void deleteSlot(Long slotId) {
        slotRepo.deleteById(slotId);
    }

    public TimetableSlot updateSlot(Long slotId, UpdateSlotDTO dto) {
        TimetableSlot existing = slotRepo.findById(slotId)
                .orElseThrow(() -> new RuntimeException("Slot not found: " + slotId));

        Room room = roomRepo.findById(dto.getRoom().getId())
                .orElseThrow(() -> new RuntimeException("Room not found"));

        boolean roomConflict = slotRepo
                .existsByRoomIdAndDayOfWeekAndStartTimeLessThanAndEndTimeGreaterThan(
                        room.getId(), dto.getDayOfWeek(),
                        dto.getEndTime(), dto.getStartTime());

        boolean teacherConflict = slotRepo
                .existsByTeacherIdAndDayOfWeekAndStartTimeLessThanAndEndTimeGreaterThan(
                        dto.getTeacher() != null ? dto.getTeacher().getId() : null, dto.getDayOfWeek(),
                        dto.getEndTime(), dto.getStartTime());

        if (roomConflict && !room.getId().equals(existing.getRoom().getId())) {
            throw new RuntimeException(
                    "ROOM_CONFLICT|Room " + room.getName() +
                            " is already booked on " + dto.getDayOfWeek() +
                            " at this time. Choose a different room or time.");
        }

        if (teacherConflict && (dto.getTeacher() == null || !dto.getTeacher().getId().equals(existing.getTeacher().getId()))) {
            throw new RuntimeException(
                    "TEACHER_CONFLICT|Teacher " + (dto.getTeacher() != null ? dto.getTeacher().getId() : "null") +
                            " is already booked on " + dto.getDayOfWeek() +
                            " at this time. Choose a different teacher or time.");
        }

        if (existing.getSlotDate() != null) {
            java.time.LocalDate monday = existing.getSlotDate().with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
            existing.setSlotDate(monday.with(java.time.DayOfWeek.valueOf(dto.getDayOfWeek().name())));
        }
        existing.setDayOfWeek(dto.getDayOfWeek());
        existing.setStartTime(dto.getStartTime());
        existing.setEndTime(dto.getEndTime());
        existing.setRoom(room);
        if (dto.getTeacher() != null && dto.getTeacher().getId() != null) {
            tn.esprit.projet_pi.Entities.MaraneEntities.User teacher = userRepository.findById(dto.getTeacher().getId())
                    .orElseThrow(() -> new RuntimeException("Teacher not found"));
            existing.setTeacher(teacher);
        } else {
            existing.setTeacher(null);
        }
        existing.setSessionType(dto.getSessionType());
        return slotRepo.save(existing);
    }

    private EstablishmentTimeSlot createDefaultSlot(
            int order, int startH, int startM, int endH, int endM) {
        EstablishmentTimeSlot s = new EstablishmentTimeSlot();
        s.setSlotOrder(order);
        s.setStartTime(LocalTime.of(startH, startM));
        s.setEndTime(LocalTime.of(endH, endM));
        s.setLabel("Slot " + order);
        return s;
    }
    @Transactional
    public TimetableGenerationResult copyWeek(
            Long establishmentId, LocalDate sourceWeek,
            LocalDate targetWeek, String academicYear, Semester semester) {

        TimetableGenerationResult result = new TimetableGenerationResult();
        String countryCode = "TN";

        // Load all slots from source week
        LocalDate sourceEnd = sourceWeek.plusDays(4);
        List<TimetableSlot> sourceSlots = slotRepo
                .findBySlotDateBetweenAndTimetable_SchoolClass_Department_Establishment_Id(
                        sourceWeek, sourceEnd, establishmentId);

        if (sourceSlots.isEmpty()) {
            TimetableGenerationResult.UnscheduledCourseInfo info =
                    new TimetableGenerationResult.UnscheduledCourseInfo();
            info.setReason("NO_SOURCE_SLOTS");
            info.setDetail("No slots found for the source week " +
                    sourceWeek + ". Please select a week that has been generated.");
            result.getUnscheduledCourses().add(info);
            return result;
        }

        // Build target working days â€” skip holidays
        List<LocalDate> targetWorkingDays = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            LocalDate day = targetWeek.plusDays(i);
            if (holidayService.isHoliday(day, countryCode)) {
                String name = holidayService.getHolidayName(day, countryCode);
                result.getSkippedHolidays().add(day + " â€” " +
                        (name != null ? name : "Public holiday"));
            } else {
                targetWorkingDays.add(day);
            }
        }

        // Map source day of week to target date
        Map<DayOfWeek, LocalDate> dayMap = new HashMap<>();
        for (LocalDate d : targetWorkingDays) {
            DayOfWeek dow = toDayOfWeek(d);
            dayMap.put(dow, d);
        }

        int scheduled = 0;
        for (TimetableSlot source : sourceSlots) {
            LocalDate targetDate = dayMap.get(source.getDayOfWeek());
            if (targetDate == null) {
                // This day is a holiday in the target week â€” skip
                TimetableGenerationResult.UnscheduledCourseInfo info =
                        new TimetableGenerationResult.UnscheduledCourseInfo();
                info.setCourseId(source.getCourseId());
                info.setReason("HOLIDAY_IN_TARGET");
                info.setDetail("Course " + source.getCourseId() +
                        " falls on a holiday in the target week.");
                result.getUnscheduledCourses().add(info);
                continue;
            }

            // Get or create timetable for target week's class
            Timetable timetable = timetableRepo
                    .findBySchoolClassIdAndSemesterAndAcademicYear(
                            source.getTimetable().getSchoolClass().getId(),
                            semester, academicYear)
                    .orElseGet(() -> {
                        Timetable t = new Timetable();
                        t.setSchoolClass(source.getTimetable().getSchoolClass());
                        t.setSemester(semester);
                        t.setAcademicYear(academicYear);
                        return timetableRepo.save(t);
                    });

            TimetableSlot newSlot = new TimetableSlot();
            newSlot.setTimetable(timetable);
            newSlot.setCourseId(source.getCourseId());
            newSlot.setTeacher(source.getTeacher());
            newSlot.setRoom(source.getRoom());
            newSlot.setDayOfWeek(source.getDayOfWeek());
            newSlot.setSlotDate(targetDate);
            newSlot.setStartTime(source.getStartTime());
            newSlot.setEndTime(source.getEndTime());
            newSlot.setSessionType(source.getSessionType());
            newSlot.setSessionCategory(
                    source.getSessionCategory() != null
                            ? source.getSessionCategory()
                            : SessionCategory.NORMAL);

            slotRepo.save(newSlot);
            ensureTeacherCourseClassLink(
                    source.getTeacher(),
                    source.getCourseId(),
                    source.getTimetable().getSchoolClass());
            scheduled++;

            TimetableGenerationResult.ScheduledSlotInfo info =
                    new TimetableGenerationResult.ScheduledSlotInfo();
            info.setCourseId(source.getCourseId());
            info.setTeacherId(source.getTeacher().getId());
            info.setRoomName(source.getRoom().getName());
            info.setDayOfWeek(source.getDayOfWeek().name());
            info.setSlotDate(targetDate.toString());
            info.setStartTime(source.getStartTime().toString());
            info.setEndTime(source.getEndTime().toString());
            info.setClassName(source.getTimetable().getSchoolClass().getName());
            result.getScheduledSlots().add(info);
        }

        result.setScheduledCourses(scheduled);
        result.setClassesProcessed(
                (int) sourceSlots.stream()
                        .map(s -> s.getTimetable().getSchoolClass().getId())
                        .distinct().count());

        return result;
    }
    public List<Map<String, Object>> getTeacherClasses(Long teacherId) {
        List<TimetableSlot> slots = slotRepo.findByTeacherId(teacherId);
        return slots.stream()
                .map(s -> s.getTimetable().getSchoolClass())
                .collect(java.util.stream.Collectors.toMap(
                        sc -> sc.getId(),
                        sc -> sc,
                        (a, b) -> a))
                .values().stream()
                .map(sc -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("classId", sc.getId());
                    map.put("className", sc.getName());
                    map.put("level", sc.getLevel());
                    map.put("academicYear", sc.getAcademicYear());
                    map.put("currentStudents", sc.getCurrentStudents());
                    return map;
                })
                .collect(java.util.stream.Collectors.toList());
    }

    public List<Long> getTeacherCoursesForClass(Long teacherId, Long classId) {
        return slotRepo.findByTeacherId(teacherId).stream()
                .filter(s -> s.getTimetable()
                        .getSchoolClass().getId().equals(classId))
                .map(TimetableSlot::getCourseId)
                .distinct()
                .collect(java.util.stream.Collectors.toList());
    }
    public List<Long> getCoursesByClass(Long classId) {
        List<Timetable> timetables = timetableRepo.findBySchoolClassId(classId);
        return timetables.stream()
                .flatMap(t -> slotRepo.findByTimetableId(t.getId()).stream())
                .map(TimetableSlot::getCourseId)
                .distinct()
                .collect(java.util.stream.Collectors.toList());
    }
    public List<Long> getCoursesByLevel(Long establishmentId, String level) {
        List<SchoolClass> classes = classRepo
                .findByDepartmentEstablishmentIdAndLevelAndActiveTrue(
                        establishmentId, level);
        return classes.stream()
                .flatMap(sc -> {
                    List<Timetable> timetables =
                            timetableRepo.findBySchoolClassId(sc.getId());
                    return timetables.stream()
                            .flatMap(t -> slotRepo.findByTimetableId(t.getId()).stream());
                })
                .map(TimetableSlot::getCourseId)
                .distinct()
                .collect(java.util.stream.Collectors.toList());
    }

    public List<TimetableSlot> getSlotsByLevel(
            Long establishmentId,
            String level,
            String academicYear,
            Semester semester,
            LocalDate weekStart) {
        LocalDate weekEnd = weekStart != null ? weekStart.plusDays(4) : null;

        return classRepo.findByDepartmentEstablishmentIdAndLevelAndActiveTrue(establishmentId, level)
                .stream()
                .flatMap(sc -> timetableRepo.findBySchoolClassId(sc.getId()).stream())
                .filter(t -> academicYear == null || academicYear.isBlank()
                        || academicYear.equals(t.getAcademicYear()))
                .filter(t -> semester == null || semester == t.getSemester())
                .flatMap(t -> slotRepo.findByTimetableId(t.getId()).stream())
                .filter(slot -> weekStart == null
                        || (slot.getSlotDate() != null
                        && !slot.getSlotDate().isBefore(weekStart)
                        && !slot.getSlotDate().isAfter(weekEnd)))
                .sorted(Comparator
                        .comparing(TimetableSlot::getSlotDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(TimetableSlot::getStartTime, Comparator.nullsLast(Comparator.naturalOrder())))
                .collect(java.util.stream.Collectors.toList());
    }

    public TimetableRiskReportDTO getWeeklyRiskReport(Long establishmentId, LocalDate weekStart) {
        LocalDate weekEnd = weekStart.plusDays(4);
        List<TimetableSlot> slots = slotRepo
                .findBySlotDateBetweenAndTimetable_SchoolClass_Department_Establishment_Id(
                        weekStart, weekEnd, establishmentId);
        List<SchoolClass> activeClasses = classRepo
                .findByDepartmentEstablishmentIdAndActiveTrue(establishmentId);

        TimetableRiskReportDTO report = new TimetableRiskReportDTO();
        report.setWeekStart(weekStart.toString());
        report.setWeekEnd(weekEnd.toString());
        report.setTotalSlots(slots.size());

        Set<Long> teacherIds = new HashSet<>();
        Set<Long> classIds = new HashSet<>();
        for (TimetableSlot slot : slots) {
            if (slot.getTeacher() != null) {
                teacherIds.add(slot.getTeacher().getId());
            }
            classIds.add(slot.getTimetable().getSchoolClass().getId());
        }
        report.setTotalTeachers(teacherIds.size());
        report.setTotalClasses(activeClasses.size());

        Map<Long, List<TimetableSlot>> slotsByTeacher = new HashMap<>();
        Map<Long, List<TimetableSlot>> slotsByClass = new HashMap<>();
        Map<Long, List<TimetableSlot>> slotsByRoom = new HashMap<>();
        Map<Long, Integer> roomUsage = new HashMap<>();

        for (TimetableSlot slot : slots) {
            if (slot.getTeacher() != null) {
                slotsByTeacher.computeIfAbsent(slot.getTeacher().getId(), k -> new ArrayList<>()).add(slot);
            }
            Long classId = slot.getTimetable().getSchoolClass().getId();
            slotsByClass.computeIfAbsent(classId, k -> new ArrayList<>()).add(slot);
            slotsByRoom.computeIfAbsent(slot.getRoom().getId(), k -> new ArrayList<>()).add(slot);
            roomUsage.merge(slot.getRoom().getId(), 1, (current, increment) -> current + increment);
        }

        for (SchoolClass schoolClass : activeClasses) {
            if (!slotsByClass.containsKey(schoolClass.getId())) {
                report.getRisks().add(buildRisk(
                        "HIGH",
                        "MISSING_CLASS_SCHEDULE",
                        "Class " + schoolClass.getName() + " has no sessions",
                        "No timetable slots were found for this active class during " + weekStart + " to " + weekEnd + ".",
                        "Generate timetable for this class/level or verify semester and academic-year filters."));
            }
        }

        for (Map.Entry<Long, List<TimetableSlot>> entry : slotsByTeacher.entrySet()) {
            Long teacherId = entry.getKey();
            List<TimetableSlot> teacherSlots = entry.getValue();
            int load = teacherSlots.size();
            if (load > 5) {
                report.getRisks().add(buildRisk(
                        "HIGH",
                        "TEACHER_WORKLOAD",
                        "Teacher " + teacherId + " is overloaded",
                        "Teacher has " + load + " sessions in week " + weekStart + " to " + weekEnd + ".",
                        "Reassign 1-2 sessions to other qualified teachers."));
            } else if (load == 5) {
                report.getRisks().add(buildRisk(
                        "MEDIUM",
                        "TEACHER_WORKLOAD",
                        "Teacher " + teacherId + " reached weekly capacity",
                        "Teacher has 5 sessions this week.",
                        "Keep this teacher out of new assignments for this week."));
            }

            Map<LocalDate, List<TimetableSlot>> byTeacherDay = new HashMap<>();
            for (TimetableSlot slot : teacherSlots) {
                byTeacherDay.computeIfAbsent(slot.getSlotDate(), k -> new ArrayList<>()).add(slot);
            }
            for (Map.Entry<LocalDate, List<TimetableSlot>> dayEntry : byTeacherDay.entrySet()) {
                List<TimetableSlot> daySlots = dayEntry.getValue();
                if (hasOverlap(daySlots)) {
                    report.getRisks().add(buildRisk(
                            "HIGH",
                            "TEACHER_OVERLAP",
                            "Teacher " + teacherId + " has overlapping sessions",
                            "At least two sessions overlap on " + dayEntry.getKey() + ".",
                            "Move one session to another slot or assign another teacher."));
                }
            }
        }

        for (Map.Entry<Long, List<TimetableSlot>> entry : slotsByClass.entrySet()) {
            Long classId = entry.getKey();
            List<TimetableSlot> classSlots = entry.getValue();
            Map<LocalDate, List<TimetableSlot>> byDay = new HashMap<>();
            for (TimetableSlot slot : classSlots) {
                byDay.computeIfAbsent(slot.getSlotDate(), k -> new ArrayList<>()).add(slot);
            }

            int fragmentedDays = 0;
            int denseDays = 0;
            Set<LocalDate> scheduledDates = new TreeSet<>();
            for (List<TimetableSlot> daySlots : byDay.values()) {
                daySlots.sort(Comparator.comparing(TimetableSlot::getStartTime));
                scheduledDates.add(daySlots.get(0).getSlotDate());
                if (daySlots.size() >= 5) denseDays++;

                int gaps = 0;
                for (int i = 1; i < daySlots.size(); i++) {
                    LocalTime previousEnd = daySlots.get(i - 1).getEndTime();
                    LocalTime currentStart = daySlots.get(i).getStartTime();
                    if (previousEnd.plusMinutes(90).isBefore(currentStart)) {
                        gaps++;
                    }
                }
                if (gaps >= 2) {
                    fragmentedDays++;
                }

                if (hasOverlap(daySlots)) {
                    report.getRisks().add(buildRisk(
                            "HIGH",
                            "CLASS_OVERLAP",
                            "Class " + classId + " has overlapping sessions",
                            "At least two sessions overlap on " + daySlots.get(0).getSlotDate() + ".",
                            "Fix slot times so class sessions do not overlap."));
                }
            }

            if (fragmentedDays > 0) {
                report.getRisks().add(buildRisk(
                        "MEDIUM",
                        "CLASS_FRAGMENTATION",
                        "Class " + classId + " has fragmented days",
                        "Class has " + fragmentedDays + " day(s) with large timetable gaps.",
                        "Group this class sessions into contiguous slots when possible."));
            }
            if (denseDays > 0) {
                report.getRisks().add(buildRisk(
                        "LOW",
                        "CLASS_DENSITY",
                        "Class " + classId + " has dense day(s)",
                        "Class has " + denseDays + " day(s) with 5 or more sessions.",
                        "Spread sessions to reduce fatigue and improve focus."));
            }

            if (scheduledDates.size() <= 2 && !classSlots.isEmpty()) {
                report.getRisks().add(buildRisk(
                        "MEDIUM",
                        "CLASS_DAY_IMBALANCE",
                        "Class " + classId + " is concentrated in very few days",
                        "Sessions are distributed over only " + scheduledDates.size() + " day(s) this week.",
                        "Distribute class sessions across at least 3-4 days."));
            }

            if (hasInternalWeekGap(scheduledDates)) {
                report.getRisks().add(buildRisk(
                        "LOW",
                        "CLASS_WEEK_GAP",
                        "Class " + classId + " has internal empty day(s)",
                        "There are empty weekdays between scheduled class days.",
                        "Smooth weekly distribution to avoid stop-start learning rhythm."));
            }
        }

        for (Map.Entry<Long, List<TimetableSlot>> entry : slotsByRoom.entrySet()) {
            Map<LocalDate, List<TimetableSlot>> byRoomDay = new HashMap<>();
            for (TimetableSlot slot : entry.getValue()) {
                byRoomDay.computeIfAbsent(slot.getSlotDate(), k -> new ArrayList<>()).add(slot);
            }
            for (Map.Entry<LocalDate, List<TimetableSlot>> dayEntry : byRoomDay.entrySet()) {
                if (hasOverlap(dayEntry.getValue())) {
                    report.getRisks().add(buildRisk(
                            "HIGH",
                            "ROOM_OVERLAP",
                            "Room " + entry.getKey() + " has overlapping bookings",
                            "At least two room reservations overlap on " + dayEntry.getKey() + ".",
                            "Reassign one session to another room/time slot."));
                }
            }
        }

        int totalSlots = Math.max(slots.size(), 1);
        for (Map.Entry<Long, Integer> entry : roomUsage.entrySet()) {
            double usageRatio = entry.getValue() * 1.0 / totalSlots;
            if (usageRatio > 0.30) {
                report.getRisks().add(buildRisk(
                        "LOW",
                        "ROOM_CONCENTRATION",
                        "Room " + entry.getKey() + " is heavily used",
                        "Room is used in " + entry.getValue() + " slots (" +
                                Math.round(usageRatio * 100) + "% of weekly slots).",
                        "Distribute sessions across rooms to reduce single-room dependency."));
            }
        }

        return report;
    }

    private TimetableRiskReportDTO.RiskItem buildRisk(
            String severity, String category, String title, String detail, String recommendation) {
        TimetableRiskReportDTO.RiskItem item = new TimetableRiskReportDTO.RiskItem();
        item.setSeverity(severity);
        item.setCategory(category);
        item.setTitle(title);
        item.setDetail(detail);
        item.setRecommendation(recommendation);
        return item;
    }

    private boolean hasOverlap(List<TimetableSlot> daySlots) {
        if (daySlots.size() < 2) {
            return false;
        }
        daySlots.sort(Comparator.comparing(TimetableSlot::getStartTime));
        for (int i = 1; i < daySlots.size(); i++) {
            if (daySlots.get(i).getStartTime().isBefore(daySlots.get(i - 1).getEndTime())) {
                return true;
            }
        }
        return false;
    }

    private boolean hasInternalWeekGap(Set<LocalDate> scheduledDates) {
        if (scheduledDates.size() < 2) {
            return false;
        }
        List<LocalDate> ordered = new ArrayList<>(scheduledDates);
        for (int i = 1; i < ordered.size(); i++) {
            if (ordered.get(i - 1).plusDays(1).isBefore(ordered.get(i))) {
                return true;
            }
        }
        return false;
    }

    private void ensureTeacherCourseClassLink(User teacher, Long courseId, SchoolClass schoolClass) {
        if (teacher == null || teacher.getId() == null || courseId == null
                || schoolClass == null || schoolClass.getId() == null) {
            return;
        }

        boolean exists = teacherCourseClassRepo.existsByTeacherIdAndCourseIdAndClassId(
                teacher.getId(),
                courseId,
                schoolClass.getId());
        if (exists) {
            return;
        }

        Course course = courseRepo.findById(courseId)
                .orElseThrow(() -> new RuntimeException("Course not found with ID: " + courseId));

        TeacherCourseClass link = new TeacherCourseClass();
        link.setTeacher(teacher);
        link.setCourse(course);
        link.setSchoolClass(schoolClass);
        teacherCourseClassRepo.save(link);
    }
}


