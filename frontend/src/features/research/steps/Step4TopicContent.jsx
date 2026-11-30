import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Trash2,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Clock,
  BookOpen,
  Undo2,
  Redo2,
  Bold
} from 'lucide-react';
import A4Page from '../../../components/common/A4Page';
import A4ScaleWrapper from '../../../components/common/A4ScaleWrapper';
import api from '../../../services/api';
import { paginateTopicContent } from '../../../utils/paginationHelper';
import {
  detectAcademicLevel,
  normalizeToSemanticTree,
  ACADEMIC_LEVELS,
  getArabicOrdinal,
  getArabicMataleebCountPhrase,
  stripAcademicPrefix
} from '../../../utils/academicHierarchy';
import useEditorHistory from '../../../hooks/useEditorHistory';

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toArabicIndicDigits = (num) => {
  if (num === null || num === undefined) return '';
  return String(num).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[parseInt(d, 10)]);
};

const removeFootnoteMarker = (text, marker) => {
  if (!text || !marker) return text;
  const escaped = marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Remove only the marker. Whitespace and line breaks belong to the user's
  // paragraph and must survive a footnote deletion unchanged.
  return text.replace(new RegExp(escaped), '');
};

const replaceFirstFootnoteMarker = (text, marker, replacement) => {
  if (!text || !marker) return text;
  const escaped = marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(escaped), replacement);
};

