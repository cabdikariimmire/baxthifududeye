import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardPaste, ExternalLink, Link as LinkIcon, X } from 'lucide-react';

// Manual Shamela import only. No AI generation or automatic search is used here.
const ShamelaAssistantModal = ({ isOpen, onClose, activeContext, onInsertDirectly }) => {
  const [text, setText] = useState('');
  const [citation, setCitation] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [error, setError] = useState('');
  const [inserted, setInserted] = useState(false);
  const textRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setText(''); setCitation(''); setSourceUrl(''); setError(''); setInserted(false);
    window.setTimeout(() => textRef.current?.focus(), 100);
  }, [isOpen]);

  const openShamela = () => {
    const tab = window.open('https://shamela.ws/ai', '_blank', 'noopener,noreferrer');
    if (tab) tab.opener = null;
  };

  const pasteFromClipboard = async () => {
    try {
      const value = await navigator.clipboard.readText();
      if (!value.trim()) throw new Error('empty');
      setText(value); setError('');
    } catch (_) {
      setError('Isticmaal Ctrl+V si aad qoraalka ugu dhajiso sanduuqa.');
      textRef.current?.focus();
    }
  };

  const handleInsert = () => {
    const cleanText = text.trim();
    const cleanUrl = sourceUrl.trim();
    if (!cleanText) { setError('Ku dhaji qoraalka aad ka soo koobiyaysay Maktabadda Shamela.'); textRef.current?.focus(); return; }
    if (!cleanUrl || !/^https?:\/\/(?:www\.)?shamela\.ws\//i.test(cleanUrl)) {
      setError('Geli linkiga meesha qoraalka laga soo qaaday ee shamela.ws.'); return;
    }
    const footnote = [citation.trim(), cleanUrl].filter(Boolean).join(' — ');
    onInsertDirectly?.({
      title: activeContext?.currentMatlab || 'Qoraal laga keenay Maktabadda Shamela',
      content: cleanText,
      footnote,
      fullText: `${cleanText}\n\n${footnote}`,
      sources: [{ bookTitle: citation.trim() || 'Maktabadda Shamela', url: cleanUrl }],
      source: { bookName: citation.trim() || 'Maktabadda Shamela', url: cleanUrl }
    });
    setInserted(true); window.setTimeout(onClose, 700);
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs font-cairo" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="shamela-manual-title">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-emerald-600/30">
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center"><BookOpen className="w-5 h-5" /></div><div><h2 id="shamela-manual-title" className="text-base sm:text-lg font-bold">إدخال يدوي من المكتبة الشاملة</h2><p className="text-xs text-emerald-200 mt-0.5">افتح الشاملة، انسخ النص الموثق، ثم ألصقه هنا</p></div></div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center" aria-label="إغلاق"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-bold mb-1">Manual kaliya — AI ma jiro</p><p className="text-xs leading-6">Website-ku ma samaynayo qoraal cusub. Waxaa lagu dari doonaa oo keliya qoraalka aad adigu ka soo koobiyeyso Shamela.</p></div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
            <p className="text-sm font-bold text-slate-800 mb-2">Maktabadda Shamela waxay ku furantahay tab-ka cusub</p>
            <p className="text-xs leading-6 text-slate-600 mb-4">Ka raadi xogtaada Shamela, copy samee, kadib ku soo noqo halkan oo ku paste-garee sanduuqa hoose.</p>
            <button type="button" onClick={openShamela} className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-bold inline-flex items-center gap-2"><ExternalLink className="w-4 h-4" /> Fur Shamela AI</button>
          </div>
          <div className="space-y-2"><div className="flex items-center justify-between gap-3"><label htmlFor="shamela-manual-text" className="text-sm font-bold text-slate-800">Qoraalka aad ka soo koobiyeysay Shamela</label><button type="button" onClick={pasteFromClipboard} className="text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-1.5"><ClipboardPaste className="w-3.5 h-3.5" />Paste</button></div><textarea ref={textRef} id="shamela-manual-text" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} placeholder="Ku soo noqo tab-ka Shamela, copy samee, kadib Ctrl+V ku dhufo halkan..." className="w-full min-h-44 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 p-3 text-sm leading-7 outline-none resize-y" /></div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3"><label className="space-y-1.5 min-w-0"><span className="text-xs font-bold text-slate-700">Buugga / tixraaca</span><input value={citation} onChange={(e) => setCitation(e.target.value)} placeholder="Magaca buugga, qoraaga, jildka iyo bogga" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700" /></label><label className="space-y-1.5"><span className="text-xs font-bold text-slate-700">Linkiga Shamela *</span><div className="relative"><LinkIcon className="absolute right-3 top-3 w-4 h-4 text-slate-400" /><input dir="ltr" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://shamela.ws/book/..." className="w-full rounded-xl border border-slate-300 pr-9 pl-3 py-2.5 text-sm outline-none focus:border-teal-700" /></div></label></div>
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{error}</div>}
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3"><button type="button" onClick={onClose} className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:text-slate-900">Jooji</button><button type="button" onClick={handleInsert} disabled={inserted} className="px-5 py-2.5 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{inserted ? 'Waxaa lagu daray مطلب-ka' : 'Ku dar مطلب-ka'}</button></div>
      </div>
    </div>
  );
};

export default ShamelaAssistantModal;
