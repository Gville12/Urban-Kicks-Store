import { 
  collection, 
  getDocs, 
  addDoc, 
  writeBatch, 
  doc 
} from "firebase/firestore";
import { db } from "./firebase";
import Papa from "papaparse";

const COLLECTION_NAME = "posts";

export const dataService = {
  // Fetch all posts from Firestore
  async fetchAll() {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  },

  // Import data into Firestore (Batch write)
  async importData(dataArray) {
    const batch = writeBatch(db);
    dataArray.forEach(item => {
      // Remove id if present to avoid overwriting or creating invalid doc names
      const { id, ...cleanItem } = item;
      const docRef = doc(collection(db, COLLECTION_NAME));
      batch.set(docRef, cleanItem);
    });
    await batch.commit();
  },

  // Export to JSON
  exportToJSON(data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    this._download(blob, "datos.json");
  },

  // Export to CSV
  exportToCSV(data) {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    this._download(blob, "datos.csv");
  },

  // Export to XML
  exportToXML(data) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<posts>\n';
    data.forEach(item => {
      xml += '  <post>\n';
      Object.entries(item).forEach(([key, value]) => {
        xml += `    <${key}>${this._escapeXML(value)}</${key}>\n`;
      });
      xml += '  </post>\n';
    });
    xml += '</posts>';
    const blob = new Blob([xml], { type: "application/xml" });
    this._download(blob, "datos.xml");
  },

  // Parse JSON string
  parseJSON(content) {
    return JSON.parse(content);
  },

  // Parse CSV string
  parseCSV(content) {
    const results = Papa.parse(content, { header: true, skipEmptyLines: true });
    return results.data;
  },

  // Parse XML string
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
        item[child.tagName] = child.textContent;
      }
      data.push(item);
    }
    return data;
  },

  // Private helper to trigger download
  _download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  // Private helper to escape XML characters
  _escapeXML(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/[<>&"']/g, function (m) {
      switch (m) {
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '&': return '&amp;';
        case '"': return '&quot;';
        case "'": return '&apos;';
        default: return m;
      }
    });
  }
};
