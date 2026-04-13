import { useState, useEffect } from "react";
import { dataService } from "../../services/dataService";
import "./AdminPage.css";

function AdminPage() {
  const [dbData, setDbData] = useState([]);
  const [importData, setImportData] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDbData();
  }, []);

  const loadDbData = async () => {
    setLoading(true);
    try {
      const data = await dataService.fetchAll();
      setDbData(data);
    } catch (error) {
      console.error(error);
      setStatus("Error loading data from Firebase.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      const fileName = file.name.toLowerCase();
      let parsed = [];

      try {
        if (fileName.endsWith(".json")) {
          parsed = dataService.parseJSON(content);
        } else if (fileName.endsWith(".csv")) {
          parsed = dataService.parseCSV(content);
        } else if (fileName.endsWith(".xml")) {
          parsed = dataService.parseXML(content);
        } else {
          setStatus("Unsupported file format. Please use .json, .csv, or .xml");
          return;
        }
        setImportData(parsed);
        setStatus(`Successfully parsed ${parsed.length} items from ${file.name}`);
      } catch (error) {
        console.error(error);
        setStatus("Error parsing file.");
      }
    };
    reader.readAsText(file);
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
      await dataService.importData(importData);
      setStatus("Successfully imported data to Firebase!");
      setImportData([]);
      loadDbData();
    } catch (error) {
      console.error(error);
      setStatus("Error saving to Firebase.");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (format) => {
    if (dbData.length === 0) {
      setStatus("No data to export.");
      return;
    }
    try {
      if (format === "json") dataService.exportToJSON(dbData);
      if (format === "csv") dataService.exportToCSV(dbData);
      if (format === "xml") dataService.exportToXML(dbData);
      setStatus(`Exported to ${format.toUpperCase()}`);
    } catch (error) {
      console.error(error);
      setStatus("Error during export.");
    }
  };

  return (
    <div className="admin-page">
      <h1>Data Management (Firebase Import/Export)</h1>
      <p className="status-msg">{status}</p>

      <section className="admin-section">
        <h2>1. Import Data</h2>
        <div className="import-controls">
          <input type="file" accept=".json,.csv,.xml" onChange={handleFileUpload} id="file-upload" />
          <label htmlFor="file-upload" className="btn-secondary">Choose File</label>
          <button 
            className="btn-primary" 
            onClick={handleSaveToFirebase}
            disabled={importData.length === 0 || loading}
          >
            {loading ? "Saving..." : "Save Imported Data to Firebase"}
          </button>
        </div>

        {importData.length > 0 && (
          <div className="preview-table-container">
            <h3>Preview & Edit (Imported Data)</h3>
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
                    <td><input value={item.title || ""} onChange={(e) => handleEditCell(idx, "title", e.target.value)} /></td>
                    <td><input value={item.category || ""} onChange={(e) => handleEditCell(idx, "category", e.target.value)} /></td>
                    <td><input value={item.author || ""} onChange={(e) => handleEditCell(idx, "author", e.target.value)} /></td>
                    <td><textarea value={item.content || ""} onChange={(e) => handleEditCell(idx, "content", e.target.value)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-section">
        <h2>2. Current Data & Export</h2>
        <div className="export-controls">
          <button className="btn-export" onClick={() => handleExport("json")}>Export JSON</button>
          <button className="btn-export" onClick={() => handleExport("csv")}>Export CSV</button>
          <button className="btn-export" onClick={() => handleExport("xml")}>Export XML</button>
          <button className="btn-refresh" onClick={loadDbData} disabled={loading}>Refresh Data</button>
        </div>

        <div className="db-table-container">
          <h3>Firebase Data ({dbData.length} items)</h3>
          {loading ? (
            <p>Loading...</p>
          ) : (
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
                    <td>{item.id.substring(0, 5)}...</td>
                    <td>{item.title}</td>
                    <td>{item.category}</td>
                    <td>{item.author}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

export default AdminPage;
