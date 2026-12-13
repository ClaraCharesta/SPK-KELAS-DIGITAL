const fs = require('node:fs');
const path = require('node:path');
const PDFDocument = require('pdfkit');

const source = path.join(__dirname, '..', 'docs', 'BUKU-PANDUAN-SPK-KELAS-DIGITAL.md');
const output = path.join(__dirname, '..', 'artifacts', 'Buku-Panduan-SPK-Kelas-Digital.pdf');
fs.mkdirSync(path.dirname(output), { recursive: true });

const doc = new PDFDocument({ size: 'A4', margins: { top: 62, right: 58, bottom: 62, left: 58 }, autoFirstPage: false, bufferPages: true, info: {
    Title: 'Buku Panduan Sistem Pendukung Keputusan Kelas Digital',
    Author: 'Dokumentasi SPK Kelas Digital',
    Subject: 'Panduan penggunaan, operasional, keamanan, dan pengujian'
} });
const stream = fs.createWriteStream(output);
doc.pipe(stream);

const navy = '#10233f';
const blue = '#2357a5';
const gold = '#e7b75c';
const muted = '#5d6b7c';
const pageWidth = 595.28;
const pageHeight = 841.89;
const margin = 58;
const width = pageWidth - margin * 2;

doc.addPage();
doc.rect(0, 0, doc.page.width, doc.page.height).fill(navy);
doc.rect(0, 0, 16, doc.page.height).fill(gold);
doc.circle(doc.page.width - 52, 92, 125).fillOpacity(0.07).fill('#ffffff').fillOpacity(1);
doc.circle(doc.page.width - 52, 92, 86).fillOpacity(0.06).fill('#ffffff').fillOpacity(1);
doc.fillColor(gold).font('Helvetica-Bold').fontSize(11).text('BUKU PANDUAN', 62, 122, { characterSpacing: 2.2 });
doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(32).text('SISTEM PENDUKUNG', 62, 205, { width: 470 });
doc.text('KEPUTUSAN', 62, 249, { width: 470 });
doc.fillColor(gold).fontSize(34).text('KELAS DIGITAL', 62, 300, { width: 470 });
doc.moveTo(62, 375).lineTo(205, 375).lineWidth(3).strokeColor(gold).stroke();
doc.fillColor('#d7e1ec').font('Helvetica').fontSize(14).text('Panduan penggunaan, operasional, keamanan, dan pengujian', 62, 405, { width: 410, lineGap: 5 });
doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(12).text('EDISI 2', 62, 620);
doc.fillColor('#d7e1ec').font('Helvetica').fontSize(11).text('13 Desember 2026', 62, 641);
doc.fillColor('#a8bbd0').fontSize(9).text('Untuk admin · operator · kepala sekolah · siswa · petugas teknis', 62, 752, { width: 470 });

function pageFooter() {
    const range = doc.bufferedPageRange();
    for (let index = 1; index < range.count; index++) {
        doc.switchToPage(range.start + index);
        const y = doc.page.height - 37;
        doc.save().moveTo(doc.page.margins.left, y - 9).lineTo(doc.page.width - doc.page.margins.right, y - 9).lineWidth(0.5).strokeColor('#dbe2ea').stroke().restore();
        doc.fillColor(muted).font('Helvetica').fontSize(8).text('SPK Kelas Digital  ·  Buku Panduan', doc.page.margins.left, y, { width: width / 2, lineBreak: false });
        doc.text(String(index + 1), doc.page.margins.left + width / 2, y, { width: width / 2, align: 'right', lineBreak: false });
    }
    doc.switchToPage(range.start + range.count - 1);
}