const Step4TopicContent = ({
  research,
  onSave,
  onNext,
  onPrev,
  onRegisterShamelaHandler,
  onOpenShamela
}) => {
  // Normalize research structure into hierarchical Mabhath groups
  const mabhathGroups = useMemo(() => {
    const rawStructure = research?.structure?.tree?.length
      ? research.structure.tree
      : research?.structure?.detectedMataleeb?.length
      ? research.structure.detectedMataleeb
      : research?.topics || [];

    const tree = normalizeToSemanticTree(rawStructure);
    const existingTopics = Array.isArray(research?.topics) ? research.topics : [];
    const existingMap = new Map();

    existingTopics.forEach((t) => {
      if (!t) return;
      if (t.structureNodeId) existingMap.set(String(t.structureNodeId), t);
      if (t.topicId) existingMap.set(String(t.topicId), t);
      if (t.id) existingMap.set(String(t.id), t);
      if (t._id) existingMap.set(String(t._id), t);
    });

    const hasMabhath = tree.some((n) => n.type === ACADEMIC_LEVELS.MABHATH);

    if (hasMabhath) {
      return tree.map((mb, mbIdx) => {
        const mbOrdinal = getArabicOrdinal(mb.order || mbIdx + 1);
        const cleanMbTitle = stripAcademicPrefix(mb.title) || mb.title;
        const mbLabel = `المبحث ${mbOrdinal}`;
        const mbFormatted = cleanMbTitle && cleanMbTitle !== mbLabel ? `${mbLabel}: ${cleanMbTitle}` : `${mbLabel}:`;
        const mbId = String(mb.id || `mabhath-${mbIdx + 1}`);

        const existingMb =
          existingMap.get(mbId) ||
          existingTopics.find(
            (t) =>
              t.structureNodeId === mbId ||
              t.topicId === mbId ||
              (t.nodeType === ACADEMIC_LEVELS.MABHATH && t.mabhathOrder === (mbIdx + 1))
          );

        const mataleebCount = (mb.children || []).length;
        const defaultIntro = getArabicMataleebCountPhrase(mataleebCount);

        const rawIntro =
          (existingMb?.introPhrase !== undefined && existingMb?.introPhrase !== null && existingMb.introPhrase !== '')
            ? existingMb.introPhrase
            : (mb.introPhrase !== undefined && mb.introPhrase !== null && mb.introPhrase !== '')
            ? mb.introPhrase
            : (existingMb?.description !== undefined && existingMb?.description !== null && existingMb.description !== '')
            ? existingMb.description
            : (mb.description !== undefined && mb.description !== null && mb.description !== '')
            ? mb.description
            : defaultIntro;

        // Researcher-controlled editable introPhrase: preserve researcher's wording verbatim
        const introPhrase = (rawIntro !== undefined && rawIntro !== null && rawIntro !== '') ? rawIntro : defaultIntro;

        const mbRawContent = existingMb?.rawContent || mb.rawContent || mb.content || '';
        const mbFootnotes = (existingMb?.footnotes || mb.footnotes || []).map((fn, idx) => ({
          footnoteId: fn.footnoteId || fn.id || `fn-${mbId}-${idx + 1}`,
          number: fn.number || idx + 1,
          marker: fn.marker || `(${fn.number || idx + 1})`,
          text: fn.text || ''
        }));

        const matlabs = (mb.children || []).map((mt, mtIdx) => {
          const mtOrdinal = getArabicOrdinal(mt.order || mtIdx + 1);
          const cleanMtTitle = stripAcademicPrefix(mt.title) || mt.title;
          const mtLabel = `المطلب ${mtOrdinal}:`;
          const mtFormatted = cleanMtTitle && cleanMtTitle !== mtLabel ? `${mtLabel} ${cleanMtTitle}` : mtLabel;

          // Strictly unique composite ID for this Matlab under this specific Mabhath
          const rawMtId = String(mt.id || `matlab-${mtIdx + 1}`);
          const mtId = rawMtId.includes(String(mbId)) ? rawMtId : `${mbId}-${rawMtId}`;

          const existingMt =
            existingTopics.find(
              (t) =>
                t &&
                (t.structureNodeId === mtId || t.topicId === mtId) &&
                (!t.mabhathId || String(t.mabhathId) === String(mbId))
            ) ||
            existingTopics.find(
              (t) =>
                t &&
                t.nodeType === ACADEMIC_LEVELS.MATALAB &&
                String(t.mabhathId) === String(mbId) &&
                (t.matlabOrder === (mtIdx + 1) || t.order === (mtIdx + 1))
            ) ||
            existingMap.get(`${mbId}-${rawMtId}`) ||
            (existingMap.get(rawMtId)?.mabhathId === mbId ? existingMap.get(rawMtId) : null);

          // Confirmed branches strictly from Step 2 / Step 3 confirmed structure
          const branches = (mt.children || mt.branches || existingMt?.branches || []).map((b, bIdx) => {
            const bOrdinal = getArabicOrdinal(b.order || bIdx + 1);
            const cleanBTitle = stripAcademicPrefix(b.title) || b.title;
            const bId = String(b.id || `branch-${mtId}-${bIdx + 1}`);
            const bTitle = cleanBTitle && !cleanBTitle.startsWith('الفرع')
              ? `الفرع ${bOrdinal}: ${cleanBTitle}`
              : cleanBTitle || `الفرع ${bOrdinal}`;

            return {
              id: bId,
              structureNodeId: bId,
              topicId: bId,
              type: ACADEMIC_LEVELS.BRANCH,
              nodeType: ACADEMIC_LEVELS.BRANCH,
              title: bTitle,
              rawTitle: cleanBTitle,
              h1Title: bTitle,
              order: bIdx + 1,
              parentId: mtId
            };
          });

          const mtRawContent = existingMt?.rawContent || mt.rawContent || mt.content || '';
          const mtFootnotes = (existingMt?.footnotes || mt.footnotes || []).map((fn, idx) => ({
            footnoteId: fn.footnoteId || fn.id || `fn-${mtId}-${idx + 1}`,
            number: fn.number || idx + 1,
            marker: fn.marker || `(${fn.number || idx + 1})`,
            text: fn.text || ''
          }));

          return {
            id: mtId,
            structureNodeId: mtId,
            topicId: mtId,
            nodeType: ACADEMIC_LEVELS.MATALAB,
            order: mtIdx + 1,
            title: cleanMtTitle || mtLabel,
            h1Title: mtFormatted,
            label: mtLabel,
            mabhathId: mbId,
            mabhathTitle: mbFormatted,
            rawContent: mtRawContent,
            footnotes: mtFootnotes,
            branches
          };
        });

        return {
          id: mbId,
          structureNodeId: mbId,
          topicId: mbId,
          nodeType: ACADEMIC_LEVELS.MABHATH,
          order: mbIdx + 1,
          title: cleanMbTitle || mbLabel,
          mabhathLabel: mbLabel,
          h1Title: mbFormatted,
          introPhrase,
          rawContent: mbRawContent,
          footnotes: mbFootnotes,
          matlabs
        };
      });
    }

    // Direct Matlabs (Case B: No Mabhath)
    const singleGroupMatlabs = tree.map((mt, mtIdx) => {
      const mtOrdinal = getArabicOrdinal(mt.order || mtIdx + 1);
      const cleanMtTitle = stripAcademicPrefix(mt.title) || mt.title;
      const mtLabel = `المطلب ${mtOrdinal}:`;
      const mtFormatted = cleanMtTitle && cleanMtTitle !== mtLabel ? `${mtLabel} ${cleanMtTitle}` : mtLabel;
      const mtId = String(mt.id || `matlab-${mtIdx + 1}`);
      const existingMt = existingMap.get(mtId) || existingTopics[mtIdx];

      // Confirmed branches strictly from Step 2 / Step 3
      const branches = (mt.children || mt.branches || existingMt?.branches || []).map((b, bIdx) => {
        const bOrdinal = getArabicOrdinal(b.order || bIdx + 1);
        const cleanBTitle = stripAcademicPrefix(b.title) || b.title;
        const bId = String(b.id || `branch-${mtId}-${bIdx + 1}`);
        const bTitle = cleanBTitle && !cleanBTitle.startsWith('الفرع')
          ? `الفرع ${bOrdinal}: ${cleanBTitle}`
          : cleanBTitle || `الفرع ${bOrdinal}`;

        return {
          id: bId,
          structureNodeId: bId,
          topicId: bId,
          type: ACADEMIC_LEVELS.BRANCH,
          nodeType: ACADEMIC_LEVELS.BRANCH,
          title: bTitle,
          rawTitle: cleanBTitle,
          h1Title: bTitle,
          order: bIdx + 1,
          parentId: mtId
        };
      });

      return {
        id: mtId,
        structureNodeId: mtId,
        topicId: mtId,
        nodeType: ACADEMIC_LEVELS.MATALAB,
        order: mtIdx + 1,
        title: cleanMtTitle || mtLabel,
        h1Title: mtFormatted,
        label: mtLabel,
        mabhathId: null,
        rawContent: existingMt?.rawContent || mt.rawContent || mt.content || '',
        footnotes: (existingMt?.footnotes || mt.footnotes || []).map((fn, idx) => ({
          footnoteId: fn.footnoteId || fn.id || `fn-${mtId}-${idx + 1}`,
          number: fn.number || idx + 1,
          marker: fn.marker || `(${fn.number || idx + 1})`,
          text: fn.text || ''
        })),
        branches
      };
    });

    return [
      {
        id: 'default-mabhath',
        structureNodeId: 'default-mabhath',
        nodeType: ACADEMIC_LEVELS.MATALAB,
        h1Title: '',
        introPhrase: '',
        rawContent: '',
        footnotes: [],
        matlabs: singleGroupMatlabs
      }
    ];
  }, [research]);

  // Current Mabhath index
  const [currentMabhathIndex, setCurrentMabhathIndex] = useState(0);
  const safeMabhathIndex = Math.min(currentMabhathIndex, Math.max(0, mabhathGroups.length - 1));
  const currentMabhath = mabhathGroups[safeMabhathIndex] || mabhathGroups[0];

  // Active Matlab selection within current Mabhath
  const [activeMatlabIndex, setActiveMatlabIndex] = useState(0);

  // Current active Matlab
  const safeMatlabIdx = Math.min(activeMatlabIndex, Math.max(0, (currentMabhath?.matlabs || []).length - 1));
  const currentMatlab = (currentMabhath?.matlabs || [])[safeMatlabIdx] || currentMabhath?.matlabs?.[0];

  // Active section node is always the current Matlab
  const activeSectionNode = currentMatlab;

  // Fully editable "وفيه مطلبان" intro phrase state
  const [introPhrase, setIntroPhrase] = useState(currentMabhath?.introPhrase || '');

  // Active section editing content state
  const [content, setContent] = useState('');
  const [footnotes, setFootnotes] = useState([]);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'unsaved' | 'error'

  // Notification / feedback when clicking branch insertion
  const [branchNotice, setBranchNotice] = useState('');

  // Expose live step context for the AI Assistant Chatbot
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__CURRENT_RESEARCH_STEP_CONTEXT__ = {
        mabhath: currentMabhath?.h1Title || currentMabhath?.title || '',
        matlab: currentMatlab?.h1Title || currentMatlab?.title || '',
        branch: ''
      };
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.__CURRENT_RESEARCH_STEP_CONTEXT__ = null;
      }
    };
  }, [currentMabhath, currentMatlab]);
  const [showBranchMenu, setShowBranchMenu] = useState(false);

  const textareaRef = useRef(null);
  const cursorRef = useRef({ start: 0, end: 0 });
  const autoSaveTimerRef = useRef(null);
  const latestContentRef = useRef('');
  const latestFootnotesRef = useRef([]);
  const introPhraseRef = useRef(currentMabhath?.introPhrase || '');
  const activeSectionIdRef = useRef(null);
  const activeSectionNodeRef = useRef(activeSectionNode);
  activeSectionNodeRef.current = activeSectionNode;
  const currentMabhathRef = useRef(currentMabhath);
  currentMabhathRef.current = currentMabhath;
  const researchIdRef = useRef(research?._id || research?.id);
  researchIdRef.current = research?._id || research?.id;

  // On unmount (e.g. stepping to Step 3 or Step 5), immediately flush active section
  useEffect(() => {
    return () => {
      if (activeSectionNodeRef.current?.id && latestContentRef.current !== undefined) {
        const curId = activeSectionNodeRef.current.id;
        const textToSave = latestContentRef.current;
        const fnsToSave = latestFootnotesRef.current;
        const nodeType = activeSectionNodeRef.current.nodeType;
        const nodeTitle = activeSectionNodeRef.current.h1Title;
        const mb = currentMabhathRef.current;
        const mtOrder = activeSectionNodeRef.current.order;

        try {
          localStorage.setItem(
            `rese_sec_${researchIdRef.current || 'draft'}_${curId}`,
            JSON.stringify({
              id: curId,
              nodeType,
              h1Title: nodeTitle,
              rawContent: textToSave,
              footnotes: fnsToSave,
              isDirty: false
            })
          );
        } catch (e) {}

        if (researchIdRef.current && researchIdRef.current !== 'draft' && researchIdRef.current !== 'new') {
          api.post(`/researches/${researchIdRef.current}/topics/${curId}`, {
            structureNodeId: curId,
            topicId: curId,
            h1Title: nodeTitle,
            rawContent: textToSave,
            introPhrase: introPhraseRef.current,
            nodeType,
            status: textToSave.trim().length > 20 ? 'complete' : 'in_progress',
            footnotes: fnsToSave,
            mabhathId: mb?.id || null,
            mabhathTitle: mb?.h1Title || mb?.title || null,
            mabhathOrder: mb?.order || null,
            matlabOrder: mtOrder || null
          }).catch(() => {});
        }
      }
    };
  }, []);

  // Persistent in-memory store for every section keyed by stable ID:
  // sectionStoreRef.current[nodeId] = { rawContent, footnotes, introPhrase, isDirty }
  const sectionStoreRef = useRef({});

  // Helper to load server-backed section data and preserve unsaved edits while
  // the user switches between stable structure node IDs.
  const getSectionData = useCallback((nodeId, fallbackNode) => {
    if (!nodeId) return { rawContent: '', footnotes: [], introPhrase: '' };

    if (sectionStoreRef.current[nodeId]) {
      return sectionStoreRef.current[nodeId];
    }

    // Fallback to topic / node data strictly scoped to Mabhath
    const targetMbId = fallbackNode?.mabhathId;
    const topic = (research?.topics || []).find(
      (t) =>
        (t.structureNodeId === nodeId || t.topicId === nodeId || t.id === nodeId) &&
        (!targetMbId || !t.mabhathId || String(t.mabhathId) === String(targetMbId))
    );
    const data = {
      rawContent: topic?.rawContent !== undefined ? topic.rawContent : (fallbackNode?.rawContent || ''),
      footnotes: topic?.footnotes || fallbackNode?.footnotes || [],
      introPhrase: topic?.introPhrase || fallbackNode?.introPhrase || ''
    };
    sectionStoreRef.current[nodeId] = data;
    return data;
  }, [research?._id, research?.topics]);

  // Synchronize sectionStoreRef with incoming research props without overwriting uncommitted edits
  useEffect(() => {
    mabhathGroups.forEach((mb) => {
      if (mb?.id) {
        const existingMb = sectionStoreRef.current[mb.id];
        if (!existingMb) {
          sectionStoreRef.current[mb.id] = {
            id: mb.id,
            nodeType: ACADEMIC_LEVELS.MABHATH,
            h1Title: mb.h1Title,
            rawContent: mb.rawContent || '',
            footnotes: mb.footnotes || [],
            introPhrase: mb.introPhrase || '',
            isDirty: false
          };
        } else if (!existingMb.isDirty) {
          if (mb.introPhrase && !existingMb.introPhrase) existingMb.introPhrase = mb.introPhrase;
        }
      }

      (mb.matlabs || []).forEach((mt) => {
        if (!mt?.id) return;
        const existing = sectionStoreRef.current[mt.id];
        if (!existing) {
          sectionStoreRef.current[mt.id] = {
            id: mt.id,
            nodeType: ACADEMIC_LEVELS.MATALAB,
            h1Title: mt.h1Title,
            rawContent: mt.rawContent || '',
            footnotes: mt.footnotes || [],
            isDirty: false
          };
        } else if (!existing.isDirty) {
          if (mt.rawContent && !existing.rawContent) existing.rawContent = mt.rawContent;
          if (mt.footnotes?.length && !existing.footnotes?.length) existing.footnotes = mt.footnotes;
        }
      });
    });
  }, [mabhathGroups, research?._id]);

  // Dedicated Auto-Save execution to server
  const executeSave = useCallback(
    async (
      nodeId,
      nodeTitle,
      textVal,
      fnsVal,
      nodeType,
      introVal = '',
      mbId = currentMabhath?.id,
      mbTitle = currentMabhath?.h1Title || currentMabhath?.title,
      mbOrder = currentMabhath?.order,
      mtOrder = activeSectionNode?.order
    ) => {
      if (!nodeId) return;
      setSaveStatus('saving');
      try {
        let currentResearchId = research?._id || research?.id;
        if (!currentResearchId || currentResearchId === 'new' || currentResearchId === 'draft') {
          const saved = await onSave?.({ currentStep: 4 });
          currentResearchId = saved?._id || saved?.id || research?._id || research?.id;
        }
        if (!currentResearchId || currentResearchId === 'new' || currentResearchId === 'draft') {
          setSaveStatus('saved');
          return;
        }
        const blocks = [{ type: nodeType, text: nodeTitle }];
        if (introVal && nodeType === ACADEMIC_LEVELS.MABHATH) {
          blocks.push({ type: 'subheading', text: introVal });
        }

        // Parse paragraphs and embedded branch headings
        if (textVal && textVal.trim()) {
          const lines = textVal.split('\n');
          let currentP = [];

          const flushP = () => {
            if (currentP.length > 0) {
              const pText = currentP.join('\n').trim();
              if (pText) {
                blocks.push({ type: 'paragraph', text: pText });
              }
              currentP = [];
            }
          };

          lines.forEach((line) => {
            const lineTrim = line.trim();
            if (!lineTrim) {
              flushP();
              return;
            }

            const level = detectAcademicLevel(lineTrim);
            if (level === ACADEMIC_LEVELS.BRANCH) {
              flushP();
              const matched = (currentMatlab?.branches || []).find((b) =>
                lineTrim.startsWith(b.title) || b.title.startsWith(lineTrim) || lineTrim.includes(b.rawTitle || '')
              );
              blocks.push({
                type: ACADEMIC_LEVELS.BRANCH,
                text: lineTrim,
                structureNodeId: matched?.id || undefined
              });
            } else {
              currentP.push(line);
            }
          });

          flushP();
        }

        const payload = {
          structureNodeId: nodeId,
          topicId: nodeId,
          h1Title: nodeTitle,
          rawContent: textVal,
          introPhrase: introVal,
          blocks,
          footnotes: fnsVal,
          nodeType,
          status: textVal.trim().length > 20 ? 'complete' : 'in_progress',
          branches: currentMatlab?.branches || [],
          mabhathId: mbId || null,
          mabhathTitle: mbTitle || null,
          mabhathOrder: mbOrder || null,
          matlabOrder: mtOrder || null
        };

        const res = await api.post(`/researches/${currentResearchId}/topics/${nodeId}`, payload);

        if (res.data?.success && res.data.data?.research && onSave) {
          await onSave(res.data.data.research);
        }
        setSaveStatus('saved');
      } catch (err) {
        console.error('Error auto-saving section:', err);
        setSaveStatus('error');
      }
    },
    [research?._id, currentMatlab, currentMabhath, activeSectionNode, onSave]
  );

  // Check if research structure uses Mabhath level (Case 1) or directly Mataleeb (Case 2)
  const hasMabhath = useMemo(() => {
    return mabhathGroups.some((g) => g.id !== 'default-mabhath');
  }, [mabhathGroups]);

  // Debounced auto-save trigger for editor content
  const triggerDebouncedAutoSave = useCallback(
    (newText, newFns) => {
      if (!activeSectionNode?.id) return;
      setSaveStatus('unsaved');
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        executeSave(
          activeSectionNode.id,
          activeSectionNode.h1Title,
          newText !== undefined ? newText : latestContentRef.current,
          newFns !== undefined ? newFns : latestFootnotesRef.current,
          activeSectionNode.nodeType,
          introPhraseRef.current
        );
      }, 750);
    },
    [activeSectionNode, executeSave]
  );

  const applyContentUpdate = useCallback(
    (val) => {
      setContent(val);
      latestContentRef.current = val;
      if (activeSectionNode?.id) {
        const curId = activeSectionNode.id;
        sectionStoreRef.current[curId] = {
          ...(sectionStoreRef.current[curId] || {}),
          id: curId,
          nodeType: activeSectionNode.nodeType,
          h1Title: activeSectionNode.h1Title,
          rawContent: val,
          footnotes: latestFootnotesRef.current,
          isDirty: true
        };
        try {
          localStorage.setItem(
            `rese_sec_${research?._id || 'draft'}_${curId}`,
            JSON.stringify(sectionStoreRef.current[curId])
          );
        } catch (e) {}
      }
      triggerDebouncedAutoSave(val, footnotes);
    },
    [activeSectionNode, footnotes, research?._id, triggerDebouncedAutoSave]
  );

  const {
    canUndo,
    canRedo,
    undo,
    redo,
    handleBold,
    handleContentChange: handleHistoryContentChange,
    handleKeyDown: handleEditorKeyDown,
    pushImmediateChange,
    resetHistory,
    initSection
  } = useEditorHistory({
    initialValue: content,
    onValueChange: applyContentUpdate,
    textareaRef,
    sectionKey: activeSectionNode?.id || 'default'
  });

  // Load active section content into editor strictly when switching to a different section
  useEffect(() => {
    if (!activeSectionNode?.id) return;
    const nodeId = activeSectionNode.id;
    if (activeSectionIdRef.current === nodeId) {
      // Already editing this section; preserve active editor state, unsaved changes, and undo/redo stack
      return;
    }
    activeSectionIdRef.current = nodeId;

    const stored = getSectionData(nodeId, activeSectionNode);
    const initialText = stored.rawContent !== undefined ? stored.rawContent : (activeSectionNode.rawContent || '');
    const initialFns = (stored.footnotes || activeSectionNode.footnotes || []).map((fn, idx) => ({
      footnoteId: fn.footnoteId || fn.id || `fn-${nodeId}-${idx + 1}`,
      number: fn.number || idx + 1,
      marker: fn.marker || `(${idx + 1})`,
      text: fn.text || ''
    }));

    const curIntro =
      sectionStoreRef.current[currentMabhath?.id]?.introPhrase !== undefined
        ? sectionStoreRef.current[currentMabhath?.id].introPhrase
        : (currentMabhath?.introPhrase || '');

    setContent(initialText);
    latestContentRef.current = initialText;
    setFootnotes(initialFns);
    latestFootnotesRef.current = initialFns;
    setIntroPhrase(curIntro);
    introPhraseRef.current = curIntro;
    setSaveStatus('saved');
    setShowBranchMenu(false);
    setBranchNotice('');
    initSection(initialText, nodeId);
  }, [activeSectionNode?.id, currentMabhath?.id, currentMabhath?.introPhrase, getSectionData, initSection]);

  // Handle editable "وفيه مطلبان" intro phrase change & auto-save
  const handleIntroPhraseChange = (val) => {
    setIntroPhrase(val);
    introPhraseRef.current = val;
    if (currentMabhath?.id) {
      sectionStoreRef.current[currentMabhath.id] = {
        ...(sectionStoreRef.current[currentMabhath.id] || {}),
        introPhrase: val,
        isDirty: true
      };
      try {
        localStorage.setItem(
          `rese_sec_${research?._id || 'draft'}_${currentMabhath.id}`,
          JSON.stringify(sectionStoreRef.current[currentMabhath.id])
        );
      } catch (e) {}

      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        executeSave(
          currentMabhath.id,
          currentMabhath.h1Title,
          currentMabhath.rawContent || '',
          currentMabhath.footnotes || [],
          ACADEMIC_LEVELS.MABHATH,
          val
        );
      }, 750);
    }
  };

  // Switch Matlab section with immediate flush & state preservation
  const flushAndSwitchSection = async (nextMatlabIdx, nextMabhathIdx = safeMabhathIndex) => {
    // 1. Persist current active section to sectionStoreRef and localStorage
    if (activeSectionNode?.id) {
      const curId = activeSectionNode.id;
      const textToSave = latestContentRef.current;
      const fnsToSave = latestFootnotesRef.current;

      sectionStoreRef.current[curId] = {
        id: curId,
        nodeType: activeSectionNode.nodeType,
        h1Title: activeSectionNode.h1Title,
        rawContent: textToSave,
        footnotes: fnsToSave,
        isDirty: false
      };

      try {
        localStorage.setItem(
          `rese_sec_${research?._id || 'draft'}_${curId}`,
          JSON.stringify(sectionStoreRef.current[curId])
        );
      } catch (e) {}

      // Asynchronously execute save to server
      executeSave(
        curId,
        activeSectionNode.h1Title,
        textToSave,
        fnsToSave,
        activeSectionNode.nodeType,
        introPhraseRef.current,
        currentMabhath?.id,
        currentMabhath?.h1Title || currentMabhath?.title,
        currentMabhath?.order,
        activeSectionNode.order
      );
    }

    // 2. Clear auto-save timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    // 3. Switch indices
    if (nextMabhathIdx !== currentMabhathIndex) {
      setCurrentMabhathIndex(nextMabhathIdx);
    }
    setActiveMatlabIndex(nextMatlabIdx);
  };

  // Track cursor position inside textarea
  const updateCursorPosition = (e) => {
    const el = e?.target || textareaRef.current;
    if (el && typeof el.selectionStart === 'number') {
      cursorRef.current = {
        start: el.selectionStart,
        end: typeof el.selectionEnd === 'number' ? el.selectionEnd : el.selectionStart
      };
    }
  };

  // Selection Handler for Matlab
  const handleSelectMatlab = (mtIdx) => {
    if (activeMatlabIndex === mtIdx) return;
    flushAndSwitchSection(mtIdx);
  };

  // ACTION 1: "إضافة هامش"
  const handleAddInlineFootnote = () => {
    const el = textareaRef.current;
    let start = content.length;
    let end = content.length;

    if (el && typeof el.selectionStart === 'number') {
      start = el.selectionStart;
      end = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.selectionStart;
    } else if (cursorRef.current && typeof cursorRef.current.start === 'number') {
      start = cursorRef.current.start;
      end = cursorRef.current.end;
    }

    start = Math.max(0, Math.min(start, content.length));
    end = Math.max(start, Math.min(end, content.length));

    const nextNumber = footnotes.length + 1;
    const marker = `(${toArabicIndicDigits(nextNumber)})`;
    const before = content.slice(0, start);
    const after = content.slice(end);
    // Insert only the marker at the editor selection. Existing whitespace and
    // line breaks remain byte-for-byte unchanged.
    const updatedContent = `${before}${marker}${after}`;

    const newFn = {
      footnoteId: `fn-${activeSectionNode?.id || 'sec'}-${Date.now()}`,
      number: nextNumber,
      marker,
      text: ''
    };
    const updatedFns = [...footnotes, newFn];

    setContent(updatedContent);
    latestContentRef.current = updatedContent;
    setFootnotes(updatedFns);
    latestFootnotesRef.current = updatedFns;
    pushImmediateChange(updatedContent, { start: start + marker.length, end: start + marker.length });

    if (activeSectionNode?.id) {
      sectionStoreRef.current[activeSectionNode.id] = {
        ...(sectionStoreRef.current[activeSectionNode.id] || {}),
        rawContent: updatedContent,
        footnotes: updatedFns,
        isDirty: true
      };
      try {
        localStorage.setItem(
          `rese_sec_${research?._id || 'draft'}_${activeSectionNode.id}`,
          JSON.stringify(sectionStoreRef.current[activeSectionNode.id])
        );
      } catch (e) {}
    }

    const newPos = start + marker.length + 2;
    cursorRef.current = { start: newPos, end: newPos };

    triggerDebouncedAutoSave(updatedContent, updatedFns);

    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(newPos, newPos);
      }
      const fnInput = document.getElementById(`fn-input-${newFn.footnoteId}`);
      if (fnInput) {
        fnInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        fnInput.focus();
      }
    }, 50);
  };

  // ACTION 3: Direct insertion from Shamela AI Assistant
  const handleShamelaInsert = useCallback(
    ({ content: scholarlyText, footnote: footnoteText, source }) => {
      if (!scholarlyText && !footnoteText && !source) return;

      const rawText = (scholarlyText || '').trim();
      let textWithMarker = rawText;
      let updatedFns = [...(latestFootnotesRef.current || [])];

      // If a citation/footnote is included (e.g. source), automatically append as a new footnote
      if (footnoteText || source) {
        const nextFnNumber = updatedFns.length + 1;
        const marker = `(${toArabicIndicDigits(nextFnNumber)})`;
        const fnContent =
          (footnoteText || '').trim() ||
          (source ? `${source.bookName || ''}${source.author ? ` - ${source.author}` : ''}` : '');

        const newFn = {
          footnoteId: `fn-${activeSectionNode?.id || 'sec'}-${Date.now()}`,
          number: nextFnNumber,
          marker,
          text: fnContent
        };
        updatedFns = [...updatedFns, newFn];

        // Append footnote marker to inserted text if not already included
        if (textWithMarker && !textWithMarker.includes(marker)) {
          textWithMarker = `${textWithMarker} ${marker}`;
        }
      }

      // Appends/inserts the scholarly text into the current Matlab's textarea
      const curContent = latestContentRef.current || '';
      const updatedContent = curContent.trim()
        ? `${curContent}\n\n${textWithMarker}`
        : textWithMarker;

      setContent(updatedContent);
      latestContentRef.current = updatedContent;
      setFootnotes(updatedFns);
      latestFootnotesRef.current = updatedFns;

      if (pushImmediateChange) {
        pushImmediateChange(updatedContent, {
          start: updatedContent.length,
          end: updatedContent.length
        });
      }

      if (activeSectionNode?.id) {
        const curId = activeSectionNode.id;
        sectionStoreRef.current[curId] = {
          ...(sectionStoreRef.current[curId] || {}),
          id: curId,
          nodeType: activeSectionNode.nodeType,
          h1Title: activeSectionNode.h1Title,
          rawContent: updatedContent,
          footnotes: updatedFns,
          isDirty: false
        };
        try {
          localStorage.setItem(
            `rese_sec_${research?._id || 'draft'}_${curId}`,
            JSON.stringify(sectionStoreRef.current[curId])
          );
        } catch (e) {}
      }

      // Clear any pending debounced timer
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }

      // Triggers immediate auto-save!
      if (activeSectionNode?.id) {
        executeSave(
          activeSectionNode.id,
          activeSectionNode.h1Title,
          updatedContent,
          updatedFns,
          activeSectionNode.nodeType,
          introPhraseRef.current,
          currentMabhath?.id,
          currentMabhath?.h1Title || currentMabhath?.title,
          currentMabhath?.order,
          activeSectionNode.order
        );
      }
    },
    [activeSectionNode, currentMabhath, executeSave, pushImmediateChange, research?._id]
  );

  // Register Shamela step handler for live context & direct insertion
  useEffect(() => {
    if (onRegisterShamelaHandler) {
      return onRegisterShamelaHandler({
        getContext: () => ({
          currentMabhath: currentMabhath?.h1Title || currentMabhath?.title || '',
          currentMatlab: currentMatlab?.h1Title || currentMatlab?.title || '',
          currentContent: latestContentRef.current || ''
        }),
        onInsertDirectly: handleShamelaInsert
      });
    }
  }, [onRegisterShamelaHandler, currentMabhath, currentMatlab, activeSectionNode, handleShamelaInsert]);

  // Confirmed branches for current Matlab from Step 2 / Step 3
  const confirmedBranches = currentMatlab?.branches || [];

  // ACTION 2: "إضافة فرع"
  // Inserts confirmed branch heading at current cursor position in current editor
  const handleInsertBranch = (branchToInsert = null) => {
    if (!confirmedBranches || confirmedBranches.length === 0) {
      setBranchNotice('لا توجد فروع محددة لهذا المطلب في هيكلية البحث المعتمدة (الخطوة ٣).');
      setTimeout(() => setBranchNotice(''), 4000);
      return;
    }

    // Determine target branch
    let targetBranch = branchToInsert;
    if (!targetBranch) {
      // Find the first confirmed branch whose title is not yet inserted in the current content
      targetBranch = confirmedBranches.find((b) => {
        const titleToCheck = b.title || b.h1Title || `الفرع ${getArabicOrdinal(b.order)}`;
        const shortTitle = `الفرع ${getArabicOrdinal(b.order)}`;
        return !content.includes(titleToCheck) && !content.includes(shortTitle);
      });

      // If all branches are already inserted, alert the researcher
      if (!targetBranch) {
        setBranchNotice(`تم إدراج جميع فروع هذا المطلب المعتمدة (${confirmedBranches.length} فروع).`);
        setTimeout(() => setBranchNotice(''), 4000);
        return;
      }
    }

    const headingText = targetBranch.title || targetBranch.h1Title || `الفرع ${getArabicOrdinal(targetBranch.order)}`;

    const el = textareaRef.current;
    let start = content.length;
    let end = content.length;

    if (el && typeof el.selectionStart === 'number') {
      start = el.selectionStart;
      end = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.selectionStart;
    } else if (cursorRef.current && typeof cursorRef.current.start === 'number') {
      start = cursorRef.current.start;
      end = cursorRef.current.end;
    }

    start = Math.max(0, Math.min(start, content.length));
    end = Math.max(start, Math.min(end, content.length));

    const before = content.slice(0, start);
    const after = content.slice(end);

    // Clean spacing: newline before heading if there is preceding text, and newline after heading
    const prefix = before.length === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const suffix = '\n';

    const insertedBlock = `${prefix}${headingText.trim()}${suffix}`;
    const updatedContent = `${before}${insertedBlock}${after}`;

    setContent(updatedContent);
    latestContentRef.current = updatedContent;

    if (activeSectionNode?.id) {
      sectionStoreRef.current[activeSectionNode.id] = {
        ...(sectionStoreRef.current[activeSectionNode.id] || {}),
        rawContent: updatedContent,
        footnotes: footnotes,
        isDirty: true
      };
      try {
        localStorage.setItem(
          `rese_sec_${research?._id || 'draft'}_${activeSectionNode.id}`,
          JSON.stringify(sectionStoreRef.current[activeSectionNode.id])
        );
      } catch (e) {}
    }

    const newCursorPos = before.length + insertedBlock.length;
    cursorRef.current = { start: newCursorPos, end: newCursorPos };

    triggerDebouncedAutoSave(updatedContent, footnotes);
    pushImmediateChange(updatedContent, { start: newCursorPos, end: newCursorPos });

    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 50);
  };

  const handleContentChange = (val) => {
    handleHistoryContentChange(val);
  };

  const handleFootnoteTextChange = (idx, textVal) => {
    const updated = [...footnotes];
    if (!updated[idx]) return;
    updated[idx].text = textVal;
    setFootnotes(updated);
    latestFootnotesRef.current = updated;

    if (activeSectionNode?.id) {
      sectionStoreRef.current[activeSectionNode.id] = {
        ...(sectionStoreRef.current[activeSectionNode.id] || {}),
        footnotes: updated,
        isDirty: true
      };
    }
    triggerDebouncedAutoSave(content, updated);
  };

  const handleDeleteFootnote = (idx) => {
    const targetFn = footnotes[idx];
    if (!targetFn) return;

    const remaining = footnotes.filter((_, i) => i !== idx);
    const oldRemaining = remaining.map((fn) => ({ ...fn }));
    const renumbered = remaining.map((fn, i) => ({
      ...fn,
      number: i + 1,
      marker: `(${toArabicIndicDigits(i + 1)})`
    }));

    let updatedContent = removeFootnoteMarker(content, targetFn.marker || `(${toArabicIndicDigits(targetFn.number)})`);
    // Keep the surviving markers at their original positions while changing
    // only their labels when sequential numbering is required.
    oldRemaining.forEach((fn, oldIdx) => {
      const nextMarker = `(${toArabicIndicDigits(oldIdx + 1)})`;
      const oldMarker = fn.marker || `(${toArabicIndicDigits(fn.number)})`;
      if (oldMarker !== nextMarker) {
        updatedContent = replaceFirstFootnoteMarker(updatedContent, oldMarker, nextMarker);
      }
    });

    setContent(updatedContent);
    latestContentRef.current = updatedContent;
    setFootnotes(renumbered);
    latestFootnotesRef.current = renumbered;

    if (activeSectionNode?.id) {
      sectionStoreRef.current[activeSectionNode.id] = {
        ...(sectionStoreRef.current[activeSectionNode.id] || {}),
        rawContent: updatedContent,
        footnotes: renumbered,
        isDirty: true
      };
    }
    pushImmediateChange(updatedContent);
    triggerDebouncedAutoSave(updatedContent, renumbered);
  };

  // Next / Previous Navigation Handlers
  const matlabsCount = (currentMabhath?.matlabs || []).length;
  const hasNextMabhath = safeMabhathIndex + 1 < mabhathGroups.length;

  const handleNextSectionClick = async () => {
    // Next Matlab in current Mabhath
    if (activeMatlabIndex + 1 < matlabsCount) {
      flushAndSwitchSection(activeMatlabIndex + 1);
      return;
    }

    // Move to next Mabhath if available
    if (hasNextMabhath) {
      flushAndSwitchSection(0, safeMabhathIndex + 1);
      window.scrollTo({ top: 100, behavior: 'smooth' });
      return;
    }

    // Final section completed -> save active section and proceed to next step
    if (activeSectionNode?.id) {
      await executeSave(
        activeSectionNode.id,
        activeSectionNode.h1Title,
        latestContentRef.current,
        latestFootnotesRef.current,
        activeSectionNode.nodeType,
        introPhraseRef.current,
        currentMabhath?.id,
        currentMabhath?.h1Title || currentMabhath?.title,
        currentMabhath?.order,
        activeSectionNode.order
      );
    }
    if (onNext) onNext();
  };

  const handlePrevSectionClick = async () => {
    // If on Matlab > 0, move to previous Matlab
    if (activeMatlabIndex > 0) {
      flushAndSwitchSection(activeMatlabIndex - 1);
      return;
    }

    // If on first Matlab, move to previous Mabhath if available
    if (safeMabhathIndex > 0) {
      const prevMabhath = mabhathGroups[safeMabhathIndex - 1];
      const prevMatlabsCount = (prevMabhath.matlabs || []).length;
      flushAndSwitchSection(Math.max(0, prevMatlabsCount - 1), safeMabhathIndex - 1);
      return;
    }

    if (onPrev) onPrev();
  };

  const nextButtonLabel = useMemo(() => {
    if (activeMatlabIndex + 1 < matlabsCount) {
      const nextOrdinal = getArabicOrdinal(activeMatlabIndex + 2);
      return `متابعة المطلب ${nextOrdinal}`;
    }
    if (hasNextMabhath) {
      const nextMbOrdinal = getArabicOrdinal(safeMabhathIndex + 2);
      return `متابعة المبحث ${nextMbOrdinal}`;
    }
    return 'المتابعة إلى الخطوة التالية';
  }, [
    activeMatlabIndex,
    matlabsCount,
    hasNextMabhath,
    safeMabhathIndex
  ]);

  // A4 Preview Model: preserves exact academic hierarchy (Mabhath + introPhrase once, then Matlab, then embedded branches)
  const previewBlocks = useMemo(() => {
    const list = [];
    if (hasMabhath && activeMatlabIndex === 0) {
      if (currentMabhath?.h1Title) {
        list.push({ type: ACADEMIC_LEVELS.MABHATH, text: currentMabhath.h1Title });
      }
      if (introPhrase) {
        list.push({ type: 'intro_phrase', text: introPhrase });
      }
    }
    if (currentMatlab?.h1Title) {
      list.push({ type: ACADEMIC_LEVELS.MATALAB, text: currentMatlab.h1Title });
    }

    if (content && content.trim()) {
      const lines = content.split('\n');
      let currentP = [];

      const flushP = () => {
        if (currentP.length > 0) {
          const pText = currentP.join('\n').trim();
          if (pText) {
            list.push({ type: 'paragraph', text: pText });
          }
          currentP = [];
        }
      };

      lines.forEach((line) => {
        const lineTrim = line.trim();
        if (!lineTrim) {
          if (currentP.length > 0) {
            flushP();
          } else {
            list.push({ type: 'spacer', text: '' });
          }
          return;
        }

        const level = detectAcademicLevel(lineTrim);
        if (level === ACADEMIC_LEVELS.BRANCH) {
          flushP();
          const matched = (currentMatlab?.branches || []).find((b) =>
            lineTrim.startsWith(b.title) || b.title.startsWith(lineTrim) || lineTrim.includes(b.rawTitle || '')
          );
          list.push({
            type: ACADEMIC_LEVELS.BRANCH,
            text: lineTrim,
            structureNodeId: matched?.id || undefined
          });
        } else {
          currentP.push(line);
        }
      });

      flushP();
    }

    return list;
  }, [hasMabhath, currentMabhath, introPhrase, activeMatlabIndex, currentMatlab, content]);

  const paginatedTopicPages = paginateTopicContent({
    title: activeSectionNode?.h1Title || 'المحتوى الأكاديمي',
    h1Title: activeSectionNode?.h1Title || 'المحتوى الأكاديمي',
    topicId: activeSectionNode?.id || 'active-section',
    blocks: previewBlocks,
    footnotes: footnotes,
    startPageNumber: safeMabhathIndex + 3
  });

  if (!mabhathGroups.some((group) => group.matlabs?.length)) {
    return (
      <div className="studio-panel max-w-2xl mx-auto p-8 text-center space-y-4 font-cairo" dir="rtl">
        <BookOpen className="w-10 h-10 mx-auto text-teal-800" />
        <h3 className="text-lg font-extrabold">لا توجد مطالب بعد</h3>
        <p className="text-sm text-slate-500">أضف المباحث والمطالب في خطوة «هيكلية البحث» أولاً، ثم اكتب محتواها هنا.</p>
        <button type="button" onClick={onPrev} className="px-6 py-3 rounded-full bg-teal-800 text-white text-sm font-bold cursor-pointer">
          العودة إلى هيكلية البحث
        </button>
      </div>
    );
  }

  return (
    <div className="topic-mobile-layout w-full max-w-4xl mx-auto space-y-6">
      {/* ══════════════════════════════════════════════════════════════
          1. TOP STRUCTURE BOX (EXACT MATCH TO REFERENCE IMAGE)
          - Centered Mabhath Title at the top
          - Horizontal line separator
          - Centered editable "وفيه مطلبان" field
          - Right-aligned Matalib pills
          - Left-side green/teal action buttons: "إضافة هامش" & "إضافة فرع"
          ══════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-sm relative z-20">
        {/* Top: Centered Mabhath Title (or Matlab title if no Mabhath) */}
        <div className="pt-5 pb-3 px-6 text-center">
          <h2 className="font-amiri font-bold text-2xl sm:text-3xl text-slate-900">
            {hasMabhath
              ? (currentMabhath?.h1Title || `المبحث ${getArabicOrdinal(safeMabhathIndex + 1)}:`)
              : (currentMatlab?.h1Title || 'خطة البحث')}
          </h2>
        </div>

        {/* Horizontal Line Separator */}
        <div className="w-full border-b-2 border-slate-900" />

        {/* Lower Structure Area */}
        <div className="topic-structure-body p-6 sm:p-7 space-y-4">
          {/* Centered editable "وفيه مطلبان" box (only when Mabhath exists) */}
          {hasMabhath && (
            <div className="flex justify-center">
              <div className="w-52 sm:w-60">
                <input
                  type="text"
                  value={introPhrase}
                  onChange={(e) => handleIntroPhraseChange(e.target.value)}
                  placeholder={getArabicMataleebCountPhrase((currentMabhath?.matlabs || []).length) || 'وفيه مطلبان'}
                  className="w-full text-center font-amiri font-normal text-[16px] text-slate-900 bg-white border-2 border-slate-900 rounded-xl py-1.5 px-4 outline-none focus:border-teal-700 shadow-2xs"
                  style={{ fontSize: '16px', fontWeight: 'normal' }}
                />
              </div>
            </div>
          )}

          {/* Row with Matalib on the RIGHT and Action Buttons on the LEFT */}
          <div className="topic-structure-controls flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 pt-2" dir="rtl">
            {/* RIGHT SIDE: Matalib pills belonging to this Mabhath */}
            <div className="topic-choice-grid flex-1 w-full flex flex-wrap items-center gap-3 justify-start">
              {(currentMabhath?.matlabs || []).map((mt, mtIdx) => {
                const isSelected = activeMatlabIndex === mtIdx;
                return (
                  <button
                    key={mt.id || mtIdx}
                    type="button"
                    onClick={() => handleSelectMatlab(mtIdx)}
                    className={`px-5 py-2 rounded-xl text-sm sm:text-base font-bold font-cairo cursor-pointer transition-all border-2 text-right ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-white text-slate-900 border-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {mt.h1Title || mt.label || `المطلب ${getArabicOrdinal(mtIdx + 1)}:`}
                  </button>
                );
              })}
            </div>

            {/* LEFT SIDE: Compact Green/Teal Action Buttons */}
            <div className="topic-action-grid flex flex-col items-start gap-2.5 shrink-0 relative">
              {/* Row 1: اضافه هامش + تراجع + عريض */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleAddInlineFootnote}
                  className="w-32 sm:w-36 py-2 px-3.5 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-sm font-bold font-cairo shadow-xs hover:shadow-sm cursor-pointer transition-all flex items-center justify-center gap-1.5"
                  title="إدراج هامش عند موضع المؤشر"
                >
                  <span>اضافه هامش</span>
                </button>

                {/* Undo Button (تراجع) */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={undo}
                  disabled={!canUndo}
                  title="تراجع"
                  aria-label="تراجع"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100 active:scale-95 transition-all flex items-center justify-center shadow-xs disabled:opacity-30 disabled:cursor-not-allowed disabled:pointer-events-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-700/30"
                >
                  <Undo2 className="w-4 h-4" />
                </button>

                {/* Bold Button (عريض) */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleBold}
                  title="عريض"
                  aria-label="عريض"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100 active:scale-95 transition-all flex items-center justify-center shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-700/30 font-bold"
                >
                  <Bold className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>

              {/* Row 2: اضافه فرع + إعادة */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      if (confirmedBranches.length > 1) {
                        setShowBranchMenu((prev) => !prev);
                      } else if (confirmedBranches.length === 1) {
                        handleInsertBranch(confirmedBranches[0]);
                      } else {
                        setBranchNotice('لا توجد فروع محددة لهذا المطلب في هيكلية البحث المعتمدة (الخطوة ٣).');
                        setTimeout(() => setBranchNotice(''), 4000);
                      }
                    }}
                    className="w-32 sm:w-36 py-2 px-3.5 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-sm font-bold font-cairo shadow-xs hover:shadow-sm cursor-pointer transition-all flex items-center justify-center gap-1.5"
                    title="اختيار وإدراج فرع عند موضع المؤشر"
                  >
                    <span>اضافه فرع</span>
                    {confirmedBranches.length > 1 && (
                      <span
                        className="text-xs px-1 py-0.5 rounded bg-teal-900/70 hover:bg-teal-900 text-white/95 mr-1"
                        title="عرض قائمة الفروع المعتمدة"
                      >
                        ▾
                      </span>
                    )}
                  </button>

                  {/* Dropdown for explicitly selecting which confirmed branch to add */}
                  {showBranchMenu && confirmedBranches.length > 0 && (
                    <div className="studio-panel absolute left-0 mt-1 w-64 bg-white rounded-xl shadow-2xl border border-slate-300 p-2 z-50 space-y-1">
                      <div className="text-xs font-bold text-slate-500 px-2 py-1 font-cairo">
                        اختر الفرع المراد إدراجه عند المؤشر:
                      </div>
                      {confirmedBranches.map((br, bIdx) => {
                        const brTitle = br.title || br.h1Title || `الفرع ${getArabicOrdinal(br.order || bIdx + 1)}`;
                        const isInserted = content.includes(brTitle) || content.includes(`الفرع ${getArabicOrdinal(br.order || bIdx + 1)}`);
                        return (
                          <button
                            key={br.id || bIdx}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              handleInsertBranch(br);
                              setShowBranchMenu(false);
                            }}
                            className="w-full text-right px-2.5 py-1.5 rounded-lg text-xs font-bold font-cairo hover:bg-teal-50 hover:text-teal-900 flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="truncate">{brTitle}</span>
                            {isInserted && (
                              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                                مدرج
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Redo Button (إعادة) */}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={redo}
                  disabled={!canRedo}
                  title="إعادة"
                  aria-label="إعادة"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100 active:scale-95 transition-all flex items-center justify-center shadow-xs disabled:opacity-30 disabled:cursor-not-allowed disabled:pointer-events-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-700/30"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
              </div>

              {/* Row 3: جلب وتعبئة تلقائية من المكتبة الشاملة */}
              {onOpenShamela && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenShamela}
                  className="w-full py-2 px-3 bg-gradient-to-r from-emerald-800 to-teal-800 hover:from-emerald-900 hover:to-teal-900 text-white rounded-xl text-xs sm:text-sm font-bold font-cairo shadow-xs hover:shadow-sm cursor-pointer transition-all flex items-center justify-center gap-1.5 border border-emerald-600/40"
                  title="البحث في المكتبة الشاملة (mcp.shamela.ws) وتعبئة هذا المطلب تلقائياً"
                >
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  <span>جلب وتعبئة من الشاملة 📚</span>
                </button>
              )}

              {/* Notification when clicking add branch if none exists or all inserted */}
              {branchNotice && (
                <div className="text-xs font-bold font-cairo text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg mt-1 max-w-[220px]">
                  {branchNotice}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          2. MAIN CONTENT BOX (EXACT MATCH TO REFERENCE IMAGE)
          - Centered Mabhath title at the top
          - Right-aligned "وفيه مطلبان"
          - Right-aligned selected Matlab title
          - Large, spacious, clean writing canvas below
          ══════════════════════════════════════════════════════════════ */}
      <div className="bg-white rounded-3xl border-2 border-slate-900 p-6 sm:p-10 shadow-sm space-y-6 min-h-[520px]">
        {/* Header inside the content box matching wireframe:
            - Centered: Mabhath Title
            - Right-aligned: "وفيه مطلبان" + Selected Matlab Title */}
        <div className="space-y-3">
          {/* Centered Mabhath Title - Appears once at the start of the Mabhath (above Matlab 1) */}
          {hasMabhath && activeMatlabIndex === 0 && currentMabhath?.h1Title && (
            <div className="text-center">
              <h2 className="font-amiri font-bold text-2xl sm:text-3xl text-slate-900">
                {currentMabhath.h1Title}
              </h2>
            </div>
          )}

          {/* Right-aligned "وفيه ..." & Matlab Title */}
          <div className="text-right space-y-1 pt-1">
            {hasMabhath && activeMatlabIndex === 0 && introPhrase && (
              <div
                className="font-amiri font-normal text-[16px] text-slate-800"
                style={{ fontSize: '16px', fontWeight: 'normal' }}
              >
                {introPhrase}
              </div>
            )}
            <h3 className="font-amiri font-bold text-xl sm:text-2xl text-slate-900">
              {currentMatlab?.h1Title || currentMatlab?.label || ''}
            </h3>
          </div>
        </div>

        {/* Large Writing Textarea (clean, spacious, no internal lines) */}
        <div>
          <textarea
            ref={textareaRef}
            rows={14}
            value={content}
            onSelect={updateCursorPosition}
            onKeyUp={updateCursorPosition}
            onMouseUp={updateCursorPosition}
            onFocus={updateCursorPosition}
            onClick={updateCursorPosition}
            onChange={(e) => handleContentChange(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            className="w-full font-amiri text-base sm:text-lg leading-[1.5] p-5 bg-white border border-slate-300 focus:border-slate-900 rounded-2xl outline-none transition-all resize-y min-h-[340px]"
            style={{ lineHeight: '1.5' }}
            placeholder={`اكتب هنا محتوى (${currentMatlab?.h1Title || ''}) بالتفصيل... ضع المؤشر واضغط 'اضافه فرع' لإدراج فرع عند موضع المؤشر أو 'اضافه هامش' لتوثيق المصادر...`}
          />
        </div>

        {/* Footnotes of current section (only rendered if footnotes exist) */}
        {footnotes.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="w-4 h-4 text-slate-700" />
              <span className="font-bold text-xs sm:text-sm font-cairo text-slate-800">
                هوامش ومصادر هذا القسم ({toArabicIndicDigits(footnotes.length)}):
              </span>
            </div>

            <div className="space-y-2">
              {footnotes.map((fn, idx) => (
                <div
                  key={fn.footnoteId || idx}
                  className="flex items-center gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200"
                >
                  <span className="w-7 h-7 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center font-cairo shrink-0">
                    {toArabicIndicDigits(fn.marker || `(${idx + 1})`)}
                  </span>
                  <input
                    id={`fn-input-${fn.footnoteId}`}
                    type="text"
                    value={fn.text}
                    onChange={(e) => handleFootnoteTextChange(idx, e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-amiri outline-none focus:border-slate-700"
                    placeholder="اكتب مرجع أو مصدر هذا الهامش..."
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteFootnote(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg shrink-0 cursor-pointer"
                    title="حذف الهامش"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Auto-save live indicator */}
        <div className="flex items-center justify-end text-xs font-cairo text-slate-500">
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1 text-emerald-700">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>تم الحفظ تلقائياً</span>
            </span>
          )}
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1 text-teal-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
              <span>جاري الحفظ...</span>
            </span>
          )}
          {saveStatus === 'unsaved' && (
            <span className="flex items-center gap-1 text-amber-700">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>تغييرات غير محفوظة</span>
            </span>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. BOTTOM NAVIGATION ACTIONS (MATCHING REFERENCE IMAGE)
          ══════════════════════════════════════════════════════════════ */}
      <div className="step-nav-row grid grid-cols-2 sm:flex items-center justify-between gap-2 px-1 sm:px-2 pt-2">
        <button
          type="button"
          onClick={handlePrevSectionClick}
          className="btn btn-secondary text-xs sm:text-sm py-2.5 px-3 sm:px-5 flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>القسم السابق</span>
        </button>

        <button
          type="button"
          onClick={handleNextSectionClick}
          className="btn btn-primary px-3 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 shadow-xs hover:shadow-sm cursor-pointer"
        >
          <span>{nextButtonLabel}</span>
          <ArrowLeft className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          A4 DOCUMENT PREVIEW (BOTTOM)
          ══════════════════════════════════════════════════════════════ */}
      <div className="w-full space-y-3 pt-6">
        <div className="flex items-center justify-between px-2">
          <span className="font-bold text-sm text-slate-700 font-cairo">
            المعاينة الحية للقسم في صفحة A4
          </span>
          <span className="badge badge-primary text-xs">
            {paginatedTopicPages.length > 1
              ? `${paginatedTopicPages.length} صفحات A4`
              : `صفحة ${safeMabhathIndex + 3}`}
          </span>
        </div>

        <A4ScaleWrapper pageCount={paginatedTopicPages.length}>
          {paginatedTopicPages.map((pageItem, pIdx) => (
            <div key={pIdx} className="w-full flex flex-col items-center">
              {paginatedTopicPages.length > 1 && (
                <div className="text-xs font-bold text-slate-500 font-cairo mb-1.5 self-start px-2">
                  صفحة {pageItem.pageNumberAr || pageItem.pageNumber}
                </div>
              )}
              <A4Page page={pageItem} borderId={research?.borderId} fontFamily={research?.fontFamily} />
            </div>
          ))}
        </A4ScaleWrapper>
      </div>
    </div>
  );
};

export default Step4TopicContent;
