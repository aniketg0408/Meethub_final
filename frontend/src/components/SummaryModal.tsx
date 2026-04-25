import { X, Download, Copy, CheckCircle, FileText, ListTodo, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { MeetingSummary } from '../meeting/MeetingModule';

interface SummaryModalProps {
  summary: MeetingSummary;
  onClose: () => void;
}

export function SummaryModal({ summary, onClose }: SummaryModalProps) {
  const [copied, setCopied] = useState(false);

  // Safe accessors
  const summaryText = summary.summary || "No summary available.";
  const durationText = summary.duration || "0:00";
  const dateText = summary.date ? new Date(summary.date).toLocaleDateString() : new Date().toLocaleDateString();
  const keyPoints = summary.keyPoints || [];
  const todoList = summary.todoList || [];

  const handleCopy = () => {
    const fullSummary = `
Date: ${dateText}
Duration: ${durationText}

Summary:
${summaryText}

Key Points:
${keyPoints.map(p => `- ${p}`).join('\n')}

Action Items:
${todoList.map(t => `- ${t.task} (${t.assignee})`).join('\n')}
    `.trim();

    navigator.clipboard.writeText(fullSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
               <Sparkles className="text-purple-600" size={20} />
               Meeting Summary
            </h2>
            <p className="text-gray-500 text-sm mt-1">AI-generated recap • {durationText}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-50 hover:text-red-600 rounded-full transition-colors text-gray-400"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          
          {/* Executive Summary */}
          <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-5">
            <div className="flex items-start gap-3">
              <FileText size={20} className="text-blue-600 mt-1 flex-shrink-0" />
              <div>
                <h3 className="text-blue-900 font-semibold mb-2">Executive Summary</h3>
                <p className="text-gray-700 leading-relaxed text-sm sm:text-base">{summaryText}</p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
             {/* Key Points */}
             <div>
                <h3 className="text-gray-900 font-semibold mb-3 flex items-center gap-2">
                    <CheckCircle size={18} className="text-green-600" />
                    Key Points
                </h3>
                <ul className="space-y-2">
                    {keyPoints.length > 0 ? (
                        keyPoints.map((point, i) => (
                            <li key={i} className="flex gap-2 text-sm text-gray-700">
                                <span className="text-green-500 font-bold">•</span>
                                {point}
                            </li>
                        ))
                    ) : (
                        <li className="text-gray-400 italic text-sm">No points extracted.</li>
                    )}
                </ul>
             </div>

             {/* Action Items */}
             <div>
                <h3 className="text-gray-900 font-semibold mb-3 flex items-center gap-2">
                    <ListTodo size={18} className="text-orange-600" />
                    Action Items
                </h3>
                <div className="space-y-2">
                    {todoList.length > 0 ? (
                        todoList.map((item, i) => (
                            <div key={i} className="bg-orange-50 border border-orange-100 rounded-lg p-2.5">
                                <p className="text-gray-800 text-sm font-medium">{item.task}</p>
                                <p className="text-xs text-orange-700 mt-1">Assignee: {item.assignee}</p>
                            </div>
                        ))
                    ) : (
                        <p className="text-gray-400 italic text-sm">No action items.</p>
                    )}
                </div>
             </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3 bg-gray-50">
          <button
            onClick={handleCopy}
            className="px-4 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
          >
            <Copy size={16} />
            {copied ? 'Copied!' : 'Copy Summary'}
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg transition-colors text-sm font-medium shadow-lg shadow-gray-900/20"
          >
            View Full Report
          </button>
        </div>
      </div>
    </div>
  );
}