function parseTableRow(line) {
    return line.split('|').slice(1, -1).map((cell) =>
        cell.trim().replace(/\*\*/g, '').replace(/`/g, '')
    );
}

function renderTable(lines) {
    const rows = lines
        .filter((line) => !/^\|[\s:|-]+\|$/.test(line.trim()))
        .map(parseTableRow);
    if (!rows.length) return;
    const columnCount = Math.max(...rows.map((row) => row.length));
    const columnWidth = width / columnCount;
    const left = doc.page.margins.left;

    function drawRow(row, header) {
        const cells = Array.from({ length: columnCount }, (_, index) => row[index] || '');
        doc.font(header ? 'Helvetica-Bold' : 'Helvetica').fontSize(header ? 8.5 : 8);
        const heights = cells.map((cell) => doc.heightOfString(cell, { width: columnWidth - 14, lineGap: 1 }));
        const rowHeight = Math.max(25, Math.max(...heights) + 12);
        if (doc.y + rowHeight > doc.page.height - doc.page.margins.bottom) {
            doc.addPage();
        }
        const top = doc.y;
        cells.forEach((cell, index) => {
            const x = left + index * columnWidth;
            doc.save()
                .rect(x, top, columnWidth, rowHeight)
                .fillAndStroke(header ? '#e8eef7' : (index % 2 ? '#f8fafc' : '#ffffff'), '#d6dee8')
                .restore();
            doc.fillColor(header ? navy : '#24364b')
                .font(header ? 'Helvetica-Bold' : 'Helvetica')
                .fontSize(header ? 8.5 : 8)
                .text(cell, x + 7, top + 6, { width: columnWidth - 14, lineGap: 1 });
        });
        doc.y = top + rowHeight;
    }

    drawRow(rows[0], true);
    for (const row of rows.slice(1)) drawRow(row, false);
    doc.moveDown(0.45);
}

doc.addPage();
doc.fillColor(navy).font('Helvetica-Bold').fontSize(25).text('Isi Buku', { continued: false });
doc.moveDown(0.5);
const toc = [
    'Kata Pengantar', '1. Gambaran Sistem dan Alur Kerja', '2. Persiapan Akses dan Navigasi',
    '3. Panduan Administrator', '4. Panduan Operator', '5. Panduan Kepala Sekolah',
    '6. Panduan Siswa', '7. Periode, Data, dan Aturan Konsistensi', '8. FUCOM dan WASPAS',
    '9. Laporan, Ekspor, dan Arsip', '10. Keamanan Akun dan Privasi',
    '11. Instalasi dan Operasi Teknis', '12. Pengujian, Penerimaan, dan Pemecahan Masalah',
    'Lampiran A. Matriks Hak Akses', 'Lampiran B. Checklist Operasional Periode', 'Glosarium'
];
for (const item of toc) {
    doc.fillColor(blue).font('Helvetica').fontSize(11).text(item, { indent: 10, lineGap: 8 });
}

const markdownLines = fs.readFileSync(source, 'utf8').split(/\r?\n/);
const prefaceIndex = markdownLines.findIndex((line) => line.trim() === '## Kata Pengantar');
const tocIndex = markdownLines.findIndex((line) => line.trim() === '## Daftar Isi');
const firstChapterIndex = markdownLines.findIndex((line) => line.trim() === '## 1. Gambaran Sistem dan Alur Kerja');
if (prefaceIndex < 0 || tocIndex < 0 || firstChapterIndex < 0) {
    throw new Error('Buku perlu memiliki kata pengantar, daftar isi, dan bab pertama.');
}
const lines = [
    ...markdownLines.slice(prefaceIndex, tocIndex),
    ...markdownLines.slice(firstChapterIndex)
];
doc.addPage();
let firstSection = true;
for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const raw = lines[lineIndex];
    const line = raw.trim();
    if (!line) { doc.moveDown(0.35); continue; }
    if (line === '---' || line.startsWith('**Akhir buku')) continue;
    if (line.startsWith('|')) {
        const tableLines = [];
        while (lineIndex < lines.length && lines[lineIndex].trim().startsWith('|')) {
            tableLines.push(lines[lineIndex].trim());
            lineIndex++;
        }
        lineIndex--;
        renderTable(tableLines);
        continue;
    }
    if (line.startsWith('# ')) {
        doc.addPage();
        doc.fillColor(navy).font('Helvetica-Bold').fontSize(23).text(line.slice(2), { width, lineGap: 2 });
        doc.moveDown(0.55);
        doc.save().moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.margins.left + 58, doc.y).lineWidth(2.5).strokeColor(gold).stroke().restore();
        doc.moveDown(0.6);
    } else if (line.startsWith('## ')) {
        if (firstSection) firstSection = false;
        else doc.addPage();
        doc.moveDown(0.5);
        doc.fillColor(blue).font('Helvetica-Bold').fontSize(15).text(line.slice(3), { width, lineGap: 2 });
        doc.moveDown(0.25);
    } else if (line.startsWith('### ')) {
        doc.moveDown(0.35);
        doc.fillColor(navy).font('Helvetica-Bold').fontSize(11.5).text(line.slice(4), { width });
        doc.moveDown(0.15);
    } else if (/^\d+\.\s/.test(line) || line.startsWith('- ')) {
        const bullet = line.replace(/^\d+\.\s|^-\s/, '');
        doc.fillColor('#24364b').font('Helvetica').fontSize(9.5).text(`•  ${bullet.replace(/\*\*/g, '')}`, { width: width - 14, indent: 12, lineGap: 3 });
    } else {
        doc.fillColor('#24364b').font('Helvetica').fontSize(9.5).text(line.replace(/\*\*/g, ''), { width, align: 'left', lineGap: 3 });
    }
}

pageFooter();
const pageCount = doc.bufferedPageRange().count;
doc.end();
stream.on('finish', () => process.stdout.write(`PDF created with ${pageCount} pages: ${output}\n`));
