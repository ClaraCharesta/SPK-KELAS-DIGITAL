from pathlib import Path
import re

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "laporan-unit-testing.md"
TARGET = ROOT / "docs" / "Laporan Unit Testing Sistem SPK Kelas Digital - 148 Test.docx"


def plain_text(value: str) -> str:
    value = re.sub(r"\*\*(.*?)\*\*", r"\1", value)
    value = re.sub(r"`([^`]*)`", r"\1", value)
    value = re.sub(r"\*([^*]*)\*", r"\1", value)
    return value


def set_cell(cell, value: str, header: bool = False) -> None:
    cell.text = ""
    run = cell.paragraphs[0].add_run(plain_text(value.strip()))
    run.bold = header
    run.font.size = Pt(9)
    if header:
        run.font.color.rgb = RGBColor(255, 255, 255)
        shading = OxmlElement("w:shd")
        shading.set(qn("w:fill"), "14365C")
        cell._tc.get_or_add_tcPr().append(shading)
    cell.vertical_alignment = 1


def build_report() -> Path:
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    document = Document()
    section = document.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.8)
    section.right_margin = Inches(0.8)

    normal = document.styles["Normal"]
    normal.font.name = "Aptos"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Aptos")
    normal.font.size = Pt(10)
    normal.paragraph_format.space_after = Pt(5)

    for name, size in (("Title", 22), ("Heading 1", 16), ("Heading 2", 13), ("Heading 3", 11)):
        style = document.styles[name]
        style.font.name = "Aptos Display" if name != "Heading 3" else "Aptos"
        style._element.rPr.rFonts.set(qn("w:eastAsia"), style.font.name)
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor(20, 54, 92)

    header = section.header.paragraphs[0]
    header.text = "SPK KELAS DIGITAL  |  LAPORAN PENGUJIAN"
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in header.runs:
        run.font.size = Pt(8)
        run.font.color.rgb = RGBColor(100, 110, 120)

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer_run = footer.add_run("Laporan Unit Testing  |  Halaman ")
    footer_run.font.size = Pt(8)
    footer_field = OxmlElement("w:fldSimple")
    footer_field.set(qn("w:instr"), "PAGE")
    footer._p.append(footer_field)

    index = 0
    in_code = False
    code_lines = []
    while index < len(lines):
        line = lines[index]
        stripped = line.strip()

        if stripped.startswith("```"):
            if in_code:
                paragraph = document.add_paragraph()
                paragraph.paragraph_format.left_indent = Inches(0.25)
                paragraph.paragraph_format.space_after = Pt(7)
                run = paragraph.add_run("\n".join(code_lines))
                run.font.name = "Consolas"
                run._element.rPr.rFonts.set(qn("w:eastAsia"), "Consolas")
                run.font.size = Pt(8.5)
                in_code = False
                code_lines = []
            else:
                in_code = True
            index += 1
            continue

        if in_code:
            code_lines.append(line)
            index += 1
            continue

        if not stripped:
            index += 1
            continue

        if stripped.startswith("|"):
            table_lines = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            parsed = [[cell.strip() for cell in row.strip("|").split("|")] for row in table_lines]
            parsed = [row for row in parsed if not all(re.fullmatch(r":?-{3,}:?", cell.replace(" ", "")) for cell in row)]
            if parsed:
                columns = max(len(row) for row in parsed)
                table = document.add_table(rows=len(parsed), cols=columns)
                table.style = "Table Grid"
                for row_index, row in enumerate(parsed):
                    for column_index in range(columns):
                        value = row[column_index] if column_index < len(row) else ""
                        set_cell(table.cell(row_index, column_index), value, row_index == 0)
                document.add_paragraph().paragraph_format.space_after = Pt(1)
            continue

        if stripped.startswith("# "):
            paragraph = document.add_paragraph(style="Title")
            paragraph.add_run(plain_text(stripped[2:]))
        elif stripped.startswith("### "):
            document.add_heading(plain_text(stripped[4:]), level=3)
        elif stripped.startswith("## "):
            document.add_heading(plain_text(stripped[3:]), level=1)
        elif re.match(r"^\d+\.\s+", stripped):
            paragraph = document.add_paragraph(style="List Number")
            paragraph.add_run(plain_text(re.sub(r"^\d+\.\s+", "", stripped)))
        elif stripped.startswith("- "):
            paragraph = document.add_paragraph(style="List Bullet")
            paragraph.add_run(plain_text(stripped[2:]))
        else:
            document.add_paragraph(plain_text(stripped))
        index += 1

    document.core_properties.title = "Laporan Unit Testing Sistem SPK Kelas Digital"
    document.core_properties.subject = "Hasil unit testing otomatis"
    document.core_properties.author = "SPK Kelas Digital"
    document.save(TARGET)
    return TARGET


if __name__ == "__main__":
    output = build_report()
    check = Document(output)
    print(f"Created: {output}")
    print(f"Paragraphs: {len(check.paragraphs)}; tables: {len(check.tables)}; bytes: {output.stat().st_size}")
