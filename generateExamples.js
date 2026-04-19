import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as xlsx from 'xlsx';
import yaml from 'js-yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const exampleDir = path.resolve(__dirname, 'public', 'examples');

if (!fs.existsSync(exampleDir)) {
    fs.mkdirSync(exampleDir, { recursive: true });
}

const data = [
    {
        title: "Adidas Forum Low",
        category: "sneakers",
        author: "Admin",
        content: "Classic basketball sneakers redesigned for the street."
    },
    {
        title: "Nike Air Max 90",
        category: "new-arrivals",
        author: "Admin",
        content: "Innovation and comfort with the signature air chamber."
    },
    {
        title: "Puma Suede Classic",
        category: "sneakers",
        author: "Admin",
        content: "Timeless street style and athletic performance."
    }
];

// 1. JSON
fs.writeFileSync(path.join(exampleDir, 'data.json'), JSON.stringify(data, null, 2));

// 2. CSV
const csvHeaders = "title,category,author,content";
const csvRows = data.map(item => `"${item.title}","${item.category}","${item.author}","${item.content}"`).join('\n');
fs.writeFileSync(path.join(exampleDir, 'data.csv'), `${csvHeaders}\n${csvRows}`);

// 3. TSV
const tsvRows = data.map(item => `${item.title}\t${item.category}\t${item.author}\t${item.content}`).join('\n');
fs.writeFileSync(path.join(exampleDir, 'data.tsv'), `title\tcategory\tauthor\tcontent\n${tsvRows}`);

// 4. TXT (Pipe delimited)
const txtRows = data.map(item => `${item.title}|${item.category}|${item.author}|${item.content}`).join('\n');
fs.writeFileSync(path.join(exampleDir, 'data.txt'), `title|category|author|content\n${txtRows}`);

// 5. YAML
fs.writeFileSync(path.join(exampleDir, 'data.yaml'), yaml.dump(data));

// 6. XML
let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<posts>\n';
data.forEach(item => {
    xml += '  <post>\n';
    Object.entries(item).forEach(([key, value]) => {
        xml += `    <${key}>${value}</${key}>\n`;
    });
    xml += '  </post>\n';
});
xml += '</posts>';
fs.writeFileSync(path.join(exampleDir, 'data.xml'), xml);

// 7. XLSX, XLS, ODS, HTML
const wb = xlsx.utils.book_new();
const ws = xlsx.utils.json_to_sheet(data);
xlsx.utils.book_append_sheet(wb, ws, "Data");

xlsx.writeFile(wb, path.join(exampleDir, 'data.xlsx'), { bookType: 'xlsx' });
xlsx.writeFile(wb, path.join(exampleDir, 'data.xls'), { bookType: 'biff8' });
xlsx.writeFile(wb, path.join(exampleDir, 'data.ods'), { bookType: 'ods' });
xlsx.writeFile(wb, path.join(exampleDir, 'data.html'), { bookType: 'html' });

console.log("English examples generated successfully as data.*");
