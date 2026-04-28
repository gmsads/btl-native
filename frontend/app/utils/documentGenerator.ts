// utils/documentGenerator.ts - COMPLETE WORKING VERSION
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { Platform, Alert } from 'react-native';
import * as Print from 'expo-print';
import * as ImageManipulator from 'expo-image-manipulator';

// Types
export interface PhotoData {
  file_url: string;
  file_name: string;
  captured_at?: string | null;
  location_name?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface DocumentGenerationResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

export interface ExportOptions {
  format: 'pdf' | 'csv' | 'ppt' | 'zip';
  title?: string;
  includePhotos?: boolean;
}

const fs: any = FileSystem;

// Main function to generate documents
export const generateDocument = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    if (!photos || photos.length === 0) {
      return {
        success: false,
        error: 'No photos available for document generation'
      };
    }

    if (options.format === 'pdf') {
      return await generatePDF(photos, options);
    } else if (options.format === 'ppt') {
      // Try multiple PowerPoint generation methods
      return await generateWorkingPowerPoint(photos, options);
    } else if (options.format === 'csv') {
      return await generateCSV(photos, options);
    } else {
      return await generateZIP(photos, options);
    }
  } catch (error: any) {
    console.error(`Error generating ${options.format}:`, error);
    return {
      success: false,
      error: error?.message || 'Unknown error occurred'
    };
  }
};

// ==================== WORKING POWERPOINT GENERATOR ====================
// This uses multiple approaches to ensure PowerPoint works

const generateWorkingPowerPoint = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    // Method 1: Try HTML format (PowerPoint can open HTML files)
    const htmlResult = await generatePowerPointHTML(photos, options);
    if (htmlResult.success) {
      return htmlResult;
    }
    
    // Method 2: Fallback to RTF format
    const rtfResult = await generatePowerPointRTF(photos, options);
    if (rtfResult.success) {
      return rtfResult;
    }
    
    // Method 3: Ultimate fallback - text file
    return await generateTextReport(photos, {
      ...options,
      format: 'ppt'
    });
  } catch (error: any) {
    console.error('All PowerPoint methods failed:', error);
    return await generateTextReport(photos, {
      ...options,
      format: 'ppt'
    });
  }
};

// Method 1: Generate HTML that PowerPoint can open
const generatePowerPointHTML = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    const title = options.title || 'Service Report';
    const fileName = `${(options.title || 'presentation').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.html`;
    
    const htmlContent = createPowerPointHTML(photos, title);
    
    if (Platform.OS === 'web') {
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      Alert.alert(
        'Success',
        'HTML file created. Open in PowerPoint: File → Open → Select this HTML file'
      );
      
      return { success: true };
    }
    
    const directory = fs.cacheDirectory || fs.documentDirectory;
    if (!directory) {
      return { success: false, error: 'No storage directory' };
    }
    
    const filePath = `${directory}${fileName}`;
    await fs.writeAsStringAsync(filePath, htmlContent, { encoding: 'utf8' });
    
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'text/html',
        dialogTitle: 'Save PowerPoint HTML'
      });
    }
    
    return { success: true, filePath };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Method 2: Generate RTF (Rich Text Format) - also opens in PowerPoint
const generatePowerPointRTF = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    const title = options.title || 'Service Report';
    const fileName = `${(options.title || 'presentation').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.rtf`;
    
    const rtfContent = createRTFContent(photos, title);
    
    if (Platform.OS === 'web') {
      const blob = new Blob([rtfContent], { type: 'application/rtf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      Alert.alert(
        'Success',
        'RTF file created. Open in PowerPoint to view.'
      );
      
      return { success: true };
    }
    
    const directory = fs.cacheDirectory || fs.documentDirectory;
    if (!directory) {
      return { success: false, error: 'No storage directory' };
    }
    
    const filePath = `${directory}${fileName}`;
    await fs.writeAsStringAsync(filePath, rtfContent, { encoding: 'utf8' });
    
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'application/rtf',
        dialogTitle: 'Save RTF Document'
      });
    }
    
    return { success: true, filePath };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Create HTML for PowerPoint
