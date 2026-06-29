package tn.esprit.projet_pi.Services.mohamedService;

import com.itextpdf.text.*;
import com.itextpdf.text.pdf.*;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tn.esprit.projet_pi.Entities.mohamedEntity.Establishment;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentGrade;
import tn.esprit.projet_pi.Entities.mohamedEntity.EstablishmentTimeSlot;
import tn.esprit.projet_pi.Entities.mohamedEntity.Department;
import tn.esprit.projet_pi.Entities.mohamedEntity.Room;
import tn.esprit.projet_pi.Entities.mohamedEntity.SchoolClass;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentGradeRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.EstablishmentTimeSlotRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.DepartmentRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.RoomRepository;
import tn.esprit.projet_pi.Repositories.mohamedRepository.SchoolClassRepository;

import java.io.*;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ImportExportService {

    private final SchoolClassRepository classRepo;
    private final DepartmentRepository departmentRepo;
    private final EstablishmentRepository establishmentRepo;
    private final RoomRepository roomRepo;
    private final EstablishmentTimeSlotRepository timeSlotRepo;
    private final EstablishmentGradeRepository gradeRepo;

    public byte[] exportClassStudentsCSV(Long classId) throws IOException {
        SchoolClass sc = classRepo.findById(classId)
                .orElseThrow(() -> new RuntimeException("Class not found"));

        StringWriter sw = new StringWriter();
        sw.append("Class Name,Level,Academic Year,Max Students,Current Students,Fill Rate\n");
        double fillRate = sc.getMaxStudents() > 0
                ? (double) sc.getCurrentStudents() / sc.getMaxStudents() * 100 : 0;
        sw.append(String.format("%s,%s,%s,%d,%d,%.1f%%\n",
                sc.getName(), sc.getLevel(), sc.getAcademicYear(),
                sc.getMaxStudents(), sc.getCurrentStudents(), fillRate));

        return sw.toString().getBytes();
    }

    public byte[] exportDepartmentStatsExcel(Long establishmentId) throws IOException {
        List<Department> departments =
                departmentRepo.findByEstablishmentId(establishmentId);

        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Department Stats");

        CellStyle headerStyle = workbook.createCellStyle();
        Font headerFont = workbook.createFont();
        headerFont.setBold(true);
        headerStyle.setFont(headerFont);
        headerStyle.setFillForegroundColor(IndexedColors.LIGHT_BLUE.getIndex());
        headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

        Row header = sheet.createRow(0);
        String[] cols = {"Department", "Code", "Description"};
        for (int i = 0; i < cols.length; i++) {
            Cell cell = header.createCell(i);
            cell.setCellValue(cols[i]);
            cell.setCellStyle(headerStyle);
        }

        int rowNum = 1;
        for (Department d : departments) {
            Row row = sheet.createRow(rowNum++);
            row.createCell(0).setCellValue(d.getName());
            row.createCell(1).setCellValue(d.getCode());
            row.createCell(2).setCellValue(
                    d.getDescription() != null ? d.getDescription() : ""
            );
        }

        for (int i = 0; i < cols.length; i++) sheet.autoSizeColumn(i);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        workbook.write(out);
        workbook.close();
        return out.toByteArray();
    }

    public byte[] exportDepartmentStatsPDF(Long establishmentId) throws Exception {
        Establishment establishment = establishmentRepo.findById(establishmentId)
                .orElseThrow(() -> new RuntimeException("Establishment not found"));
        List<Department> departments = departmentRepo.findByEstablishmentId(establishmentId);
        List<SchoolClass> activeClasses = classRepo.findByDepartmentEstablishmentIdAndActiveTrue(establishmentId);
        List<Room> rooms = roomRepo.findByEstablishmentId(establishmentId);
        List<EstablishmentTimeSlot> timeSlots =
                timeSlotRepo.findByEstablishmentIdOrderBySlotOrder(establishmentId);
        List<EstablishmentGrade> grades =
                gradeRepo.findByEstablishmentIdOrderByGradeOrder(establishmentId);

        Map<Long, List<SchoolClass>> classesByDepartment = new LinkedHashMap<>();
        for (Department department : departments) {
            classesByDepartment.put(department.getId(), new ArrayList<>());
        }
        for (SchoolClass schoolClass : activeClasses) {
            if (schoolClass.getDepartment() != null && schoolClass.getDepartment().getId() != null) {
                classesByDepartment
                        .computeIfAbsent(schoolClass.getDepartment().getId(), ignored -> new ArrayList<>())
                        .add(schoolClass);
            }
        }
        classesByDepartment.values().forEach(list ->
                list.sort(Comparator.comparing(SchoolClass::getLevel, Comparator.nullsLast(String::compareTo))
                        .thenComparing(SchoolClass::getName, Comparator.nullsLast(String::compareTo))));

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 30, 30, 30, 30);
        PdfWriter.getInstance(document, out);
        document.open();

        com.itextpdf.text.Font titleFont = new com.itextpdf.text.Font(
                com.itextpdf.text.Font.FontFamily.HELVETICA, 18,
                com.itextpdf.text.Font.BOLD);
        com.itextpdf.text.Font sectionFont = new com.itextpdf.text.Font(
                com.itextpdf.text.Font.FontFamily.HELVETICA, 14,
                com.itextpdf.text.Font.BOLD, new BaseColor(13, 110, 253));
        com.itextpdf.text.Font bodyFont = new com.itextpdf.text.Font(
                com.itextpdf.text.Font.FontFamily.HELVETICA, 10,
                com.itextpdf.text.Font.NORMAL);
        document.add(new Paragraph("Department Statistics", titleFont));
        document.add(new Paragraph(" "));

        Paragraph subtitle = new Paragraph(
                "Establishment report for " + establishment.getName(), bodyFont);
        subtitle.setSpacingAfter(8f);
        document.add(subtitle);

        PdfPTable summary = new PdfPTable(2);
        summary.setWidthPercentage(100);
        summary.setSpacingAfter(14f);
        summary.setWidths(new float[]{1.2f, 2.8f});
        addKeyValue(summary, "Establishment", establishment.getName(), bodyFont);
        addKeyValue(summary, "Status", String.valueOf(establishment.getStatus()), bodyFont);
        addKeyValue(summary, "Email", safe(establishment.getEmail()), bodyFont);
        addKeyValue(summary, "Phone", safe(establishment.getPhone()), bodyFont);
        addKeyValue(summary, "Address", safe(establishment.getAddress()), bodyFont);
        addKeyValue(summary, "City / Country", safe(establishment.getCity()) + " / " + safe(establishment.getCountry()), bodyFont);
        addKeyValue(summary, "Website", safe(establishment.getWebsite()), bodyFont);
        addKeyValue(summary, "Departments", String.valueOf(departments.size()), bodyFont);
        addKeyValue(summary, "Active classes", String.valueOf(activeClasses.size()), bodyFont);
        addKeyValue(summary, "Rooms", String.valueOf(rooms.size()), bodyFont);
        addKeyValue(summary, "Configured time slots", String.valueOf(timeSlots.size()), bodyFont);
        addKeyValue(summary, "Grades", String.valueOf(grades.size()), bodyFont);
        document.add(summary);

        addSectionTitle(document, "Grades", sectionFont);
        if (grades.isEmpty()) {
            document.add(new Paragraph("No grades configured for this establishment.", bodyFont));
        } else {
            com.itextpdf.text.List gradeList = new com.itextpdf.text.List(com.itextpdf.text.List.UNORDERED);
            for (EstablishmentGrade grade : grades) {
                gradeList.add(new ListItem(
                        grade.getName() + " (order " + grade.getGradeOrder() + ")", bodyFont));
            }
            document.add(gradeList);
        }
        document.add(new Paragraph(" "));

        addSectionTitle(document, "Departments And Classes", sectionFont);

        PdfPTable table = new PdfPTable(3);
        table.setWidthPercentage(100);
        table.setSpacingAfter(14f);
        table.setWidths(new float[]{1.6f, 1.0f, 2.4f});

        com.itextpdf.text.Font headFont = new com.itextpdf.text.Font(
                com.itextpdf.text.Font.FontFamily.HELVETICA, 12,
                com.itextpdf.text.Font.BOLD, BaseColor.WHITE);

        for (String col : new String[]{"Department", "Code", "Description"}) {
            PdfPCell cell = new PdfPCell(new Phrase(col, headFont));
            cell.setBackgroundColor(new BaseColor(13, 110, 253));
            cell.setPadding(8);
            table.addCell(cell);
        }

        for (Department d : departments) {
            table.addCell(new PdfPCell(new Phrase(d.getName())));
            table.addCell(new PdfPCell(new Phrase(d.getCode())));
            table.addCell(new PdfPCell(new Phrase(
                    d.getDescription() != null ? d.getDescription() : ""
            )));
        }

        document.add(table);

        for (Department department : departments) {
            List<SchoolClass> departmentClasses =
                    classesByDepartment.getOrDefault(department.getId(), List.of());

            Paragraph departmentTitle = new Paragraph(
                    department.getName() + " (" + department.getCode() + ")", sectionFont);
            departmentTitle.setSpacingBefore(8f);
            departmentTitle.setSpacingAfter(6f);
            document.add(departmentTitle);

            document.add(new Paragraph(
                    "Description: " + safe(department.getDescription()), bodyFont));

            if (departmentClasses.isEmpty()) {
                document.add(new Paragraph("No active classes in this department.", bodyFont));
            } else {
                PdfPTable classTable = new PdfPTable(5);
                classTable.setWidthPercentage(100);
                classTable.setSpacingBefore(6f);
                classTable.setSpacingAfter(10f);
                classTable.setWidths(new float[]{1.8f, 1.0f, 1.3f, 1.0f, 1.0f});
                for (String col : new String[]{"Class", "Level", "Academic Year", "Students", "Capacity"}) {
                    PdfPCell cell = new PdfPCell(new Phrase(col, headFont));
                    cell.setBackgroundColor(new BaseColor(13, 110, 253));
                    cell.setPadding(6);
                    classTable.addCell(cell);
                }
                for (SchoolClass schoolClass : departmentClasses) {
                    classTable.addCell(new PdfPCell(new Phrase(schoolClass.getName(), bodyFont)));
                    classTable.addCell(new PdfPCell(new Phrase(safe(schoolClass.getLevel()), bodyFont)));
                    classTable.addCell(new PdfPCell(new Phrase(safe(schoolClass.getAcademicYear()), bodyFont)));
                    classTable.addCell(new PdfPCell(new Phrase(String.valueOf(schoolClass.getCurrentStudents()), bodyFont)));
                    classTable.addCell(new PdfPCell(new Phrase(String.valueOf(schoolClass.getMaxStudents()), bodyFont)));
                }
                document.add(classTable);
            }
        }

        addSectionTitle(document, "Rooms", sectionFont);
        if (rooms.isEmpty()) {
            document.add(new Paragraph("No rooms configured for this establishment.", bodyFont));
        } else {
            PdfPTable roomTable = new PdfPTable(6);
            roomTable.setWidthPercentage(100);
            roomTable.setSpacingBefore(6f);
            roomTable.setSpacingAfter(14f);
            roomTable.setWidths(new float[]{1.6f, 1.0f, 0.9f, 1.0f, 0.9f, 0.9f});
            for (String col : new String[]{"Room", "Type", "Capacity", "Building", "Floor", "Available"}) {
                PdfPCell cell = new PdfPCell(new Phrase(col, headFont));
                cell.setBackgroundColor(new BaseColor(13, 110, 253));
                cell.setPadding(6);
                roomTable.addCell(cell);
            }
            rooms.stream()
                    .sorted(Comparator.comparing(Room::getName, Comparator.nullsLast(String::compareTo)))
                    .forEach(room -> {
                        roomTable.addCell(new PdfPCell(new Phrase(room.getName(), bodyFont)));
                        roomTable.addCell(new PdfPCell(new Phrase(String.valueOf(room.getType()), bodyFont)));
                        roomTable.addCell(new PdfPCell(new Phrase(String.valueOf(room.getCapacity()), bodyFont)));
                        roomTable.addCell(new PdfPCell(new Phrase(safe(room.getBuilding()), bodyFont)));
                        roomTable.addCell(new PdfPCell(new Phrase(room.getFloor() == null ? "-" : String.valueOf(room.getFloor()), bodyFont)));
                        roomTable.addCell(new PdfPCell(new Phrase(Boolean.TRUE.equals(room.getIsAvailable()) ? "Yes" : "No", bodyFont)));
                    });
            document.add(roomTable);
        }

        addSectionTitle(document, "Time Slots", sectionFont);
        if (timeSlots.isEmpty()) {
            document.add(new Paragraph("No time slots configured for this establishment.", bodyFont));
        } else {
            PdfPTable slotTable = new PdfPTable(4);
            slotTable.setWidthPercentage(100);
            slotTable.setSpacingBefore(6f);
            slotTable.setWidths(new float[]{0.8f, 1.2f, 1.2f, 2.0f});
            for (String col : new String[]{"Order", "Start", "End", "Label"}) {
                PdfPCell cell = new PdfPCell(new Phrase(col, headFont));
                cell.setBackgroundColor(new BaseColor(13, 110, 253));
                cell.setPadding(6);
                slotTable.addCell(cell);
            }
            for (EstablishmentTimeSlot slot : timeSlots) {
                slotTable.addCell(new PdfPCell(new Phrase(String.valueOf(slot.getSlotOrder()), bodyFont)));
                slotTable.addCell(new PdfPCell(new Phrase(String.valueOf(slot.getStartTime()), bodyFont)));
                slotTable.addCell(new PdfPCell(new Phrase(String.valueOf(slot.getEndTime()), bodyFont)));
                slotTable.addCell(new PdfPCell(new Phrase(safe(slot.getLabel()), bodyFont)));
            }
            document.add(slotTable);
        }

        document.close();
        return out.toByteArray();
    }

    private void addSectionTitle(Document document, String title, com.itextpdf.text.Font font)
            throws DocumentException {
        Paragraph paragraph = new Paragraph(title, font);
        paragraph.setSpacingBefore(8f);
        paragraph.setSpacingAfter(6f);
        document.add(paragraph);
    }

    private void addKeyValue(PdfPTable table, String label, String value, com.itextpdf.text.Font bodyFont) {
        PdfPCell keyCell = new PdfPCell(new Phrase(label, bodyFont));
        keyCell.setBackgroundColor(new BaseColor(245, 247, 250));
        keyCell.setPadding(6);
        table.addCell(keyCell);

        PdfPCell valueCell = new PdfPCell(new Phrase(safe(value), bodyFont));
        valueCell.setPadding(6);
        table.addCell(valueCell);
    }

    private String safe(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }

    public List<String> importStudentsFromExcel(MultipartFile file, Long classId)
            throws IOException {
        List<String> results = new ArrayList<>();
        SchoolClass sc = classRepo.findById(classId)
                .orElseThrow(() -> new RuntimeException("Class not found"));

        Workbook workbook = new XSSFWorkbook(file.getInputStream());
        Sheet sheet = workbook.getSheetAt(0);

        int imported = 0;
        for (Row row : sheet) {
            if (row.getRowNum() == 0) continue;
            Cell nameCell = row.getCell(0);
            Cell emailCell = row.getCell(1);
            if (nameCell == null || emailCell == null) continue;

            String name = nameCell.getStringCellValue().trim();
            String email = emailCell.getStringCellValue().trim();

            if (!name.isEmpty() && !email.isEmpty()) {
                results.add("Imported: " + name + " (" + email + ")");
                imported++;
            }
        }

        sc.setCurrentStudents(sc.getCurrentStudents() + imported);
        classRepo.save(sc);

        workbook.close();
        results.add(0, "Total imported: " + imported + " students into " + sc.getName());
        return results;
    }
}
