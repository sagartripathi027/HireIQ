import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ArrowLeft, 
  Bookmark, 
  Download, 
  Clock, 
  Copy, 
  Check, 
  AlertTriangle, 
  CheckCircle2, 
  BookOpen, 
  Layers, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const NotesViewerPage: React.FC = () => {
  const { notes, bookmarkedNoteIds, toggleBookmarkNote, routeParams, navigate, showToast } = useApp();

  const topicId = routeParams.topicId || notes[0].id;
  const note = notes.find(n => n.id === topicId) || notes[0];

  const isBookmarked = bookmarkedNoteIds.includes(note.id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyCode = (code: string, key: string) => {
    navigator.clipboard
      .writeText(code)
      .then(() => {
        setCopiedKey(key);
        showToast('Code snippet copied to clipboard!', 'success');
        setTimeout(() => setCopiedKey(null), 2000);
      })
      .catch(() => {
        showToast('Could not copy automatically. Please copy manually.', 'error');
      });
  };

  const renderInline = (text: string): React.ReactNode[] => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx} className="text-[#F5F1F5] font-semibold">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={idx} className="px-1.5 py-0.5 rounded bg-[#100D14] text-[#FF8866] font-mono text-[12px]">
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={idx} className="italic text-[#F5F1F5]/90">{part.slice(1, -1)}</em>;
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderMarkdownContent = (markdown: string) => {
    const lines = markdown.split('\n');
    const blocks: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.trim().startsWith('```')) {
        const lang = line.trim().slice(3).trim() || 'code';
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing fence
        const codeText = codeLines.join('\n');
        const key = `code_${i}`;
        blocks.push(
          <div key={key} className="rounded-xl border border-[#24151F] bg-[#100D14] overflow-hidden my-4">
            <div className="bg-[#24151F] px-4 py-2 flex items-center justify-between text-xs text-[#F5F1F5]/60 font-mono">
              <span>{lang}</span>
              <button
                type="button"
                onClick={() => handleCopyCode(codeText, key)}
                className="flex items-center gap-1 text-[#E879B9] hover:underline"
              >
                {copiedKey === key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === key ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="p-4 font-mono text-xs text-[#F5F1F5] overflow-x-auto">
              <pre>{codeText}</pre>
            </div>
          </div>
        );
        continue;
      }

      if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
        const parseRow = (r: string) =>
          r.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim());
        const headers = parseRow(line);
        i += 2; // skip header and separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        blocks.push(
          <div key={`table_${i}`} className="overflow-x-auto rounded-xl border border-[#24151F] my-4">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#100D14] text-[#E879B9] font-mono">
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-4 py-2.5 border-b border-[#24151F]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24151F]/60">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="bg-[#100D14]/40">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 text-[#F5F1F5]/80">{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      if (line.startsWith('## ')) {
        blocks.push(
          <h2 key={`h2_${i}`} className="text-xl font-bold text-[#F5F1F5] pt-2">
            {renderInline(line.slice(3))}
          </h2>
        );
        i++;
        continue;
      }

      if (line.startsWith('### ')) {
        blocks.push(
          <h3 key={`h3_${i}`} className="text-base font-bold text-[#F5F1F5] pt-4">
            {renderInline(line.slice(4))}
          </h3>
        );
        i++;
        continue;
      }

      if (line.startsWith('> ')) {
        blocks.push(
          <div key={`quote_${i}`} className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/40 text-emerald-200 text-xs flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p>{renderInline(line.slice(2))}</p>
          </div>
        );
        i++;
        continue;
      }

      if (/^[-*]\s+/.test(line.trim())) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        blocks.push(
          <ul key={`ul_${i}`} className="list-disc pl-5 space-y-1.5 text-sm text-[#F5F1F5]/80">
            {items.map((item, idx) => <li key={idx}>{renderInline(item)}</li>)}
          </ul>
        );
        continue;
      }

      if (/^\d+\.\s+/.test(line.trim())) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        blocks.push(
          <ol key={`ol_${i}`} className="list-decimal pl-5 space-y-1.5 text-sm text-[#F5F1F5]/80">
            {items.map((item, idx) => <li key={idx}>{renderInline(item)}</li>)}
          </ol>
        );
        continue;
      }

      if (!line.trim()) {
        i++;
        continue;
      }

      blocks.push(<p key={`p_${i}`}>{renderInline(line)}</p>);
      i++;
    }

    return blocks;
  };

  const handleExportPDF = () => {
    showToast('Exporting revision sheet as printable PDF dossier...', 'success');
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#100D14] text-[#F5F1F5] p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Reading Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#24151F]">
        <div className="space-y-1">
          <button
            onClick={() => navigate('/notes')}
            className="flex items-center gap-2 text-xs text-[#F5F1F5]/60 hover:text-[#FF8866] transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Notes Catalog</span>
          </button>
          <div className="flex items-center gap-2 text-xs text-[#F5F1F5]/50">
            <span className="text-[#E879B9] font-mono font-bold uppercase">{note.category}</span>
            <span>/</span>
            <span>Cheat Sheet</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F1F5]">
            {note.title}
          </h1>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-[#F5F1F5]/60 font-mono pr-2">
            <Clock className="w-3.5 h-3.5 text-[#FF8866]" />
            <span>{note.readTimeMinutes} min read</span>
          </div>

          <button
            onClick={() => toggleBookmarkNote(note.id)}
            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isBookmarked
                ? 'bg-[#E879B9]/20 border-[#E879B9] text-[#E879B9]'
                : 'bg-[#24151F]/40 border-[#24151F] text-[#F5F1F5]/70 hover:text-white'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold text-xs text-[#100D14] glow-pink-orange hover:opacity-90 transition-opacity"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export as PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Markdown & Diagram Reader Canvas (8 cols) */}
        <article className="lg:col-span-8 space-y-8">
          {/* Quick Revision Cheatsheet Box */}
          <div id="summary" className="p-6 rounded-2xl bg-gradient-to-r from-[#24151F] to-[#100D14] border border-[#E879B9]/30 space-y-4 scroll-mt-24">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#FF8866]">
                Quick Revision Summary & Interview Traps
              </h3>
              <AlertTriangle className="w-4 h-4 text-[#FF8866]" />
            </div>

            <div className="space-y-2.5">
              {note.keyFormulasAndTraps.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#100D14] border border-[#24151F] flex items-start gap-3 text-xs">
                  <span className="font-mono font-bold text-[#E879B9] shrink-0 pt-0.5">{item.label}:</span>
                  <span className="text-[#F5F1F5]/80 leading-relaxed">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Architecture Visual Diagram Block (Raft Consensus note) */}
          {note.id === 'note_raft_consensus' && (
            <div id="diagram" className="p-6 rounded-2xl bg-[#24151F]/40 border border-[#24151F] space-y-3 scroll-mt-24">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#F5F1F5]">
                  Architecture Flowchart / State Machine
                </h4>
                <span className="text-[11px] font-mono text-emerald-400">Canonical Flow</span>
              </div>

              {/* ASCII & Styled Architecture Diagram */}
              <div className="p-4 rounded-xl bg-[#100D14] border border-[#24151F] font-mono text-xs text-[#F5F1F5]/90 overflow-x-auto leading-relaxed">
                <pre>{`[CLIENT WRITE]
       │
       ▼
 ┌───────────────┐  AppendEntries RPCs   ┌─────────────────┐
 │ LEADER (Term 2)│ ──────────────────────►│ FOLLOWER (Term 2)│
 └───────┬───────┘                        └─────────────────┘
         │ Quorum Reached (3/5 nodes)
         ▼
 ┌───────────────┐
 │ COMMITTED LOG │ ──► Applied to Local State Machine
 └───────────────┘
         │
    (Partition)
         ▼
 [Isolated Minority] ──► Cannot commit writes (reverts on partition heal)`}</pre>
              </div>
            </div>
          )}

          {/* Formatted Markdown Content */}
          <div id="notes-content" className="p-8 rounded-2xl bg-[#24151F]/40 border border-[#24151F] space-y-6 text-sm text-[#F5F1F5]/80 leading-relaxed scroll-mt-24">
            <div className="prose prose-invert max-w-none space-y-4">
              {renderMarkdownContent(note.contentMarkdown)}
            </div>
          </div>
        </article>

        {/* Right Column (4 cols): Sticky Table of Contents & "Test Yourself" Card */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          {/* Table of Contents */}
          <div className="p-6 rounded-2xl bg-[#24151F]/40 border border-[#24151F] space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#F5F1F5]">
              On This Page
            </h4>
            <nav className="space-y-1.5 text-xs text-[#F5F1F5]/60">
              <a href="#summary" className="block hover:text-[#E879B9] transition-colors">
                1. Quick Revision Summary
              </a>
              {note.id === 'note_raft_consensus' && (
                <a href="#diagram" className="block hover:text-[#E879B9] transition-colors">
                  2. State Machine Flowchart
                </a>
              )}
              <a href="#notes-content" className="block hover:text-[#E879B9] transition-colors">
                {note.id === 'note_raft_consensus' ? '3. Detailed Revision Notes' : '2. Detailed Revision Notes'}
              </a>
            </nav>
          </div>

          {/* "Test Yourself" Action Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-b from-[#24151F] to-[#100D14] border border-[#FF8866]/30 space-y-4 shadow-xl">
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-[#FF8866] uppercase font-bold">
                Knowledge Verification
              </span>
              <h4 className="text-base font-bold text-[#F5F1F5]">Test Yourself on This Topic</h4>
              <p className="text-xs text-[#F5F1F5]/60 leading-relaxed">
                Take an instant 5-question adaptive assessment to benchmark your retention of these formulas and invariants.
              </p>
            </div>

            <button
              onClick={() => navigate('/assessment/setup')}
              className="w-full py-3.5 rounded-xl font-bold text-xs text-[#100D14] glow-pink-orange hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-lg shadow-[#E879B9]/20"
            >
              <span>Launch Assessment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
