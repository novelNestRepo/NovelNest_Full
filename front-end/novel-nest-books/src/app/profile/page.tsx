"use client";

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Users, Pen } from "lucide-react";
import PageLoader from "@/components/custom/PageLoader";
import ShelfCard from "@/components/custom/ShelfCard";
import ShelfGate from "@/components/custom/ShelfGate";
import { isFinished, isReading, isSaved, useShelf } from "@/lib/hooks/useReading";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { apiClient } from "@/lib/api";
import { toast } from "sonner";

import { useAuth } from "@/lib/hooks/useAuth";
import { useRouter } from "next/navigation";

const Profile = () => {
  const { shelf } = useShelf();
  const reading = shelf.filter(isReading);
  const finished = shelf.filter(isFinished);
  const saved = shelf.filter(isSaved);
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name || "");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      let newAvatarUrl = user?.avatarUrl;

      if (editFile) {
        // Upload to Supabase Storage
        const fileExt = editFile.name.split('.').pop();
        const fileName = `${user?.id}-${Math.random()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, editFile, { upsert: true });
          
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);
          
        newAvatarUrl = publicUrl;
      }

      await apiClient.updateProfile({ name: editName, avatarUrl: newAvatarUrl });
      
      toast.success('Profile updated successfully!');
      setIsEditModalOpen(false);
      refreshUser(); // Refresh user context without reload
    } catch (error) {
      console.error(error);
      toast.error('Failed to update profile.');
    } finally {
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user)) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading || !mounted) {
    return <PageLoader />;
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="space-y-10">
      <div className="relative overflow-hidden rounded-2xl border bg-card p-6 md:p-8 pt-28 sm:pt-40 md:pt-44 flex flex-col lg:flex-row items-center lg:items-end gap-6">
        <div className="absolute inset-x-0 top-0 h-40 sm:h-36 bg-[url(/landing/sky.webp)] bg-cover bg-[50%_70%]" aria-hidden />
        <div className="relative flex-1 flex flex-col sm:flex-row gap-4 items-center sm:items-start text-center sm:text-left">
          <Avatar
            className="w-32 h-32 border-4 border-card sm:-mt-20"
          >
            <AvatarImage
              className="object-cover"
              src={user.avatarUrl || `https://avatar.vercel.sh/${user.email}`}
            />
            <AvatarFallback className="bg-primary text-gold font-serif text-5xl uppercase">
              {user.name?.[0] || user.email?.[0]}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 px-2">
            <h1 className="text-4xl tracking-tight" dir="auto">
              {user.name || 'Anonymous User'}
            </h1>
            <p className="text-muted-foreground mb-1">
              {user.role === 'owner' ? 'Platform Owner' : user.role === 'admin' ? 'Librarian (Admin)' : 'Reader'}
            </p>
            <p className="text-xs text-muted-foreground mb-4" suppressHydrationWarning>
              Joined {new Date(user.createdAt || Date.now()).toLocaleDateString()} • {user.email}
            </p>
            <div className="flex gap-2 justify-center sm:justify-start">
              <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2" onClick={() => setEditName(user.name || "")}>
                    <Pen size={16} />
                    <span>Edit Profile</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Profile</DialogTitle>
                    <DialogDescription>
                      Update your display name and profile picture.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleUpdateProfile} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Display Name</Label>
                      <Input 
                        id="name" 
                        value={editName} 
                        onChange={(e) => setEditName(e.target.value)} 
                        placeholder="Your Name" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="avatar">Profile Picture</Label>
                      <Input 
                        id="avatar" 
                        type="file" 
                        accept="image/*"
                        onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" type="button" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
                      <Button type="submit" disabled={isUpdating}>
                        {isUpdating ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => router.push('/community')}>
                <Users size={16} />
                <span>Friends</span>
              </Button>
            </div>
          </div>
        </div>
        <div className="relative w-full lg:w-auto">
          <div>
            <div className="grid grid-cols-3 gap-6">
              {[["Reading", reading], ["Finished", finished], ["Saved", saved]].map(([label, books]) => (
                <div key={label as string} className="text-center">
                  <p className="font-serif text-4xl text-primary">{books.length}</p>
                  <p className="text-muted-foreground text-sm">{label as string}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section>
        <h2 className="mb-5 text-2xl">My books</h2>
        <ShelfGate empty="Your shelf is empty. Pick a book and it will stand here.">
          <Tabs defaultValue="reading">
            <TabsList className="mb-5">
              <TabsTrigger value="reading">Reading</TabsTrigger>
              <TabsTrigger value="saved">Want to read</TabsTrigger>
              <TabsTrigger value="finished">Finished</TabsTrigger>
            </TabsList>
            {Object.entries({ reading, saved, finished }).map(([tab, books]) => (
              <TabsContent key={tab} value={tab}>
                <div className="nest-stagger grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {books.map((book) => <ShelfCard key={book.bookId} book={book} />)}
                </div>
                {!books.length && <p className="py-12 text-center text-muted-foreground">Nothing here yet.</p>}
              </TabsContent>
            ))}
          </Tabs>
        </ShelfGate>
      </section>
    </div>
  );
};

export default Profile;
