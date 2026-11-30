/**
 * Cover Layout & Coordinate System Manager (A4: 210mm x 297mm)
 *
 * Provides structured, draggable, resizable element definitions with normalized
 * millimeter coordinates to guarantee exact visual parity across screen sizes, zooms,
 * and DOCX exports.
 */

import { formatHijriYearDisplay } from './academicYear';

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

export function formatCoverPrefix(label, fallbackPrefix) {
  if (!label || !label.trim()) return fallbackPrefix;
  const t = label.trim();
  if (t === 'المادة / المقرر') return 'المادة : ';
  if (t === 'إعداد الطالب / الباحث') return 'إعداد الطالب : ';
  if (t === 'إشراف الدكتور / المشرف العلمي') return 'إشراف الدكتور : ';
  if (t.endsWith(':') || t.endsWith(' :')) {
    return t.endsWith(' ') ? t : `${t} `;
  }
  return `${t} : `;
}

/**
 * Creates the default academic cover layout elements with balanced millimeter coordinates.
 */
export function getDefaultCoverElements(coverData = {}) {
  const d = coverData || {};

  const subjectPrefix = d.subjectPrefix || formatCoverPrefix(d.subjectLabel, 'المادة : ');
  const studentPrefix = d.studentPrefix || formatCoverPrefix(d.studentLabel, 'إعداد الطالب : ');
  const supervisorPrefix = d.supervisorPrefix || formatCoverPrefix(d.supervisorLabel, 'إشراف الدكتور : ');

  return [
    {
      id: 'country',
      type: 'text',
      fieldKey: 'country',
      label: 'الدولة',
      content: d.country || '',
      x: 25,
      y: 26,
      width: 160,
      height: 9,
      fontSize: 20,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#0f172a',
      zIndex: 1
    },
    {
      id: 'university',
      type: 'text',
      fieldKey: 'university',
      label: 'الجامعة',
      content: d.university || '',
      x: 25,
      y: 37,
      width: 160,
      height: 9,
      fontSize: 20.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#0f172a',
      zIndex: 1
    },
    {
      id: 'logo',
      type: 'image',
      fieldKey: 'logoUrl',
      label: 'شعار الجامعة',
      source: d.logoUrl || '',
      x: 87.5, // Centered: (210 - 35) / 2
      y: 50,
      width: 35, // 35mm ~ 132px
      height: 35,
      aspectRatio: 1,
      zIndex: 2
    },
    {
      id: 'college',
      type: 'text',
      fieldKey: 'college',
      label: 'الكلية',
      content: d.college || '',
      x: 25,
      y: 92,
      width: 160,
      height: 9,
      fontSize: 20,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#0f172a',
      zIndex: 1
    },
    {
      id: 'subject',
      type: 'text',
      fieldKey: 'subject',
      label: d.subjectLabel || 'المادة',
      prefix: subjectPrefix,
      content: d.subject || '',
      x: 25,
      y: 103,
      width: 160,
      height: 9,
      fontSize: 19.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#1e293b',
      zIndex: 1
    },
    {
      id: 'title_badge',
      type: 'badge',
      fieldKey: 'title_badge',
      label: 'شارة العنوان (الشكل)',
      badgeColor: d.badgeColor || '#38761d',
      x: 35,
      y: 121,
      width: 140,
      height: 16,
      zIndex: 2
    },
    {
      id: 'title',
      type: 'text',
      fieldKey: 'title',
      label: 'عنوان البحث (النص)',
      content: d.title || '',
      x: 35,
      y: 121,
      width: 140,
      height: 16,
      fontSize: 20.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#ffffff',
      zIndex: 3
    },
    {
      id: 'studentName',
      type: 'text',
      fieldKey: 'studentName',
      label: d.studentLabel || 'اسم الطالب',
      prefix: studentPrefix,
      content: d.studentName || '',
      x: 25,
      y: 148,
      width: 160,
      height: 9,
      fontSize: 19.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#1e293b',
      zIndex: 1
    },
    {
      id: 'level',
      type: 'text',
      fieldKey: 'level',
      label: 'المستوى الدراسي',
      content: d.level || '',
      x: 25,
      y: 159,
      width: 160,
      height: 9,
      fontSize: 19,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#334155',
      zIndex: 1
    },
    {
      id: 'supervisor',
      type: 'text',
      fieldKey: 'supervisor',
      label: d.supervisorLabel || 'المشرف العلمي',
      prefix: supervisorPrefix,
      content: d.supervisor || '',
      x: 25,
      y: 177,
      width: 160,
      height: 9,
      fontSize: 19.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#1e293b',
      zIndex: 1
    },
    {
      id: 'semester',
      type: 'text',
      fieldKey: 'semester',
      label: 'الفصل الدراسي',
      content: d.semester || '',
      x: 25,
      y: 195,
      width: 160,
      height: 9,
      fontSize: 18.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#334155',
      zIndex: 1
    },
    {
      id: 'academicYearLabel',
      type: 'static-text',
      label: 'تسمية العام الدراسي',
      content: 'العام الدراسي',
      x: 25,
      y: 213,
      width: 160,
      height: 8,
      fontSize: 18.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#1e293b',
      zIndex: 1
    },
    {
      id: 'academicYear',
      type: 'text',
      fieldKey: 'academicYear',
      label: 'العام الهجري',
      content: formatHijriYearDisplay(d.academicYear) || '',
      x: 25,
      y: 223,
      width: 160,
      height: 8,
      fontSize: 18.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#334155',
      zIndex: 1
    },
    {
      id: 'gregorianLabel',
      type: 'static-text',
      label: 'تسمية الموافق',
      content: 'الموافق',
      x: 25,
      y: 233,
      width: 160,
      height: 8,
      fontSize: 17.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#1e293b',
      zIndex: 1
    },
    {
      id: 'gregorianYear',
      type: 'text',
      fieldKey: 'gregorianYear',
      label: 'العام الميلادي',
      content: d.gregorianYear || '',
      x: 25,
      y: 243,
      width: 160,
      height: 8,
      fontSize: 18.5,
      fontWeight: 'bold',
      textAlign: 'center',
      color: '#334155',
      zIndex: 1
    }
  ];
}

