import { useState, useEffect } from "react";
import { dataService } from "../../services/dataService";
import "./AdminPage.css";

function AdminPage() {
  const [dbData, setDbData] = useState([]);
  const [importData, setImportData] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const EXPORT_FORMATS = [
    { id: "json", label: "JSON", extension: ".json" },
    { id: "xml", label: "XML", extension: ".xml" },
    { id: "csv", label: "CSV", extension: ".csv" },
    { id: "tsv", label: "TSV", extension: ".tsv" },
    { id: "txt", label: "TXT", extension: ".txt" },
    { id: "yaml", label: "YAML", extension: ".yaml" },
    { id: "xlsx", label: "XLSX", extension: ".xlsx" },
    { id: "xls", label: "XLS", extension: ".xls" },
    { id: "ods", label: "ODS", extension: ".ods" },
    { id: "html", label: "HTML", extension: ".html" }
  ];

  const BINARY_FORMATS = ['xlsx', 'xls', 'ods', 'html'];

  useEffect(() => {
    loadDbData();
  }, []);

  const loadDbData = async () => {
    setLoading(true);
    try {
      const data = await dataService.fetchAll();
      setDbData(data);
    } catch (error) {
      setStatus("Error loading database records.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    const isValid = EXPORT_FORMATS.some(f => f.id === ext);

    if (!isValid) {
      setStatus("Error: File format not allowed.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target.result;
        let parsed = [];
        switch(ext) {
          case 'json': parsed = dataService.parseJSON(content); break;
          case 'yaml': parsed = dataService.parseYAML(content); break;
          case 'csv': parsed = dataService.parseCSV(content); break;
          case 'tsv': parsed = dataService.parseTSV(content); break;
          case 'txt': parsed = dataService.parseTXT(content); break;
          case 'xml': parsed = dataService.parseXML(content); break;
          case 'xlsx': parsed = dataService.parseXLSX(content); break;
          case 'xls': parsed = dataService.parseXLS(content); break;
          case 'ods': parsed = dataService.parseODS(content); break;
          case 'html': parsed = dataService.parseHTML(content); break;
          default: break;
        }
        setImportData(parsed);
        setStatus("File loaded successfully.");
      } catch (error) {
        setStatus("Error processing file.");
      }
    };

    if (BINARY_FORMATS.includes(ext)) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleEditCell = (index, field, value) => {
    const updated = [...importData];
    updated[index][field] = value;
    setImportData(updated);
  };

  const handleSaveToFirebase = async () => {
    if (importData.length === 0) return;
    setLoading(true);
    try {
      const dataWithDate = importData.map(item => ({
        ...item,
        date: item.date || new Date().toISOString(),
        author: item.author || "Community User"
      }));
      await dataService.importData(dataWithDate);
      setStatus("Data successfully imported.");
      setImportData([]);
      loadDbData();
    } catch (error) {
      setStatus("Error saving to database.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (formatId, dataToExport = dbData) => {
    if (dataToExport.length === 0) return;
    try {
      switch(formatId) {
        case 'json': dataService.exportToJSON(dataToExport); break;
        case 'yaml': dataService.exportToYAML(dataToExport); break;
        case 'csv': dataService.exportToCSV(dataToExport); break;
        case 'tsv': dataService.exportToTSV(dataToExport); break;
        case 'txt': dataService.exportToTXT(dataToExport); break;
        case 'xml': dataService.exportToXML(dataToExport); break;
        case 'xlsx': dataService.exportToXLSX(dataToExport); break;
        case 'xls': dataService.exportToXLS(dataToExport); break;
        case 'ods': dataService.exportToODS(dataToExport); break;
        case 'html': dataService.exportToHTML(dataToExport); break;
        default: break;
      }
    } catch (error) {
      setStatus("Error exporting data.");
    }
  };

  return (
    <main className="admin-page">
      <section className="admin-hero">
        <h1 className="admin-title">Data Administration</h1>
        <p className="admin-subtitle">Import and export UrbanKicks database information.</p>
      </section>
      
      {status && <div className="admin-status-bar">{status}</div>}

      <div className="admin-grid">
        <article className="admin-card">
          <h2 className="admin-card-title">Import Data</h2>
          <div className="admin-controls">
            <label className="admin-file-label">
              <input 
                type="file" 
                onChange={handleFileUpload}
                className="admin-file-hidden"
              />
              <span className="admin-btn-secondary">Choose File</span>
            </label>
            <span className="admin-file-name">
              {importData.length > 0 ? "File ready" : "No file chosen"}
            </span>
            <button 
              onClick={handleSaveToFirebase}
              disabled={importData.length === 0 || loading}
              className="admin-btn-primary"
            >
              Upload to Firebase
            </button>
          </div>

          {importData.length > 0 && (
            <div className="admin-table-wrapper">
              <div className="admin-table-header">
                <h3 className="admin-table-title">Preview and Editing</h3>
                <div className="admin-mini-controls">
                  <select 
                    id="import-export-format"
                    className="admin-select"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleExport(e.target.value, importData);
                        e.target.value = ""; 
                      }
                    }}
                  >
                    <option value="" disabled>Export preview...</option>
                    {EXPORT_FORMATS.map(f => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Author</th>
                    <th>Content</th>
                  </tr>
                </thead>
                <tbody>
                  {importData.map((item, idx) => (
                    <tr key={idx}>
                      <td><input type="text" value={item.title || ""} onChange={(e) => handleEditCell(idx, "title", e.target.value)} /></td>
                      <td><input type="text" value={item.category || ""} onChange={(e) => handleEditCell(idx, "category", e.target.value)} /></td>
                      <td><input type="text" value={item.author || ""} onChange={(e) => handleEditCell(idx, "author", e.target.value)} /></td>
                      <td><textarea value={item.content || ""} onChange={(e) => handleEditCell(idx, "content", e.target.value)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="admin-card">
          <h2 className="admin-card-title">Export Data</h2>
          <div className="admin-export-grid">
            {EXPORT_FORMATS.map(f => (
              <button key={f.id} onClick={() => handleExport(f.id)} className="admin-btn-secondary">
                {f.label}
              </button>
            ))}
          </div>
          
          <div className="admin-table-wrapper">
            <div className="admin-table-header">
              <h3 className="admin-table-title">Current Database</h3>
              <button onClick={loadDbData} className="admin-btn-text">Refresh</button>
            </div>
            {loading ? <p>Loading records...</p> : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Author</th>
                  </tr>
                </thead>
                <tbody>
                  {dbData.map((item) => (
                    <tr key={item.id}>
                      <td className="admin-id-cell">{item.id.substring(0, 8)}</td>
                      <td>{item.title}</td>
                      <td>{item.category}</td>
                      <td>{item.author}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}

export default AdminPage;
