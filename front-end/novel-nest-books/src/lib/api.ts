import { supabase } from './supabase';
import type { Access, ChapterPage, MarkedPage, ShelfBook } from './types/reading';

/** Supabase reports an unreachable server as a bare "Failed to fetch". */
const authMessage = (error: { name: string; message: string }) =>
  error.name === 'AuthRetryableFetchError'
    ? "We can't reach the sign-in service right now. Please try again in a little while."
    : error.message;

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

class ApiClient {
  private baseURL: string;
  private _token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    if (typeof window !== 'undefined') {
      this._token = localStorage.getItem('token');
    }
  }

  get token() {
    if (typeof window !== 'undefined' && !this._token) {
      this._token = localStorage.getItem('token');
    }
    return this._token;
  }

  setToken(token: string) {
    this._token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  clearToken() {
    this._token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    // Always get the freshest token from Supabase instead of stale localStorage
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token || this.token; // Fallback to legacy token if needed

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(authMessage(error));
    
    // Set token for legacy api compatibility
    if (data.session) {
      this.setToken(data.session.access_token);
    }

    return {
      user: data.user,
      token: data.session?.access_token,
    };
  }

  async register(email: string, password: string, name: string) {
    const { data, error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        data: { name },
        emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/welcome` : undefined
      }
    });
    if (error) throw new Error(authMessage(error));
    // For a confirmed address Supabase sends no email and answers with a user that has no identities.
    if (data.user?.identities?.length === 0) throw new Error('Email is already registered');

    return { user: data.user, session: data.session };
  }

  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) return null;
      
      // Fetch extended user profile from DB
      const dbUser = await this.request<any>('/user/me');
      return dbUser;
    } catch {
      return null;
    }
  }

  async logout() {
    this.clearToken();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    return { message: 'Logged out successfully' };
  }

  // --- Users ---
  async getUsers() {
    return this.request<any[]>('/users');
  }

  async updateProfile(data: { name?: string; avatarUrl?: string }) {
    return this.request<any>('/user/update', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // --- Posts ---
  async getPosts() {
    return this.request<any[]>('/posts');
  }

  async createPost(content: string) {
    return this.request<any>('/posts', {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async togglePostLike(postId: string) {
    return this.request<{ liked: boolean }>(`/posts/${postId}/like`, {
      method: 'POST',
    });
  }

  async getPostComments(postId: string) {
    return this.request<any[]>(`/posts/${postId}/comments`);
  }

  async createPostComment(postId: string, content: string) {
    return this.request<any>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  // --- Books ---
  async getBooks() {
    return this.request<any[]>('/books');
  }

  async getBook(id: string) {
    return this.request<any>(`/books/${id}`);
  }

  async createBook(book: any) {
    return this.request<any>('/books', {
      method: 'POST',
      body: JSON.stringify(book),
    });
  }

  async updateBook(id: string, book: any) {
    return this.request<any>(`/books/${id}`, {
      method: 'PUT',
      body: JSON.stringify(book),
    });
  }

  async deleteBook(id: string) {
    return this.request<void>(`/books/${id}`, { method: 'DELETE' });
  }

  // --- Reading ---
  async getAccess(bookId: string) {
    return this.request<Access>(`/books/${bookId}/read`);
  }

  async getChapter(bookId: string, chapter: number) {
    return this.request<ChapterPage>(`/books/${bookId}/read?chapter=${chapter}`);
  }

  async getShelf() {
    return this.request<ShelfBook[]>('/reading');
  }

  async savePlace(bookId: string, page: number, progress: number) {
    return this.request<{ page: number; progress: number }>(`/reading/${bookId}`, {
      method: 'PUT',
      body: JSON.stringify({ page, progress }),
      keepalive: true, // Still arrives when the reader closes the tab
    });
  }

  async getMarks() {
    return this.request<MarkedPage[]>('/reading/marks');
  }

  async markPage(bookId: string, page: number, marked: boolean) {
    return this.request<{ marked: boolean }>('/reading/marks', {
      method: 'PUT',
      body: JSON.stringify({ bookId, page, marked }),
    });
  }

  async removeFromShelf(bookId: string) {
    return this.request<{ success: boolean }>(`/reading/${bookId}`, { method: 'DELETE' });
  }

  // Messages endpoints
  async getChannels() {
    return this.request<any[]>('/messages/channels');
  }

  async getChannelMessages(channelId: string) {
    return this.request<any[]>(`/messages/channel/${channelId}`);
  }

  async sendMessage(channelId: string, content: string) {
    return this.request<any>('/messages/send', {
      method: 'POST',
      body: JSON.stringify({ channelId, content }),
    });
  }

  async editMessage(messageId: string, content: string) {
    return this.request<any>(`/messages/${messageId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
  }

  async deleteMessage(messageId: string) {
    return this.request<void>(`/messages/${messageId}`, { method: 'DELETE' });
  }

  async addReaction(messageId: string, emoji: string) {
    return this.request<any>(`/messages/${messageId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  }

  // Relationships endpoints
  async getFollowers() {
    return this.request<any[]>('/relationships/followers');
  }

  async getFollowing() {
    return this.request<any[]>('/relationships/following');
  }

  async followUser(userId: string) {
    return this.request<any>('/relationships/follow', {
      method: 'POST',
      body: JSON.stringify({ following_id: userId }),
    });
  }

  async unfollowUser(userId: string) {
    return this.request<void>('/relationships/unfollow', {
      method: 'DELETE',
      body: JSON.stringify({ following_id: userId }),
    });
  }

  // Friendships endpoints
  async getFriendships() {
    return this.request<any[]>('/relationships/friends');
  }

  async sendFriendRequest(targetUserId: string) {
    return this.request<any>('/relationships/friends', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
  }

  async updateFriendRequest(friendshipId: string, action: 'accepted' | 'rejected') {
    return this.request<any>('/relationships/friends', {
      method: 'PUT',
      body: JSON.stringify({ friendshipId, action }),
    });
  }

  // Direct Messaging
  async startDirectMessage(targetUserId: string) {
    return this.request<any>('/messages/channels/dm', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
  }

  // User management endpoints
  async requestPasswordReset(email: string) {
    return this.request<{ message: string }>('/user/request-password-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resendEmailVerification(email: string) {
    return this.request<{ message: string }>('/user/resend-email-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // --- Communities ---
  async getCommunities() {
    return this.request<any[]>('/communities');
  }

  async createCommunity(name: string, description: string) {
    return this.request<any>('/communities', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
  }

  async getCommunityChannels(communityId: string) {
    return this.request<any[]>(`/communities/${communityId}/channels`);
  }

  async createCommunityChannel(communityId: string, name: string, description: string, type: 'text' | 'voice') {
    return this.request<any>(`/communities/${communityId}/channels`, {
      method: 'POST',
      body: JSON.stringify({ name, description, type }),
    });
  }

  // Voice channel endpoints
  async getVoiceChannels() {
    return this.request<any[]>('/channel');
  }

  async getVoiceChannel(channelId: string) {
    return this.request<any>(`/channel/${channelId}`);
  }

  async createVoiceChannel(channel: { name: string; description?: string }) {
    return this.request<any>('/channel', {
      method: 'POST',
      body: JSON.stringify(channel),
    });
  }

  // --- Playground / Chess ---
  async getChessMatches() {
    return this.request<any[]>('/playground/chess/matches');
  }

  async createChessMatch() {
    return this.request<any>('/playground/chess/matches', {
      method: 'POST',
    });
  }

  async getChessMatch(id: string) {
    return this.request<any>(`/playground/chess/matches/${id}`);
  }

  async updateChessMatch(id: string, updates: { fen?: string; pgn?: string; status?: string; winnerId?: string }) {
    return this.request<any>(`/playground/chess/matches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);