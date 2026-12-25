"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/lib/supabase";
import { RealtimeChannel } from "@supabase/supabase-js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  MoreVertical,
  Smile,
  Edit2,
  Trash2,
  MessageSquare,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Channel, Message } from "@/lib/types";
import PageLoader from "@/components/custom/PageLoader";
import PageTitle from "@/components/custom/PageTitle";
import { useChannels, useChannelMessages, useMessages } from "@/lib/hooks/useMessages";

export default function Messages() {
  const { user, isAuthenticated } = useAuth();
  const { data: channels = [], isLoading: channelsLoading } = useChannels();
  const [selectedChannel, setSelectedChannel] = useState<string>("");
  const [newMessage, setNewMessage] = useState<string>("");
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [editingMessage, setEditingMessage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>(null);
  
  const { data: messages = [], isLoading: messagesLoading } = useChannelMessages(selectedChannel);
  const { sendMessage, editMessage, deleteMessage, addReaction, isSending } = useMessages(selectedChannel);

  // Set first channel as default when channels load
  useEffect(() => {
    if (channels.length > 0 && !selectedChannel) {
      setSelectedChannel(channels[0].id);
    }
  }, [channels, selectedChannel]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Setup Supabase Realtime
  useEffect(() => {
    if (!selectedChannel) return;

    const newChannel = supabase.channel(`room:${selectedChannel}`);

    newChannel
      .on('presence', { event: 'sync' }, () => {
        const state = newChannel.presenceState();
        const typing = new Set<string>();
        for (const id in state) {
          // @ts-ignore
          if (state[id][0]?.isTyping) typing.add(state[id][0].user);
        }
        setTypingUsers(typing);
      })
      .subscribe();

    setChannel(newChannel);

    return () => {
      supabase.removeChannel(newChannel);
    };
  }, [selectedChannel]);

  if (!isAuthenticated) {
    return (
      <>
        <PageTitle title="Messages" icon={<MessageSquare />} />
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Please log in to view messages</div>
        </div>
      </>
    );
  }

  function scrollToBottom() {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }

  const handleTyping = () => {
    if (!channel || !selectedChannel || !user) return;

    channel.track({ user: user.email || user.id, isTyping: true });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      channel.track({ user: user.email || user.id, isTyping: false });
    }, 2000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !selectedChannel) return;

    try {
      if (editingMessage) {
        await editMessage({ messageId: editingMessage, content: newMessage });
        setEditingMessage(null);
      } else {
        await sendMessage(newMessage);
      }
      setNewMessage("");
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await deleteMessage(messageId);
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleAddReaction = async (messageId: string, emoji: string) => {
    try {
      await addReaction({ messageId, emoji });
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <PageTitle title="Messages" icon={<MessageSquare />} />
        <Select value={selectedChannel} onValueChange={setSelectedChannel}>
          <SelectTrigger aria-label="Channel" className="w-full sm:w-[220px] bg-card">
            <SelectValue placeholder="Select a channel">
              {channels.find((c) => c.id === selectedChannel)?.name}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {channels.map((channel) => (
              <SelectItem key={channel.id} value={channel.id}>
                {channel.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card rounded-2xl border flex flex-col overflow-hidden h-[calc(100dvh-390px)] sm:h-[calc(100dvh-330px)] md:h-[calc(100dvh-260px)] min-h-80">
        <div className="grow min-h-0 overflow-y-auto" ref={scrollRef}>
          {messagesLoading ? (
            <PageLoader label="Opening the letters..." />
          ) : (
            <div className="space-y-4 p-4">
              {messages.length === 0 && (
                <p className="py-16 text-center text-muted-foreground">No letters here yet. Write the first one.</p>
              )}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start gap-2 ${
                    message.userId === user?.id ? "flex-row-reverse" : ""
                  }`}
                >
                  <Avatar className="w-8 h-8">
                    <AvatarImage
                      src={message.user?.avatarUrl || `https://avatar.vercel.sh/${message.user?.email || message.userId}`}
                    />
                    <AvatarFallback>
                      {message.user?.name?.[0] ||
                        message.user?.email?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-1 max-w-[80%] md:max-w-[60%]">
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        message.userId === user?.id
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-muted rounded-tl-sm"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-medium">
                          {message.user?.name ||
                            message.user?.email || 'Anonymous'}
                        </div>
                        {message.userId === user?.id && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0" aria-label="Message options">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditingMessage(message.id);
                                  setNewMessage(message.content);
                                }}
                              >
                                <Edit2 className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteMessage(message.id)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                      <div dir="auto">{message.content}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="text-xs opacity-70">
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </div>
                        {message.updatedAt !== message.createdAt && (
                          <span className="text-xs opacity-70">(edited)</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {typingUsers.size > 0 && (
                <div className="text-sm text-muted-foreground">
                  {Array.from(typingUsers).join(", ")} typing...
                </div>
              )}
            </div>
          )}
        </div>
        <form onSubmit={handleSendMessage} className="p-4 border-t">
          <div className="flex gap-2">
            <Input
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping();
              }}
              aria-label="Message"
              placeholder="Write a message"
              className="flex-1"
              disabled={isSending}
            />
            <Button type="submit" className="h-11" disabled={!newMessage.trim() || isSending}>
              {isSending ? "Sending..." : editingMessage ? "Save" : "Send"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
