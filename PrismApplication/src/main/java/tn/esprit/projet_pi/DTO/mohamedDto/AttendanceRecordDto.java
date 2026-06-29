package tn.esprit.projet_pi.DTO.mohamedDto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.Attendance;
import tn.esprit.projet_pi.Entities.mohamedEntity.TimetableSlot;
import tn.esprit.projet_pi.Enums.mohamedEnums.AttendanceStatus;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceRecordDto {

    private Long id;
    private Long studentId;
    private String studentName;
    private AttendanceStatus status;
    private Long slotId;
    private Long classId;
    private String className;
    private Long courseId;
    private String courseLabel;
    private String attendanceDate;
    private String startTime;
    private String endTime;
    private String sessionType;
    private String teacherName;

    public static AttendanceRecordDto fromEntity(Attendance a) {
        TimetableSlot slot = a.getSlot();
        User teacher = slot != null ? slot.getTeacher() : null;
        String teacherName = teacher != null
                ? teacher.getPrenom() + " " + teacher.getNom()
                : null;
        Long classId = null;
        String className = null;
        if (slot != null && slot.getTimetable() != null
                && slot.getTimetable().getSchoolClass() != null) {
            classId = slot.getTimetable().getSchoolClass().getId();
            className = slot.getTimetable().getSchoolClass().getName();
        }
        Long courseId = slot != null ? slot.getCourseId() : null;
        return AttendanceRecordDto.builder()
                .id(a.getId())
                .studentId(a.getStudentId())
                .studentName(a.getStudentName())
                .status(a.getStatus())
                .slotId(slot != null ? slot.getId() : null)
                .classId(classId != null ? classId : a.getClassId())
                .className(className)
                .courseId(courseId)
                .courseLabel(courseId != null ? "Course " + courseId : null)
                .attendanceDate(a.getAttendanceDate() != null ? a.getAttendanceDate().toString() : null)
                .startTime(slot != null && slot.getStartTime() != null ? slot.getStartTime().toString() : null)
                .endTime(slot != null && slot.getEndTime() != null ? slot.getEndTime().toString() : null)
                .sessionType(slot != null && slot.getSessionType() != null ? slot.getSessionType().name() : null)
                .teacherName(teacherName)
                .build();
    }
}
