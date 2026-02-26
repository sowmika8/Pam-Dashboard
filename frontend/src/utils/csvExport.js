/**
 * Utility functions for exporting data to CSV
 */

/**
 * Convert array of objects to CSV string
 * @param {Array} data - Array of objects to convert
 * @param {Array} headers - Optional array of header labels
 * @returns {string} CSV formatted string
 */
export const convertToCSV = (data, headers = null) => {
  if (!data || data.length === 0) return '';

  // Get headers from first object if not provided
  const keys = headers || Object.keys(data[0]);
  
  // Create header row
  const headerRow = keys.join(',');
  
  // Create data rows
  const dataRows = data.map(row => {
    return keys.map(key => {
      let value = row[key];
      
      // Handle special cases
      if (value === null || value === undefined) {
        value = '';
      } else if (typeof value === 'string' && value.includes(',')) {
        // Escape commas in strings
        value = `"${value}"`;
      } else if (Array.isArray(value)) {
        // Convert arrays to comma-separated string
        value = `"${value.join(', ')}"`;
      }
      
      return value;
    }).join(',');
  });
  
  return [headerRow, ...dataRows].join('\n');
};

/**
 * Download CSV file
 * @param {string} csvContent - CSV formatted string
 * @param {string} filename - Name of the file to download
 */
export const downloadCSV = (csvContent, filename = 'export.csv') => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    // Create download link
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Cleanup
    URL.revokeObjectURL(url);
  }
};

/**
 * Export data to CSV file
 * @param {Array} data - Array of objects to export
 * @param {string} filename - Name of the file
 * @param {Array} headers - Optional custom headers
 */
export const exportToCSV = (data, filename, headers = null) => {
  const csvContent = convertToCSV(data, headers);
  
  // Add timestamp to filename if not present
  const timestamp = new Date().toISOString().split('T')[0];
  const finalFilename = filename.includes('.csv') ? filename : `${filename}_${timestamp}.csv`;
  
  downloadCSV(csvContent, finalFilename);
  
  console.log(`✅ Exported ${data.length} rows to ${finalFilename}`);
};
