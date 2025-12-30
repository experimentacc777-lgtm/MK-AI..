
import React from 'react';
import { ChatMessage } from '../types.ts';
import { downloadMedia } from '../services/utils.ts';

interface MessageItemProps {
  message: ChatMessage;
}

const MessageItem: React.FC<MessageItemProps> = ({ message }) => {
  const isAssistant = message.role === 'assistant';

  const handleDownload = () => {
    if (message.media) {
      downloadMedia(message.media.url, `mk_ai_${message.media.type}_${Date.now()}`);
    }
  };

  return (
    <div className={`flex w-full mb-6 ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div className={`flex max-w-[85%] md:max-w-[70%] ${isAssistant ? 'flex-row' : 'flex-row-reverse'}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-bold
          ${isAssistant ? 'bg-indigo-600 mr-3' : 'bg-slate-700 ml-3'}`}>
          {isAssistant ? 'MK' : 'You'}
        </div>

        {/* Content Bubble */}
        <div className="flex flex-col">
          <div className={`px-4 py-3 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed
            ${isAssistant ? 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700' : 'bg-indigo-600 text-white rounded-tr-none'}`}>
            
            {/* Input Image Preview (for user uploads) */}
            {message.imageInput && !isAssistant && (
              <div className="mb-3 rounded-lg overflow-hidden border border-white/20">
                <img src={`data:image/png;base64,${message.imageInput}`} alt="Uploaded" className="max-h-60 w-auto object-contain mx-auto" />
              </div>
            )}

            {/* Main Text Content */}
            <div className="whitespace-pre-wrap break-words">
              {message.content}
              {message.isProcessing && (
                <span className="inline-flex ml-2 items-center gap-1">
                  <span className="w-1 h-1 bg-current rounded-full animate-bounce"></span>
                  <span className="w-1 h-1 bg-current rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1 h-1 bg-current rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </span>
              )}
            </div>

            {/* Generated Media Result */}
            {message.media && (
              <div className="mt-4 relative group">
                <div className="rounded-xl overflow-hidden border border-slate-600 bg-black/30">
                  {message.media.type === 'image' ? (
                    <img src={message.media.url} alt="Generated" className="w-full h-auto object-contain" />
                  ) : (
                    <video controls src={message.media.url} className="w-full h-auto" />
                  )}
                </div>
                
                {/* Download Button Overlay */}
                <button 
                  onClick={handleDownload}
                  className="absolute top-2 right-2 p-2 bg-slate-900/80 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-800"
                  title="Download"
                >
                  <i className="fas fa-download"></i>
                </button>
              </div>
            )}
          </div>
          
          <span className="text-[10px] text-slate-500 mt-1 px-1">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
