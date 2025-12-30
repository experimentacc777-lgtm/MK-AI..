
import React from 'react';
import { ChatSession, UserProfile } from '../types.ts';
import { APP_NAME } from '../constants.ts';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onClearHistory: () => void;
  user: UserProfile | null;
  onLogin: () => void;
  onLogout: () => void;
  isOpen: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  sessions, currentSessionId, onSelectSession, onNewChat, onClearHistory, user, onLogin, onLogout, isOpen, onToggle 
}) => {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={onToggle}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`fixed top-0 left-0 bottom-0 z-50 w-72 bg-slate-900 border-r border-slate-800 transition-transform duration-300 flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        
        {/* Header */}
        <div className="p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <i className="fas fa-robot text-white text-lg"></i>
            </div>
            <h1 className="font-bold text-xl tracking-tight text-white">{APP_NAME}</h1>
          </div>
          <button onClick={onToggle} className="lg:hidden text-slate-400 hover:text-white p-2">
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Action Button */}
        <div className="p-4">
          <button 
            onClick={onNewChat}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl py-3 border border-slate-700 transition-all font-medium"
          >
            <i className="fas fa-plus text-xs"></i>
            New Chat
          </button>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-3 space-y-1">
          <div className="px-2 pt-2 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Recent Chats
          </div>
          {sessions.length === 0 ? (
            <div className="p-4 text-center text-slate-500 text-sm">No history yet</div>
          ) : (
            sessions.map(session => (
              <button
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`w-full text-left px-3 py-3 rounded-xl flex items-center gap-3 transition-colors group
                  ${session.id === currentSessionId ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-600/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
              >
                <i className={`fas fa-comment-dots text-sm ${session.id === currentSessionId ? 'text-indigo-400' : 'text-slate-600'}`}></i>
                <span className="flex-1 truncate text-sm font-medium">{session.title}</span>
              </button>
            ))
          )}
        </div>

        {/* Footer Area */}
        <div className="mt-auto p-4 border-t border-slate-800 space-y-4">
          {user ? (
            <div className="flex items-center gap-3 px-1">
              <img src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=6366f1&color=fff`} className="w-9 h-9 rounded-full border border-slate-700" alt="User" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                <button onClick={onLogout} className="text-xs text-slate-500 hover:text-red-400 transition-colors">Sign out</button>
              </div>
            </div>
          ) : (
            <button 
              onClick={onLogin}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-2.5 transition-all text-sm font-semibold shadow-lg shadow-indigo-600/20"
            >
              <i className="fab fa-google"></i>
              Login with Google
            </button>
          )}

          <button 
            onClick={onClearHistory}
            className="w-full text-left px-3 py-2 text-xs text-slate-500 hover:text-red-400 transition-colors flex items-center gap-2"
          >
            <i className="fas fa-trash-alt"></i>
            Clear all history
          </button>
          
          <div className="text-[10px] text-center text-slate-600 pb-2">
            Powered by Mohtashim Khan
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
