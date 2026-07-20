import React, { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';
import {
  MessageSquareCode,
  Send,
  Sparkles,
  Info,
  User,
  Bot
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
}

export const AdvisorPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const initialChips = [
    "Give me today's attendance summary.",
    "Can I bunk tomorrow?",
    "Which subject is risky?",
    "Suggest a study plan",
    "Can I reach 80%?"
  ];

  useEffect(() => {
    // Add welcome message
    setMessages([
      {
        id: '1',
        sender: 'ai',
        text: `### 🤖 GIET Attendance Assistant\n\nHello! I am your AI Attendance Advisor. I can analyze your timetable, check your logs, and run simulations to answer your questions.\n\nAsk me anything or click one of the suggested prompts below to get started!`
      }
    ]);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (msgText: string) => {
    if (!msgText.trim() || loading) return;

    // Add user message
    const userMsgId = Date.now().toString();
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: 'user', text: msgText }
    ]);
    
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api.queryAI(msgText);
      
      // Add AI response
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: res.response
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: '⚠️ *Sorry, I encountered an error running simulation calculations for your request.*'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Simple Markdown-like Renderer for formatting bold, header tags, and lists in chat
  const renderFormattedText = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content = line;
      let className = "text-xs leading-relaxed my-1";

      // Match headers
      if (content.startsWith('### ')) {
        content = content.replace('### ', '');
        className = "text-sm font-bold text-slate-800 dark:text-slate-100 mt-4 mb-2 flex items-center gap-1.5";
        return <h4 key={idx} className={className}>{content}</h4>;
      }
      if (content.startsWith('#### ')) {
        content = content.replace('#### ', '');
        className = "text-xs font-bold text-slate-800 dark:text-slate-200 mt-3 mb-1.5";
        return <h5 key={idx} className={className}>{content}</h5>;
      }

      // Match bullets
      if (content.startsWith('- ')) {
        content = content.replace('- ', '');
        className = "text-xs text-slate-400 pl-4 py-0.5 relative before:content-['•'] before:absolute before:left-1.5 before:text-indigo-400";
        // Parse bold markers inside bullet
        return (
          <p key={idx} className={className}>
            {parseBoldMarkers(content)}
          </p>
        );
      }

      return (
        <p key={idx} className={className}>
          {parseBoldMarkers(content)}
        </p>
      );
    });
  };

  // Helper to parse **bold** markers
  const parseBoldMarkers = (str: string) => {
    const parts = str.split('**');
    return parts.map((part, index) => {
      // Alternate bold styles
      if (index % 2 === 1) {
        return <strong key={index} className="font-extrabold text-slate-800 dark:text-slate-200">{part}</strong>;
      }
      // Check for code tag backticks `
      const subParts = part.split('`');
      return subParts.map((subPart, subIndex) => {
        if (subIndex % 2 === 1) {
          return (
            <code key={subIndex} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-850 font-mono text-[10px] text-indigo-400 font-bold border border-slate-200/50 dark:border-slate-800/60">
              {subPart}
            </code>
          );
        }
        return subPart;
      });
    });
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col justify-between select-none">
      {/* MESSAGES VIEWPORT */}
      <div className="flex-1 overflow-y-auto px-1 space-y-6 mb-4">
        {messages.map((m) => {
          const isAI = m.sender === 'ai';
          return (
            <div
              key={m.id}
              className={`flex items-start gap-3.5 ${
                isAI ? 'justify-start' : 'justify-end'
              }`}
            >
              {isAI && (
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                  <Bot className="w-4.5 h-4.5" />
                </div>
              )}
              
              <div className={`max-w-xl p-4.5 rounded-2xl border text-slate-800 dark:text-slate-350 ${
                isAI
                  ? 'bg-slate-900/40 border-slate-800/80 rounded-tl-none'
                  : 'bg-indigo-600 border-indigo-500/30 text-white rounded-tr-none'
              }`}>
                {isAI ? (
                  <div className="space-y-1">{renderFormattedText(m.text)}</div>
                ) : (
                  <p className="text-xs leading-relaxed font-semibold">{m.text}</p>
                )}
              </div>

              {!isAI && (
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-1 font-bold text-xs">
                  U
                </div>
              )}
            </div>
          )}
        )}
        
        {loading && (
          <div className="flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-1">
              <Bot className="w-4.5 h-4.5 animate-pulse" />
            </div>
            <div className="glass-card p-4 rounded-tl-none border border-slate-800 flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        
        <div ref={chatEndRef} />
      </div>

      {/* INPUT CONTROLLER */}
      <div className="space-y-3.5 mt-auto">
        {/* Short prompt chips */}
        <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1 max-h-24">
          {initialChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(chip)}
              disabled={loading}
              className="text-[10px] font-bold text-slate-400 hover:text-slate-200 bg-slate-950/30 hover:bg-slate-800 border border-slate-200/50 dark:border-slate-800 rounded-full px-3 py-1.5 transition-all"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputMessage);
          }}
          className="flex items-center gap-3 bg-slate-950/20 border border-slate-200/50 dark:border-slate-850 p-2 rounded-2xl focus-within:border-indigo-500/30 transition-all"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={loading}
            placeholder="Ask AI: 'Will I hit 80% in Chemistry if I bunk next week?'..."
            className="flex-1 bg-transparent px-4 py-2.5 outline-none border-none text-xs text-slate-800 dark:text-slate-250 placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || loading}
            className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all duration-200 disabled:opacity-30 disabled:hover:scale-100 hover:scale-[1.02] shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