/**
 * Returns a complete normalized CoverLayout object
 */
export function buildDefaultCoverLayout(coverData = {}) {
  return {
    pageWidth: A4_WIDTH_MM,
    pageHeight: A4_HEIGHT_MM,
    elements: getDefaultCoverElements(coverData)
  };
}

/**
 * Merges updated form data into an existing coverLayout, updating text content / colors
 * while preserving custom positions, sizes, and zIndex.
 */
export function mergeCoverDataWithLayout(existingLayout, coverData = {}) {
  const defaultEls = getDefaultCoverElements(coverData);
  if (!existingLayout || !Array.isArray(existingLayout.elements) || existingLayout.elements.length === 0) {
    return {
      pageWidth: A4_WIDTH_MM,
      pageHeight: A4_HEIGHT_MM,
      elements: defaultEls
    };
  }

  const mergedElements = defaultEls.map((defaultEl) => {
    let customEl = existingLayout.elements.find((e) => e.id === defaultEl.id);
    if (!customEl && defaultEl.id === 'title_badge') {
      const oldTitle = existingLayout.elements.find((e) => e.id === 'title');
      if (oldTitle) {
        customEl = {
          ...oldTitle,
          id: 'title_badge',
          type: 'badge',
          badgeColor: oldTitle.badgeColor || coverData.badgeColor || '#38761d'
        };
      }
    }
    if (!customEl) return defaultEl;

    return {
      ...defaultEl,
      ...customEl,
      id: defaultEl.id,
      type: defaultEl.type,
      prefix: defaultEl.prefix,   // Keep latest computed prefix
      label: defaultEl.label,     // Keep latest custom label
      content: defaultEl.content, // Keep latest typed text from form
      source: defaultEl.source,   // Keep latest logoUrl
      badgeColor: defaultEl.badgeColor || customEl.badgeColor, // Keep latest badgeColor
      color: defaultEl.id === 'title' ? (customEl.color || '#ffffff') : (customEl.color || defaultEl.color)
    };
  });

  return {
    pageWidth: existingLayout.pageWidth || A4_WIDTH_MM,
    pageHeight: existingLayout.pageHeight || A4_HEIGHT_MM,
    elements: mergedElements
  };
}
