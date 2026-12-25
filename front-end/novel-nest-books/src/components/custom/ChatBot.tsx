'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { isFullScreenPath } from './navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import ReactMarkdown from 'react-markdown';

type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export default function ChatBot() {
  const { isAuthenticated } = useAuth(); // signed-in phones have a tab bar to stay clear of
  const fullScreen = isFullScreenPath(usePathname());
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hi there! I'm NestBot... I can help you navigate NovelNest or recommend some great books we have available. How can I help?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    // Check initially
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: input.trim() };
    const newMessages = [...messages, userMsg];

    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();
      setMessages([...newMessages, { role: 'assistant', content: data.content }]);
    } catch (error) {
      console.error(error);
      setMessages([...newMessages, { role: 'assistant', content: "Sorry, I'm having trouble connecting to my brain right now. Please try again later!" }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (fullScreen) return null;

  return (
    <motion.div 
      className={`fixed right-4 md:right-6 md:bottom-6 z-40 flex flex-col items-end ${isAuthenticated ? 'bottom-[88px]' : 'bottom-4'}`}
      drag={!isMobile}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="mb-4"
          >
            <Card className="w-[calc(100vw-32px)] sm:w-96 h-[520px] max-h-[calc(100dvh-190px)] flex flex-col py-0 gap-0 shadow-2xl overflow-hidden">
              {/* Header */}
              <div 
                className={`flex items-center justify-between nest-leather p-4 text-[#fbeed6] ${!isMobile ? 'cursor-move' : ''}`}
                onPointerDown={(e) => {
                  if (!isMobile) dragControls.start(e);
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-[#fffaf0] flex items-center justify-center overflow-hidden">
                    <Image src="/novelnest.png" alt="NestBot" width={36} height={29} />
                  </div>
                  <div>
                    <h3 className="text-lg leading-tight">NestBot</h3>
                    <p className="text-xs text-gold font-medium">Online</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" aria-label="Close NestBot" className="rounded-full" onClick={() => setIsOpen(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Chat Area */}
              <div 
                className="flex-1 p-4 overflow-y-auto"
                onPointerDownCapture={(e) => e.stopPropagation()}
                onWheelCapture={(e) => e.stopPropagation()}
                onTouchStartCapture={(e) => e.stopPropagation()}
              >
                <div className="space-y-4">
                  {messages.map((msg, idx) => (
                    <div key={idx} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center overflow-hidden shrink-0 mt-1 ${msg.role === 'user' ? 'bg-secondary' : ''}`}>
                        {msg.role === 'user' ? <User className="w-3 h-3" /> : <Image src="/novelnest.png" alt="NestBot" width={24} height={24} />}
                      </div>
                      <div className={`text-sm p-3 rounded-2xl max-w-[80%] leading-relaxed overflow-hidden ${msg.role === 'user'
                          ? 'bg-primary text-primary-foreground rounded-tr-sm'
                          : 'bg-muted rounded-tl-sm border border-border'
                        }`}>
                        {msg.role === 'user' ? (
                          <div dir="auto">{msg.content}</div>
                        ) : (
                          <div dir="auto">
                            <ReactMarkdown 
                              components={{
                                p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                                strong: ({node, ...props}) => <strong className="font-bold text-foreground" {...props} />,
                                em: ({node, ...props}) => <em className="italic" {...props} />,
                                ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-2 space-y-1" {...props} />,
                                ol: ({node, ...props}) => <ol className="list-decimal pl-6 mb-2 space-y-1" {...props} />,
                                li: ({node, ...props}) => <li className="mb-1" {...props} />,
                                h1: ({node, ...props}) => <h1 className="text-lg font-bold mb-2 mt-4" {...props} />,
                                h2: ({node, ...props}) => <h2 className="text-base font-bold mb-2 mt-3" {...props} />,
                                h3: ({node, ...props}) => <h3 className="text-sm font-bold mb-1 mt-2" {...props} />,
                              }}
                            >
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-2">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center overflow-hidden shrink-0 mt-1">
                        <Image src="/novelnest.png" alt="NestBot" width={24} height={24} />
                      </div>
                      <div className="text-sm p-3 rounded-2xl bg-muted rounded-tl-sm border border-border flex gap-1 items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Input Area */}
              <form onSubmit={sendMessage} className="p-3 bg-background border-t border-border flex gap-2">
                <Input
                  placeholder="Ask for a book recommendation..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="rounded-full px-4 text-sm"
                  disabled={isLoading}
                />
                <Button type="submit" size="icon" aria-label="Send" className="rounded-full size-11 shrink-0" disabled={!input.trim() || isLoading}>
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close NestBot' : 'Ask NestBot'}
        onPointerDown={(e) => {
          if (!isMobile) dragControls.start(e);
        }}
        className={`w-14 h-14 rounded-full bg-primary text-gold shadow-xl flex items-center justify-center hover:bg-primary/90 transition-colors border-2 border-gold ${!isMobile ? 'cursor-move' : ''}`}
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </motion.button>
    </motion.div>
  );
}
