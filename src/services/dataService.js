import { 
  collection, 
  getDocs, 
  writeBatch, 
  doc 
} from "firebase/firestore";
import { db } from "./firebase";
import Papa from "papaparse";
import * as xlsx from "xlsx";
import yaml from "js-yaml";
const COLLECTION_NAME = "posts";
export const dataService = {
  async fetchAll() {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  },
  async importData(dataArray) {
    const batch = writeBatch(db);
    dataArray.forEach(item => {
      const { id, ...cleanItem } = item;
      const docRef = doc(collection(db, COLLECTION_NAME));
      batch.set(docRef, cleanItem);
    });
    await batch.commit();
  },
  exportToJSON(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    this._download(blob, "data.json");
  },
  exportToCSV(data) {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    this._download(blob, "data.csv");
  },
  exportToTSV(data) {
    const tsv = Papa.unparse(data, { delimiter: '\t' });
    const blob = new Blob([tsv], { type: "text/tab-separated-values;charset=utf-8;" });
    this._download(blob, "data.tsv");
  },
  exportToTXT(data) {
    const txt = Papa.unparse(data, { delimiter: '|' });
    const blob = new Blob([txt], { type: "text/plain;charset=utf-8;" });
    this._download(blob, "data.txt");
  },
  exportToYAML(data) {
    const yamlStr = yaml.dump(data);
    const blob = new Blob([yamlStr], { type: "text/yaml;charset=utf-8;" });
    this._download(blob, "data.yaml");
  },
  exportToXML(data) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<posts>\n';
    data.forEach(item => {
      xml += '  <post>\n';
      Object.entries(item).forEach(([key, value]) => {
        xml += `    <${this._escapeTagName(key)}>${this._escapeXML(value)}</${this._escapeTagName(key)}>\n`;
      });
      xml += '  </post>\n';
    });
    xml += '</posts>';
    const blob = new Blob([xml], { type: "application/xml" });
    this._download(blob, "data.xml");
  },
  _exportSpreadsheet(data, ext, bookType) {
    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.json_to_sheet(data);
    xlsx.utils.book_append_sheet(wb, ws, "Data");
    const wbout = xlsx.write(wb, { bookType: bookType, type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    this._download(blob, `data.${ext}`);
  },
  exportToXLSX(data) { this._exportSpreadsheet(data, "xlsx", "xlsx"); },
  exportToXLS(data) { this._exportSpreadsheet(data, "xls", "biff8"); },
  exportToODS(data) { this._exportSpreadsheet(data, "ods", "ods"); },
  exportToHTML(data) { this._exportSpreadsheet(data, "html", "html"); },
  _normalizeData(data) {
    if (!Array.isArray(data)) return data;
    
    // Mapping for Spanish to English translations
    const keyMap = {
      'titulo': 'title',
      'categoria': 'category',
      'autor': 'author',
      'contenido': 'content'
    };

    return data.map(item => {
      const normalized = {};
      Object.keys(item).forEach(key => {
        const lowerKey = key.toLowerCase();
        // If the key exists in our map, use the English version, otherwise use the lowercased key
        const finalKey = keyMap[lowerKey] || lowerKey;
        normalized[finalKey] = item[key];
      });
      return normalized;
    });
  },

  parseJSON(content) { return this._normalizeData(JSON.parse(content)); },
  parseYAML(content) { return this._normalizeData(yaml.load(content)); },

  parseTextFormat(content, config) {
    const results = Papa.parse(content, { header: true, skipEmptyLines: true, ...config });
    return this._normalizeData(results.data);
  },
  parseCSV(content) { return this.parseTextFormat(content, { delimiter: ',' }); },
  parseTSV(content) { return this.parseTextFormat(content, { delimiter: '\t' }); },
  parseTXT(content) { return this.parseTextFormat(content, { delimiter: '|' }); },

  parseXML(content) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(content, "text/xml");
    const posts = xmlDoc.getElementsByTagName("post");
    const data = [];
    for (let i = 0; i < posts.length; i++) {
        const post = posts[i];
        const item = {};
        for (let j = 0; j < post.children.length; j++) {
            const child = post.children[j];
            item[child.tagName.toLowerCase()] = child.textContent;
        }
        data.push(item);
    }
    return this._normalizeData(data);
  },

  _parseSpreadsheet(contentArrayBuffer) {
    const data = new Uint8Array(contentArrayBuffer);
    const wb = xlsx.read(data, { type: "array" });
    const wsname = wb.SheetNames[0];
    const ws = wb.Sheets[wsname];
    const json = xlsx.utils.sheet_to_json(ws);
    return this._normalizeData(json);
  },

  parseXLSX(buffer) { return this._parseSpreadsheet(buffer); },
  parseXLS(buffer) { return this._parseSpreadsheet(buffer); },
  parseODS(buffer) { return this._parseSpreadsheet(buffer); },
  parseHTML(buffer) { return this._parseSpreadsheet(buffer); },
  _download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
  _escapeXML(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/[<>&"']/g, m => {
      switch (m) {
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '&': return '&amp;';
        case '"': return '&quot;';
        case "'": return '&apos;';
        default: return m;
      }
    });
  },
  _escapeTagName(str) {
    return str.replace(/[^a-zA-Z0-9_\-\.]/g, '');
  }
};