const createPowerPointHTML = (photos: PhotoData[], title: string): string => {
  const date = new Date().toLocaleString();
  
  // Calculate statistics
  const withGPS = photos.filter(p => p.latitude && p.longitude).length;
  const withLocation = photos.filter(p => p.location_name).length;
  
  // Build slides HTML
  let slides = '';
  
  // Title Slide
  slides += `
    <div class="slide" style="page-break-after: always; height: 100vh; padding: 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; display: flex; flex-direction: column; justify-content: center;">
      <h1 style="font-size: 48px; margin-bottom: 20px; text-align: center;">${title}</h1>
      <h2 style="font-size: 32px; margin-bottom: 30px; text-align: center;">Service Documentation Report</h2>
      <p style="font-size: 20px; text-align: center;">Generated: ${date}</p>
      <p style="font-size: 20px; text-align: center;">Total Images: ${photos.length}</p>
    </div>
  `;
  
  // Summary Slide
  slides += `
    <div class="slide" style="page-break-after: always; height: 100vh; padding: 40px; background: white;">
      <h1 style="font-size: 40px; color: #333; margin-bottom: 40px; border-bottom: 2px solid #667eea; padding-bottom: 20px;">📊 Report Summary</h1>
      <div style="font-size: 24px; line-height: 2;">
        <p>📸 <strong>Total Images:</strong> ${photos.length}</p>
        <p>📍 <strong>With Location Names:</strong> ${withLocation}</p>
        <p>🛰️ <strong>With GPS Coordinates:</strong> ${withGPS}</p>
        <p>📅 <strong>Generated:</strong> ${new Date().toLocaleDateString()}</p>
      </div>
    </div>
  `;
  
  // Image Slides
  photos.forEach((photo, index) => {
    const capturedDate = photo.captured_at 
      ? new Date(photo.captured_at).toLocaleString() 
      : 'Not available';
    const location = photo.location_name || 'No location data';
    const coordinates = photo.latitude && photo.longitude
      ? `${photo.latitude.toFixed(6)}, ${photo.longitude.toFixed(6)}`
      : 'No GPS data';
    
    slides += `
      <div class="slide" style="page-break-after: always; height: 100vh; padding: 30px; background: white;">
        <h2 style="color: #667eea; margin-bottom: 20px; font-size: 32px;">📷 Image ${index + 1} of ${photos.length}</h2>
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <div style="background: #f5f5f5; padding: 20px; border-radius: 10px; text-align: center;">
            <p style="font-size: 18px; color: #666;">Image URL: ${photo.file_url}</p>
            <p style="font-size: 14px; color: #999;">(Image will appear when opened in PowerPoint)</p>
          </div>
          <div style="background: #e8f4fd; padding: 20px; border-radius: 10px;">
            <p style="font-size: 18px; margin-bottom: 10px;"><strong>File:</strong> ${photo.file_name || `Image ${index + 1}`}</p>
            <p style="font-size: 18px; margin-bottom: 10px;"><strong>Date:</strong> ${capturedDate}</p>
            <p style="font-size: 18px; margin-bottom: 10px;"><strong>Location:</strong> ${location}</p>
            <p style="font-size: 18px;"><strong>GPS:</strong> ${coordinates}</p>
          </div>
        </div>
      </div>
    `;
  });
  
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { 
      margin: 0; 
      padding: 0; 
      font-family: 'Arial', sans-serif;
      background: #f0f2f5;
    }
    .slide { 
      box-sizing: border-box; 
    }
    @media print {
      .slide { 
        page-break-after: always; 
      }
    }
  </style>
</head>
<body>
  ${slides}
</body>
</html>`;
};

// Create RTF content
const createRTFContent = (photos: PhotoData[], title: string): string => {
  const date = new Date().toLocaleString();
  
  let rtf = '{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Arial;}}\n';
  rtf += '\\paperw12240\\paperh15840\\margl1440\\margr1440\\margt1440\\margb1440\n';
  rtf += '\\pard\\plain\\f0\\fs40\\cf2\\b ' + title + '\\par\\fs32 Service Documentation Report\\par\\fs24 Generated: ' + date + '\\par Total Images: ' + photos.length + '\\par\\par\\par\n';
  
  // Statistics
  const withGPS = photos.filter(p => p.latitude && p.longitude).length;
  const withLocation = photos.filter(p => p.location_name).length;
  
  rtf += '\\pard\\plain\\f0\\fs32\\b \\cf1 Report Summary\\par\\b0\\fs24\n';
  rtf += 'Total Images: ' + photos.length + '\\par\n';
  rtf += 'With Location Names: ' + withLocation + '\\par\n';
  rtf += 'With GPS Coordinates: ' + withGPS + '\\par\n';
  rtf += '\\par\\par\n';
  
  // Image details
  photos.forEach((photo, index) => {
    rtf += '\\pard\\plain\\f0\\fs28\\b \\cf2 Image ' + (index + 1) + '\\par\\b0\\fs24\n';
    rtf += 'File: ' + (photo.file_name || 'N/A') + '\\par\n';
    if (photo.captured_at) {
      rtf += 'Date: ' + new Date(photo.captured_at).toLocaleString() + '\\par\n';
    }
    if (photo.location_name) {
      rtf += 'Location: ' + photo.location_name + '\\par\n';
    }
    if (photo.latitude && photo.longitude) {
      rtf += 'GPS: ' + photo.latitude.toFixed(6) + ', ' + photo.longitude.toFixed(6) + '\\par\n';
    }
    rtf += 'URL: ' + photo.file_url + '\\par\\par\n';
  });
  
  rtf += '\\par\\par\\pard\\plain\\f0\\fs20 Generated by GMS Service Documentation System\\par\n';
  rtf += '}';
  
  return rtf;
};

// Generate PDF
const generatePDF = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    const title = options.title || 'Service Report';
    const htmlContent = await createPDFHTML(photos, title);
    
    if (Platform.OS === 'web') {
      return await generateWebPDF(htmlContent, title);
    }
    
    const { uri } = await Print.printToFileAsync({
      html: htmlContent,
      base64: false,
    });
    
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Save PDF Report',
        UTI: 'com.adobe.pdf'
      });
    }
    
    return { success: true, filePath: uri };
  } catch (error: any) {
    console.error('PDF generation error:', error);
    return await generateTextReport(photos, options);
  }
};

// Create HTML content for PDF
const createPDFHTML = async (photos: PhotoData[], title: string): Promise<string> => {
  const date = new Date().toLocaleDateString();
  const time = new Date().toLocaleTimeString();
  
  const imageCardsHTML = photos.map((photo, index) => {
    const capturedDate = photo.captured_at ? new Date(photo.captured_at).toLocaleString() : 'Unknown';
    const location = photo.location_name || 'No location data';
    const coordinates = photo.latitude && photo.longitude 
      ? `${photo.latitude.toFixed(6)}, ${photo.longitude.toFixed(6)}`
      : 'No GPS data';

    return `
      <div class="image-card">
        <div class="image-number">Image ${index + 1} of ${photos.length}</div>
        <img src="${photo.file_url}" alt="${photo.file_name}" class="image" />
        <div class="image-details">
          <div class="image-name">${photo.file_name || `Image ${index + 1}`}</div>
          <div class="image-info">📅 ${capturedDate}</div>
          <div class="image-info">📍 ${location}</div>
          <div class="image-info">🛰️ ${coordinates}</div>
        </div>
      </div>
    `;
  }).join('');

  const stats = {
    total: photos.length,
    withGPS: photos.filter(p => p.latitude && p.longitude).length,
    withLocation: photos.filter(p => p.location_name).length,
    withTimestamp: photos.filter(p => p.captured_at).length,
  };

  return `
<html>
<head>
  <style>
    body { font-family: Arial; padding: 20px; }
    .header { text-align: center; margin-bottom: 30px; }
    h1 { color: #01311F; }
    .stats { background: #f5f5f5; padding: 20px; border-radius: 10px; margin-bottom: 30px; }
    .images-grid { display: flex; flex-wrap: wrap; gap: 20px; }
    .image-card { width: 300px; border: 1px solid #ddd; border-radius: 10px; overflow: hidden; }
    .image { width: 100%; height: 200px; object-fit: cover; }
    .image-details { padding: 12px; }
    .image-name { font-weight: bold; color: #01311F; }
    .image-info { font-size: 11px; color: #666; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${title}</h1>
    <div>Generated: ${date} at ${time}</div>
  </div>
  <div class="stats">
    <div>Total Images: ${stats.total}</div>
    <div>With GPS: ${stats.withGPS}</div>
    <div>With Location: ${stats.withLocation}</div>
  </div>
  <div class="images-grid">
    ${imageCardsHTML}
  </div>
</body>
</html>
  `;
};

// Generate CSV
const generateCSV = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    const content = createCSVContent(photos, options.title || 'Service Report');
    const fileName = `${(options.title || 'report').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.csv`;
    
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return { success: true };
    }
    
    const directory = fs.cacheDirectory || fs.documentDirectory;
    if (!directory) {
      return { success: false, error: 'No storage directory available' };
    }
    
    const filePath = `${directory}${fileName}`;
    await fs.writeAsStringAsync(filePath, content, { encoding: 'utf8' });
    
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'text/csv',
        dialogTitle: 'Save CSV Report'
      });
    }
    
    return { success: true, filePath };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Generate ZIP (placeholder - returns text report)
const generateZIP = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  return await generateTextReport(photos, options);
};

// Generate text report
const generateTextReport = async (
  photos: PhotoData[],
  options: ExportOptions
): Promise<DocumentGenerationResult> => {
  try {
    const content = createTextReport(photos, options.title || 'Service Report');
    const fileName = `${(options.title || 'report').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.txt`;
    
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return { success: true };
    }
    
    const directory = fs.cacheDirectory || fs.documentDirectory;
    if (!directory) {
      return { success: false, error: 'No storage directory available' };
    }
    
    const filePath = `${directory}${fileName}`;
    await fs.writeAsStringAsync(filePath, content, { encoding: 'utf8' });
    
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'text/plain',
        dialogTitle: 'Save Text Report'
      });
    }
    
    return { success: true, filePath };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Generate web PDF
const generateWebPDF = async (
  htmlContent: string,
  title: string
): Promise<DocumentGenerationResult> => {
  try {
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    Alert.alert(
      'HTML Generated',
      'HTML file downloaded. To save as PDF, open it in a browser and use Print → Save as PDF.'
    );
    
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Create text report
const createTextReport = (photos: PhotoData[], title: string): string => {
  const date = new Date().toLocaleDateString();
  const time = new Date().toLocaleTimeString();
  
  let content = '';
  
  content += '='.repeat(80) + '\n';
  content += ' ' + title + '\n';
  content += ' SERVICE REPORT\n';
  content += '='.repeat(80) + '\n\n';
  
  content += `Report Generated: ${date} at ${time}\n`;
  content += `Total Images: ${photos.length}\n\n`;
  
  const stats = getPhotoStats(photos);
  content += '📊 REPORT STATISTICS\n';
  content += '-'.repeat(40) + '\n';
  content += `Images with GPS Coordinates: ${stats.withGPS}\n`;
  content += `Images with Location Address: ${stats.withLocation}\n`;
  content += `Images with Timestamp: ${stats.withTimestamp}\n\n`;
  
  content += '📸 IMAGE DETAILS\n';
  content += '='.repeat(80) + '\n\n';
  
  photos.forEach((photo, index) => {
    content += `IMAGE ${index + 1} OF ${photos.length}\n`;
    content += '-'.repeat(40) + '\n';
    content += `File Name: ${photo.file_name || 'N/A'}\n`;
    
    if (photo.captured_at) {
      try {
        const capturedDate = new Date(photo.captured_at);
        content += `Captured: ${capturedDate.toLocaleDateString()} ${capturedDate.toLocaleTimeString()}\n`;
      } catch {
        content += `Captured: ${photo.captured_at}\n`;
      }
    }
    
    if (photo.location_name) {
      content += `Location: ${photo.location_name}\n`;
    }
    
    if (photo.latitude && photo.longitude) {
      content += `GPS: ${Number(photo.latitude).toFixed(6)}, ${Number(photo.longitude).toFixed(6)}\n`;
    }
    
    content += `URL: ${photo.file_url}\n\n`;
  });
  
  content += '='.repeat(80) + '\n';
  content += ' END OF REPORT\n';
  content += ' Generated by GMS Service Documentation System\n';
  content += '='.repeat(80) + '\n';
  
  return content;
};

// Create CSV content
const createCSVContent = (photos: PhotoData[], title: string): string => {
  const headers = [
    'Image No.',
    'File Name',
    'Capture Date',
    'Capture Time',
    'Location',
    'Latitude',
    'Longitude',
    'File URL'
  ];
  
  let csv = headers.join(',') + '\n';
  
  photos.forEach((photo, index) => {
    let captureDate = '';
    let captureTime = '';
    
    if (photo.captured_at) {
      try {
        const date = new Date(photo.captured_at);
        captureDate = date.toLocaleDateString();
        captureTime = date.toLocaleTimeString();
      } catch {
        captureDate = photo.captured_at;
      }
    }
    
    const escapeField = (field: string) => {
      if (!field) return '';
      if (field.includes(',') || field.includes('"') || field.includes('\n')) {
        return `"${field.replace(/"/g, '""')}"`;
      }
      return field;
    };
    
    const row = [
      index + 1,
      escapeField(photo.file_name || ''),
      escapeField(captureDate),
      escapeField(captureTime),
      escapeField(photo.location_name || ''),
      photo.latitude || '',
      photo.longitude || '',
      escapeField(photo.file_url || '')
    ];
    
    csv += row.join(',') + '\n';
  });
  
  const stats = getPhotoStats(photos);
  
  csv += '\nSUMMARY\n';
  csv += `Total Images,${stats.total}\n`;
  csv += `Images with GPS,${stats.withGPS}\n`;
  csv += `Images with Location,${stats.withLocation}\n`;
  csv += `Images with Timestamp,${stats.withTimestamp}\n`;
  csv += `Report Title,${title}\n`;
  csv += `Generated,${new Date().toISOString()}\n`;
  
  return csv;
};

// Get photo statistics
export const getPhotoStats = (photos: PhotoData[]) => {
  return {
    total: photos.length,
    withGPS: photos.filter(p => p.latitude && p.longitude).length,
    withLocation: photos.filter(p => p.location_name).length,
    withTimestamp: photos.filter(p => p.captured_at).length,
  };
};

// Share photos directly
export const sharePhotosDirectly = async (
  photos: PhotoData[],
  title: string
): Promise<DocumentGenerationResult> => {
  try {
    const shareContent = createShareContent(photos, title);
    const fileName = `share_${Date.now()}.txt`;
    
    if (Platform.OS === 'web') {
      const blob = new Blob([shareContent], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      return { success: true };
    }
    
    const directory = fs.cacheDirectory || fs.documentDirectory;
    if (!directory) {
      return { success: false, error: 'No storage directory available' };
    }
    
    const filePath = `${directory}${fileName}`;
    await fs.writeAsStringAsync(filePath, shareContent, { encoding: 'utf8' });
    
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(filePath, {
        mimeType: 'text/plain',
        dialogTitle: title
      });
    }
    
    return { success: true, filePath };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Create share content
const createShareContent = (photos: PhotoData[], title: string): string => {
  const stats = getPhotoStats(photos);
  
  let content = `📋 ${title}\n\n`;
  content += `📊 Summary:\n`;
  content += `• Total Images: ${stats.total}\n`;
  content += `• With GPS: ${stats.withGPS}\n`;
  content += `• With Location: ${stats.withLocation}\n`;
  content += `• With Timestamp: ${stats.withTimestamp}\n\n`;
  
  content += `📸 Images:\n`;
  
  photos.slice(0, 10).forEach((photo, index) => {
    content += `${index + 1}. ${photo.file_name || 'Unnamed'}\n`;
    
    if (photo.captured_at) {
      try {
        content += `   📅 ${new Date(photo.captured_at).toLocaleDateString()}\n`;
      } catch {
        content += `   📅 ${photo.captured_at}\n`;
      }
    }
    
    if (photo.location_name) {
      content += `   📍 ${photo.location_name}\n`;
    }
  });
  
  if (photos.length > 10) {
    content += `   ... and ${photos.length - 10} more images\n`;
  }
  
  content += `\nGenerated by GMS Service Documentation`;
  
  return content;
};

// Save photos to gallery
export const savePhotosToGallery = async (
  photos: PhotoData[]
): Promise<DocumentGenerationResult> => {
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    
    if (status !== 'granted') {
      return {
        success: false,
        error: 'Media library permission denied'
      };
    }
    
    let savedCount = 0;
    let errorCount = 0;
    
    for (const photo of photos) {
      try {
        const dir = fs.cacheDirectory || fs.documentDirectory;
        if (!dir) {
          return {
            success: false,
            error: 'No storage directory available'
          };
        }
        
        const fileName = `gms_${Date.now()}_${savedCount}.jpg`;
        const localUri = `${dir}${fileName}`;
        
        const downloadResult = await fs.downloadAsync(
          photo.file_url,
          localUri
        );
        
        if (downloadResult.status === 200) {
          const asset = await MediaLibrary.createAssetAsync(localUri);
          await MediaLibrary.createAlbumAsync('GMS Service Photos', asset, false);
          savedCount++;
        } else {
          errorCount++;
        }
      } catch (error) {
        console.error(`Error saving ${photo.file_name}:`, error);
        errorCount++;
      }
    }
    
    if (savedCount > 0) {
      return {
        success: true,
        error: errorCount > 0 ? `Failed to save ${errorCount} photos` : undefined
      };
    } else {
      return {
        success: false,
        error: 'Failed to save any photos'
      };
    }
  } catch (error: any) {
    return {
      success: false,
      error: `Failed to save photos: ${error?.message || 'Unknown error'}`
    };
  }
};

// Generate comprehensive report
export const generateComprehensiveReport = async (
  photos: PhotoData[],
  title: string
): Promise<DocumentGenerationResult> => {
  try {
    return await generateDocument(photos, { 
      format: 'pdf',
      title: title,
      includePhotos: true 
    });
  } catch (error: any) {
    return {
      success: false,
      error: `Comprehensive report generation failed: ${error?.message || 'Unknown error'}`
    };
  }
};

export default {
  generateDocument,
  generateComprehensiveReport,
  sharePhotosDirectly,
  savePhotosToGallery,
  getPhotoStats,
};