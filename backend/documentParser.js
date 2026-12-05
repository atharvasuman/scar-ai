
const fs = require("fs");
const path = require("path");

async function extractDocumentText(filePath, originalName) {
  const extension = path.extname(originalName).toLowerCase();

  switch (extension) {
    case ".pdf": {
      const { PDFParse } = require("pdf-parse");

      const parser = new PDFParse({
        data: fs.readFileSync(filePath)
      });

      try {
        const result = await parser.getText();
        return result.text;
      } finally {
        await parser.destroy();
      }
    }

    case ".docx": {
      const mammoth = require("mammoth");

      const result = await mammoth.extractRawText({
        path: filePath
      });

      return result.value;
    }

    case ".txt": {
      return fs.readFileSync(filePath, "utf8");
    }

    case ".xlsx":
    case ".xls": {
      const XLSX = require("xlsx");

      const workbook = XLSX.readFile(filePath);

      return workbook.SheetNames.map(sheetName => {
        const sheet = workbook.Sheets[sheetName];

        const content = XLSX.utils.sheet_to_csv(sheet);

        return `SHEET: ${sheetName}\n${content}`;
      }).join("\n\n");
    }

    default:
      throw new Error("Unsupported document format.");
  }
}

module.exports = { extractDocumentText };
