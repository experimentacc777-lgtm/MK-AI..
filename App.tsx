
import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar.tsx';
import MessageItem from './components/MessageItem.tsx';
import { ChatMessage, ChatSession, UserProfile } from './types.ts';
import { 
  classifyIntent, 
  generateChatResponse, 
  generateImage, 
  editImage, 
  analyzeImage
} from './services/geminiService.ts';
import { fileToBase64, applyWatermark } from './services/utils.ts';
import { APP_NAME, CREATOR_NAME } from './constants.ts';

const App: React.FC = () => {
  // --- State ---
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Initial Load ---
  useEffect(() => {
    const saved = localStorage.getItem('mk_ai_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSessions(parsed);
          setCurrentSessionId(parsed[0].id);
        } else {
          createNewChat();
        }
      } catch (e) {
        createNewChat();
      }
    } else {
      createNewChat();
    }

    const savedUser = localStorage.getItem('mk_ai_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {}
    }
  }, []);

  // --- Persistence ---
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('mk_ai_history', JSON.stringify(sessions));
    }
  }, [sessions]);

  // --- Auto Scroll ---
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [sessions, currentSessionId]);

  // --- Chat Management ---
  const createNewChat = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      updatedAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setIsSidebarOpen(false);
  };

  const currentSession = sessions.find(s => s.id === currentSessionId) || sessions[0] || { id: '', title: '', messages: [], updatedAt: 0 };

  const updateSession = (sessionId: string, updater: (session: ChatSession) => ChatSession) => {
    setSessions(prev => prev.map(s => s.id === sessionId ? updater(s) : s));
  };

  // --- Handlers ---
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setPendingImage(base64);
      } catch (err) {
        console.error("Upload failed", err);
      }
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() && !pendingImage) return;
    
    const targetSessionId = currentSessionId || (sessions.length > 0 ? sessions[0].id : '');
    if (!targetSessionId) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: Date.now(),
      imageInput: pendingImage || undefined
    };

    const tempInput = input;
    const tempImage = pendingImage;
    setInput('');
    setPendingImage(null);

    const assistantMsgId = `a-${Date.now()}`;
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: 'Thinking...',
      timestamp: Date.now() + 1,
      isProcessing: true
    };

    updateSession(targetSessionId, s => {
      const newMessages = [...s.messages, userMsg, assistantMsg];
      let newTitle = s.title;
      if (s.messages.length === 0) {
        newTitle = tempInput.slice(0, 30) || (tempImage ? "Image Chat" : "New Chat");
      }
      return { ...s, messages: newMessages, title: newTitle, updatedAt: Date.now() };
    });

    setIsTyping(true);

    try {
      const classification = await classifyIntent(tempInput, !!tempImage);
      let finalContent = classification.replyText || "Processing...";
      let mediaOutput: ChatMessage['media'] = undefined;

      switch (classification.intent) {
        case 'IMAGE_GEN':
          const rawImg = await generateImage(classification.refinedPrompt);
          const watermarkedImg = await applyWatermark(rawImg);
          mediaOutput = { type: 'image', url: watermarkedImg, mimeType: 'image/png' };
          finalContent = `Zaroor! Ye rahi aapki image: "${classification.refinedPrompt}"`;
          break;

        case 'IMAGE_EDIT':
          if (tempImage) {
            const rawEdited = await editImage(tempImage, classification.refinedPrompt);
            const watermarkedEdited = await applyWatermark(rawEdited);
            mediaOutput = { type: 'image', url: watermarkedEdited, mimeType: 'image/png' };
            finalContent = `Image edit ho gayi hai!`;
          } else {
            finalContent = "Pehle ek image upload karein tabhi main edit kar paunga.";
          }
          break;

        case 'IMAGE_ANALYZE':
          if (tempImage) {
            finalContent = await analyzeImage(tempImage, tempInput);
          } else {
            finalContent = "Pehle image upload karein analysis ke liye.";
          }
          break;

        default:
          finalContent = await generateChatResponse(tempInput, currentSession.messages);
          break;
      }

      updateSession(targetSessionId, s => ({
        ...s,
        messages: s.messages.map(m => m.id === assistantMsgId ? {
          ...m,
          content: finalContent,
          media: mediaOutput,
          isProcessing: false
        } : m)
      }));

    } catch (error: any) {
      console.error(error);
      let errorText = "Maaf kijiye, kuch error aa gaya. Phir se try karein.";
      updateSession(targetSessionId, s => ({
        ...s,
        messages: s.messages.map(m => m.id === assistantMsgId ? {
          ...m,
          content: errorText,
          isProcessing: false
        } : m)
      }));
    } finally {
      setIsTyping(false);
    }
  };

  const handleLogin = () => {
    const mockUser: UserProfile = {
      id: '123',
      name: 'MK User',
      email: 'user@example.com',
      isGuest: false
    };
    setUser(mockUser);
    localStorage.setItem('mk_ai_user', JSON.stringify(mockUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('mk_ai_user');
  };

  const handleClearHistory = () => {
    if (confirm("Kya aap saari chat history delete karna chahte hain?")) {
      setSessions([]);
      localStorage.removeItem('mk_ai_history');
      createNewChat();
    }
  };

  return (
    <div className="flex h-full w-full bg-slate-950 overflow-hidden">
      <Sidebar 
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewChat={createNewChat}
        onClearHistory={handleClearHistory}
        user={user}
        onLogin={handleLogin}
        onLogout={handleLogout}
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      <main className="flex-1 flex flex-col min-w-0 h-full lg:ml-72 transition-all duration-300">
        <header className="lg:hidden h-14 glass-effect border-b border-slate-800 px-4 flex items-center justify-between z-30 flex-shrink-0">
          <button onClick={() => setIsSidebarOpen(true)} className="text-slate-400 p-2">
            <i className="fas fa-bars"></i>
          </button>
          <span className="font-bold text-lg text-white">{APP_NAME}</span>
          <div className="w-10"></div>
        </header>

        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scrollbar px-4 py-6 md:px-8 max-w-5xl mx-auto w-full"
        >
          {(!currentSession || !currentSession.messages || currentSession.messages.length === 0) ? (
            <div className="min-h-full flex flex-col items-center justify-center text-center px-4 space-y-6 py-12">
              <div className="w-20 h-20 bg-indigo-600/20 rounded-3xl flex items-center justify-center animate-pulse">
                <i className="fas fa-robot text-indigo-500 text-4xl"></i>
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-white">Main aapki kaise madad kar sakta hoon?</h2>
                <p className="text-slate-400 max-w-md mx-auto">
                  MK AI: Text, Images, and Smart Analysis in one place.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                {[
                  "Ek cute cat ki image bana do",
                  "Explain what MK AI can do",
                  "Is image ko analyze karo",
                  "Who is Mohtashim Khan?"
                ].map(suggestion => (
                  <button 
                    key={suggestion}
                    onClick={() => setInput(suggestion)}
                    className="p-4 bg-slate-900 border border-slate-800 rounded-xl text-left text-sm text-slate-300 hover:bg-slate-800 hover:border-slate-700 transition-all group"
                  >
                    <span className="group-hover:text-indigo-400 transition-colors">"{suggestion}"</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            currentSession.messages.map(m => (
              <MessageItem key={m.id} message={m} />
            ))
          )}
        </div>

        <div className="p-4 md:p-6 glass-effect border-t border-slate-800/50 flex-shrink-0">
          <div className="max-w-4xl mx-auto">
            {pendingImage && (
              <div className="mb-3 inline-block relative group">
                <img src={`data:image/png;base64,${pendingImage}`} alt="Preview" className="h-20 w-20 object-cover rounded-xl border-2 border-indigo-600" />
                <button 
                  onClick={() => setPendingImage(null)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full text-xs shadow-lg flex items-center justify-center"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="relative flex items-end gap-2 bg-slate-900 rounded-2xl border border-slate-700 p-2 shadow-2xl focus-within:border-indigo-500 transition-colors">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*" 
              />
              
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-slate-400 hover:text-indigo-400 transition-colors rounded-xl hover:bg-slate-800"
              >
                <i className="fas fa-plus-circle text-xl"></i>
              </button>

              <textarea 
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="MK AI se kuch bhi poochhein..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-slate-200 py-3 resize-none max-h-40 min-h-[44px]"
              />

              <button 
                type="submit"
                disabled={(!input.trim() && !pendingImage) || isTyping}
                className={`p-3 rounded-xl transition-all
                  ${(!input.trim() && !pendingImage) || isTyping ? 'bg-slate-800 text-slate-600' : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/30'}`}
              >
                <i className={`fas ${isTyping ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-lg`}></i>
              </button>
            </form>
            
            <p className="text-[10px] text-center text-slate-500 mt-2">
              Developed with ❤️ by {CREATOR_NAME}.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
