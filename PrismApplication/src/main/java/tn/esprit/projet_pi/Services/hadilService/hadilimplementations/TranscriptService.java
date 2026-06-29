package tn.esprit.projet_pi.Services.hadilService.hadilimplementations;

import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.draw.SolidLine;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.hadilEntity.Grade;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Entities.mohamedEntity.*;
import tn.esprit.projet_pi.Repositories.hadilRepository.GradeRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.TimetableSlotRepository;
import tn.esprit.projet_pi.Services.hadilService.hadilInterfaces.ITranscriptService;


import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class TranscriptService implements ITranscriptService {

    private final GradeRepository gradeRepository;
    private final UserRepository userRepository;
    private final TimetableSlotRepository timetableSlotRepository;
    private final SchoolClassRepository schoolClassRepository;

    // Couleurs plus sobres pour le style institutionnel classique
    private static final DeviceRgb COLOR_DARK = new DeviceRgb(0, 0, 0); // Noir
    private static final DeviceRgb COLOR_LIGHT_GRAY = new DeviceRgb(240, 240, 240);

    @Override
    public byte[] generateTranscript(Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        SchoolClass schoolClass = student.getClassId() != null ?
                schoolClassRepository.findById(student.getClassId()).orElse(null) : null;

        List<Grade> grades = gradeRepository.findByStudentId(studentId);

        double weightedAverage = calculateWeightedAverage(grades);

        String issuedAt = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        String universityYear = schoolClass != null ? schoolClass.getAcademicYear() : "2025/2026";

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdfDoc = new PdfDocument(writer);
            Document document = new Document(pdfDoc, PageSize.A4);
            document.setMargins(30, 40, 30, 40);

            addIsetHeader(document, universityYear);
            addIsetTitle(document);
            addIsetStudentInfo(document, student, schoolClass);
            addIsetGradesTable(document, grades);
            addIsetSummary(document, weightedAverage);
            addIsetSignature(document, issuedAt);

            document.close();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Error generating transcript PDF: " + e.getMessage(), e);
        }
    }

    private void addIsetHeader(Document doc, String universityYear) {
        Table headerTable = new Table(2).setWidth(UnitValue.createPercentValue(100));

        // Left Column: Institutional Info
        Cell leftCell = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.CENTER);
        leftCell.add(new Paragraph("TUNISIAN REPUBLIC").setFontSize(8).setBold());
        leftCell.add(new Paragraph("MINISTRY OF HIGHER EDUCATION").setFontSize(7));
        leftCell.add(new Paragraph("General Directorate of Technological Studies").setFontSize(8).setBold());
        leftCell.add(new Paragraph("HIGHER INSTITUTE OF TECHNOLOGICAL STUDIES OF RADES").setFontSize(8).setBold());
        headerTable.addCell(leftCell);

        // Right Column: Academic Year
        Cell rightCell = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.CENTER);
        rightCell.add(new Paragraph("Academic Year").setFontSize(10));
        rightCell.add(new Paragraph(universityYear).setFontSize(10).setBold());
        rightCell.add(new Paragraph("Semester 1").setFontSize(10).setBold().setMarginTop(5));
        headerTable.addCell(rightCell);

        doc.add(headerTable);
    }

    private void addIsetTitle(Document doc) {
        Table titleTable = new Table(1).setWidth(UnitValue.createPercentValue(100)).setMarginTop(10);
        Cell cell = new Cell().setPadding(5).setBorder(new SolidBorder(COLOR_DARK, 1)).setTextAlignment(TextAlignment.CENTER);
        cell.add(new Paragraph("TRANSCRIPT OF RECORDS").setFontSize(18).setBold().setCharacterSpacing(2));
        titleTable.addCell(cell);
        doc.add(titleTable);

        doc.add(new Paragraph("January 2026 Session").setTextAlignment(TextAlignment.CENTER).setFontSize(10).setBold().setMarginTop(5));
    }

    private void addIsetStudentInfo(Document doc, User student, SchoolClass schoolClass) {
        Table infoTable = new Table(2).setWidth(UnitValue.createPercentValue(100)).setMarginTop(15).setBorder(new SolidBorder(COLOR_DARK, 1));

        Cell left = new Cell().setBorder(Border.NO_BORDER).setPadding(10).setFontSize(10);
        left.add(new Paragraph("Full Name: Mr  " + (student.getNom() + " " + student.getPrenom()).toUpperCase()).setBold());
        left.add(new Paragraph("Born on: " + (student.getDateNaissance() != null ? student.getDateNaissance().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "—")));
        left.add(new Paragraph("ID No.: " + (student.getCin() != null ? student.getCin() : "—")));
        left.add(new Paragraph("Department: " + (student.getDepartment() != null ? student.getDepartment().getName() : "—")));
        left.add(new Paragraph("Level of Study: " + (student.getLevel() != null ? student.getLevel() : "—")));
        infoTable.addCell(left);

        Cell right = new Cell().setBorder(Border.NO_BORDER).setPadding(10).setFontSize(10);
        right.add(new Paragraph("Class: " + (schoolClass != null ? schoolClass.getName() : "—")).setBold().setMarginTop(20));
        infoTable.addCell(right);

        doc.add(infoTable);
    }

    private void addIsetGradesTable(Document doc, List<Grade> grades) {
        Table table = new Table(new float[]{1.5f, 1, 4, 1.5f, 2})
                .setWidth(UnitValue.createPercentValue(100))
                .setMarginTop(20);

        String[] headers = {"Type", "Coeff.", "Course", "Grade /20", "Result"};
        for (String h : headers) {
            table.addHeaderCell(new Cell().add(new Paragraph(h).setFontSize(9).setBold()).setTextAlignment(TextAlignment.CENTER));
        }

        double totalCoeff = 0;
        for (Grade g : grades) {
            float coef = g.getExam() != null ? g.getExam().getCoefficient() : 1.0f;
            totalCoeff += coef;

            String typeStr = "—";
            if (g.getExam() != null && g.getExam().getExamType() != null) {
                switch (g.getExam().getExamType()) {
                    case PRACTICAL: typeStr = "TP"; break;
                    case WRITTEN: typeStr = "EX"; break;
                    case QCM:
                    case ORAL: typeStr = "CC"; break;
                }
            }

            table.addCell(new Cell().add(new Paragraph(typeStr).setFontSize(9)).setTextAlignment(TextAlignment.CENTER));
            table.addCell(new Cell().add(new Paragraph(String.valueOf(coef)).setFontSize(9)).setTextAlignment(TextAlignment.CENTER));

            String matiereName = (g.getExam() != null && g.getExam().getCourse() != null) ?
                    g.getExam().getCourse().getName() : (g.getExam() != null ? g.getExam().getTitle() : "—");
            table.addCell(new Cell().add(new Paragraph(matiereName).setFontSize(9)).setPaddingLeft(5));

            table.addCell(new Cell().add(new Paragraph(String.format("%.2f", g.getScore())).setFontSize(9).setBold()).setTextAlignment(TextAlignment.CENTER));

            String status = g.getScore() >= 10 ? "Passed" : "Failed";
            table.addCell(new Cell().add(new Paragraph(status).setFontSize(8)).setTextAlignment(TextAlignment.CENTER));
        }

        // Total Coefficient Row
        table.addCell(new Cell(1, 1).setBorder(Border.NO_BORDER));
        table.addCell(new Cell().add(new Paragraph("Total:").setFontSize(8).setBold()).setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT));
        table.addCell(new Cell().add(new Paragraph(String.valueOf(totalCoeff)).setFontSize(8).setBold()).setBorder(Border.NO_BORDER));
        table.addCell(new Cell(1, 2).setBorder(Border.NO_BORDER));

        doc.add(table);
    }



    private void addIsetSummary(Document doc, double avg) {
        Table summaryTable = new Table(1).setWidth(UnitValue.createPercentValue(30)).setHorizontalAlignment(HorizontalAlignment.CENTER).setMarginTop(20);
        Cell moyCell = new Cell().setPadding(5).setBorder(new SolidBorder(COLOR_DARK, 1)).setTextAlignment(TextAlignment.CENTER);
        moyCell.add(new Paragraph("Overall Average").setFontSize(10).setBold());
        moyCell.add(new Paragraph(String.format("%.2f", avg)).setFontSize(12).setBold());
        summaryTable.addCell(moyCell);
        doc.add(summaryTable);

        String mention = getMention(avg);
        String decision = avg >= 10 ? "ADMITTED" : "REJECTED";

        Table decisionTable = new Table(1).setWidth(UnitValue.createPercentValue(60)).setHorizontalAlignment(HorizontalAlignment.LEFT).setMarginTop(10).setBorder(new SolidBorder(COLOR_DARK, 1));
        Cell dCell = new Cell().setPadding(10).setBorder(Border.NO_BORDER);
        dCell.add(new Paragraph().add(new Text("Jury Decision: ").setBold()).add(new Text(decision).setBold().setFontSize(12)));
        dCell.add(new Paragraph().add(new Text("with Distinction: ").setBold()).add(new Text(mention).setBold().setFontSize(12)));
        decisionTable.addCell(dCell);
        doc.add(decisionTable);
    }

    private String getMention(double avg) {
        if (avg >= 16) return "EXCELLENT";
        if (avg >= 14) return "VERY GOOD";
        if (avg >= 12) return "GOOD";
        if (avg >= 10) return "SATISFACTORY";
        return "INSUFFICIENT";
    }

    private void addIsetSignature(Document doc, String issuedAt) {
        Table sigTable = new Table(1).setWidth(UnitValue.createPercentValue(100)).setMarginTop(30);
        Cell cell = new Cell().setBorder(Border.NO_BORDER).setTextAlignment(TextAlignment.RIGHT).setFontSize(10);
        cell.add(new Paragraph("Done in RADES, on " + issuedAt));
        cell.add(new Paragraph("The Secretary General").setBold().setMarginTop(10));
        cell.add(new Paragraph("\n\n\n"));
        cell.add(new Paragraph("_______________________").setFontColor(COLOR_LIGHT_GRAY));
        sigTable.addCell(cell);
        doc.add(sigTable);

        doc.add(new Paragraph("\n\n"));
        doc.add(new Paragraph("N.B: Only one copy of this transcript is issued.").setFontSize(8).setItalic().setUnderline());
    }

    @Override
    public byte[] generateClassTranscripts(Long teacherId) {
        List<TimetableSlot> slots = timetableSlotRepository.findByTeacherId(teacherId);

        List<Long> classIds = slots.stream()
                .filter(s -> s != null && s.getTimetable() != null
                        && s.getTimetable().getSchoolClass() != null)
                .map(s -> s.getTimetable().getSchoolClass().getId())
                .distinct()
                .collect(Collectors.toList());

        if (classIds.isEmpty()) {
            throw new RuntimeException("No classes found for teacher ID: " + teacherId);
        }

        List<User> students = classIds.stream()
                .flatMap(classId -> userRepository.findByClassId(classId).stream())
                .filter(u -> u.getRole() == tn.esprit.projet_pi.Enums.MaraneEnums.Role.ETUDIANT)
                .distinct()
                .collect(Collectors.toList());

        if (students.isEmpty()) {
            throw new RuntimeException("No students found in teacher's classes");
        }

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(baos);
            PdfDocument pdfDoc = new PdfDocument(writer);
            Document document = new Document(pdfDoc, PageSize.A4);
            document.setMargins(40, 50, 40, 50);

            String issuedAt = LocalDateTime.now()
                    .format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));



            for (int i = 0; i < students.size(); i++) {
                User student = students.get(i);

                if (i > 0) {
                    document.add(new AreaBreak(com.itextpdf.layout.properties.AreaBreakType.NEXT_PAGE));
                }

                SchoolClass schoolClass = student.getClassId() != null ?
                        schoolClassRepository.findById(student.getClassId()).orElse(null) : null;
                List<Grade> grades = gradeRepository.findByStudentId(student.getId());
                double avg = calculateWeightedAverage(grades);
                String universityYear = schoolClass != null ? schoolClass.getAcademicYear() : "2025/2026";

                document.add(new Paragraph("Student Transcript " + (i + 1) + " / " + students.size())
                        .setFontSize(8)
                        .setFontColor(new DeviceRgb(100, 116, 139))
                        .setTextAlignment(TextAlignment.RIGHT)
                        .setMarginBottom(4));

                addIsetHeader(document, universityYear);
                addIsetTitle(document);
                addIsetStudentInfo(document, student, schoolClass);
                addIsetGradesTable(document, grades);
                addIsetSummary(document, avg);
                addIsetSignature(document, issuedAt.split(" ")[0]);
            }

            document.close();
            return baos.toByteArray();

        } catch (Exception e) {
            throw new RuntimeException("Error generating class transcripts: " + e.getMessage(), e);
        }
    }

    private double calculateWeightedAverage(List<Grade> grades) {
        if (grades.isEmpty()) return 0;
        double weightedSum = 0, coeffSum = 0;
        for (Grade g : grades) {
            float coeff = g.getExam() != null ? g.getExam().getCoefficient() : 1f;
            weightedSum += g.getScore() * coeff;
            coeffSum += coeff;
        }
        return coeffSum == 0 ? 0 : weightedSum / coeffSum;
    }
}
