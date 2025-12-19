import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Dataset, Statistics } from '../types';

interface ExportOptions {
  title?: string;
  filename?: string;
  orientation?: 'portrait' | 'landscape';
}

export class PDFExporter {
  static async exportElementToPDF(
    element: HTMLElement,
    options: ExportOptions = {}
  ): Promise<void> {
    const {
      title = 'Export PDF',
      filename = `export-${new Date().toISOString().split('T')[0]}.pdf`,
      orientation = 'portrait'
    } = options;

    try {
      // Capture l'élément HTML en canvas
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
      });

      // Dimensions
      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      // Créer le PDF
      const pdf = new jsPDF({
        orientation: imgHeight > imgWidth ? 'portrait' : 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      // Ajouter l'en-tête
      pdf.setFontSize(16);
      pdf.text(title, 105, 15, { align: 'center' });
      
      // Ajouter la date
      pdf.setFontSize(10);
      pdf.text(`Exporté le: ${new Date().toLocaleDateString('fr-FR')}`, 105, 22, { align: 'center' });
      
      // Ajouter l'image
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 10, 30, imgWidth - 20, imgHeight - 20);
      
      // Sauvegarder
      pdf.save(filename);
      
    } catch (error) {
      console.error('Erreur lors de l\'export PDF:', error);
      throw error;
    }
  }

  static async exportDatasetToPDF(dataset: Dataset): Promise<void> {
    const pdf = new jsPDF();
    
    // En-tête
    pdf.setFontSize(18);
    pdf.text('Fiche Dataset', 105, 20, { align: 'center' });
    
    pdf.setFontSize(12);
    pdf.text(`ID: ${dataset.id}`, 20, 40);
    pdf.text(`Titre: ${dataset.title}`, 20, 50);
    
    if (dataset.description) {
      const descriptionLines = pdf.splitTextToSize(
        `Description: ${dataset.description}`, 
        170
      );
      pdf.text(descriptionLines, 20, 60);
    }
    
    pdf.text(`Source: ${dataset.source_name}`, 20, 90);
    pdf.text(`Organisation: ${dataset.organization || 'Non spécifiée'}`, 20, 100);
    pdf.text(`Nombre de ressources: ${dataset.num_resources}`, 20, 110);
    pdf.text(`Date de récolte: ${new Date(dataset.harvested_at).toLocaleDateString('fr-FR')}`, 20, 120);
    
    // Tags
if (dataset.tags && Array.isArray(dataset.tags)) {
  pdf.text(`Tags: ${dataset.tags.join(', ')}`, 20, 130);
} else if (dataset.tags) {
  pdf.text(`Tags: Format complexe (${dataset.num_tags} tags)`, 20, 130);
} else {
  pdf.text(`Tags: Aucun`, 20, 130);
}
    
    // Pied de page
    pdf.setFontSize(10);
    pdf.text(
      `Exporté depuis OGSL Platform - ${new Date().toLocaleDateString('fr-FR')}`, 
      105, 
      280, 
      { align: 'center' }
    );
    
    pdf.save(`dataset-${dataset.id}-${dataset.name}.pdf`);
  }

  static async exportStatisticsToPDF(statistics: Statistics): Promise<void> {
    const pdf = new jsPDF();
    
    // Titre
    pdf.setFontSize(18);
    pdf.text('Rapport Statistiques OGSL', 105, 20, { align: 'center' });
    pdf.setFontSize(12);
    pdf.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, 105, 30, { align: 'center' });
    
    let yPosition = 50;
    
    // Statistiques générales
    pdf.setFontSize(14);
    pdf.text('Statistiques Générales', 20, yPosition);
    yPosition += 10;
    
    pdf.setFontSize(12);
    pdf.text(`Total datasets: ${statistics.total_datasets}`, 30, yPosition);
    yPosition += 8;
    pdf.text(`Total ressources: ${statistics.total_resources}`, 30, yPosition);
    yPosition += 8;
    pdf.text(`Moissonnages récents (7 jours): ${statistics.recent_harvests}`, 30, yPosition);
    yPosition += 15;
    
    // Datasets par source
    if (statistics.datasets_by_source && Object.keys(statistics.datasets_by_source).length > 0) {
      pdf.setFontSize(14);
      pdf.text('Datasets par Source', 20, yPosition);
      yPosition += 10;
      
      pdf.setFontSize(12);
      Object.entries(statistics.datasets_by_source).forEach(([source, count]) => {
        if (yPosition > 270) {
          pdf.addPage();
          yPosition = 20;
        }
        pdf.text(`${source}: ${count} datasets`, 30, yPosition);
        yPosition += 8;
      });
      yPosition += 10;
    }
    
    // Top tags
    if (statistics.top_tags && statistics.top_tags.length > 0) {
      pdf.setFontSize(14);
      pdf.text('Tags les plus Populaires', 20, yPosition);
      yPosition += 10;
      
      pdf.setFontSize(12);
      statistics.top_tags.forEach((tag, index) => {
        if (yPosition > 270) {
          pdf.addPage();
          yPosition = 20;
        }
        pdf.text(`${index + 1}. ${tag.tag}: ${tag.count} occurrences`, 30, yPosition);
        yPosition += 8;
      });
    }
    
    pdf.save(`statistiques-ogsl-${new Date().toISOString().split('T')[0]}.pdf`);
  }
}