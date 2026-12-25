"use client";

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, BookMarked, Users, Pen } from "lucide-react";
import { Book } from "@/lib/types";
import PageLoader from "@/components/custom/PageLoader";
import ProfileBooksGrid from "@/components/custom/ProfileBooksGrid";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { apiClient } from "@/lib/api";
import { toast } from "sonner";

import { useAuth } from "@/lib/hooks/useAuth";
import { useRouter } from "next/navigation";

// Stats are hardcoded for now until backend is fully integrated
const userStats = {
  booksRead: 12,
  booksGoal: 50,
  following: 5,
};

const books: Book[] = [
  {
    id: "1",
    title: "The Adventures of Sherlock Holmes",
    author: "Arthur Conan Doyle",
    coverUrl: "https://m.media-amazon.com/images/I/71tvs98+5vL.jpg",
    description:
      "A collection of twelve detective stories featuring the brilliant Sherlock Holmes and his loyal friend Dr. Watson as they solve baffling mysteries in Victorian London.",
  },
  {
    id: "2",
    title: "Fire & Blood",
    author: "George R.R. Martin",
    coverUrl:
      "https://upload.wikimedia.org/wikipedia/en/c/c2/Fire_%26_Blood_%282018%29_hardcover.jpg",
    description:
      "A comprehensive history of House Targaryen, chronicling the dynasty's rise to power in Westeros, their reign, and the civil war that nearly destroyed them, set 300 years before the events of A Song of Ice and Fire.",
  },
  {
    id: "3",
    title: "The Midnight Library",
    author: "Matt Haig",
    coverUrl:
      "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1602190253i/52578297.jpg",
    description:
      "Between life and death there is a library, and within that library, the shelves go on forever. Every book provides a chance to try another life you could have lived.",
  },
  {
    id: "4",
    title: "The Philosopher's Stone",
    author: "J.K. Rowling",
    coverUrl:
      "https://m.media-amazon.com/images/I/81iqZ2HHD-L._AC_UF1000,1000_QL80_.jpg",
    description:
      "Harry Potter discovers he's a famous wizard, enrolls in Hogwarts School of Witchcraft and Wizardry, and faces the dark wizard who killed his parents in this magical coming-of-age adventure.",
  },
  {
    id: "5",
    title: "A Game of Thrones",
    author: "George R.R. Martin",
    coverUrl:
      "https://m.media-amazon.com/images/I/91dSMhdIzTL._AC_UF1000,1000_QL80_.jpg",
    description:
      "The first book in the epic fantasy series A Song of Ice and Fire, where noble families fight for control of the Iron Throne in a land where summers span decades and winters can last a lifetime.",
  },
  {
    id: "6",
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    coverUrl:
      "https://m.media-amazon.com/images/I/710+HcoP38L._AC_UF1000,1000_QL80_.jpg",
    description:
      "Bilbo Baggins, a respectable hobbit, embarks on an unexpected adventure with a group of dwarves to reclaim their mountain home from the dragon Smaug in this beloved fantasy classic.",
  },
];

const activity = {
  data: [
    { type: "startedReading", item: "The Midnight Library", time: "Yesterday" },
    {
      type: "finishedReading",
      item: "The Philosopher's Stone",
      time: "2 days ago",
    },
    { type: "readFor", item: "45 minutes", time: "5 days ago" },
  ],
};

const Profile = () => {
  const [activeTab, setActiveTab] = useState("currently-reading");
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
              {user.role === 'owner' ? 'Platform Owner' : user.role === 'admin' ? 'Librarian (Admin)' : 'Reader'} •{" "}
              {userStats.booksRead} books read this year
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
              <div className="text-center">
                <p className="font-serif text-4xl text-primary">
                  {userStats.booksRead}
                </p>
                <p className="text-muted-foreground text-sm">Books</p>
              </div>
              <div className="text-center border-x px-4">
                <p className="font-serif text-4xl text-primary">
                  {userStats.following}
                </p>
                <p className="text-muted-foreground text-sm">Following</p>
              </div>
              <div className="text-center">
                <p className="font-serif text-4xl text-primary">18K</p>
                <p className="text-muted-foreground text-sm">Minutes</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        <div className="w-full lg:w-2/3">
          {/* Book Tabs */}
          <Tabs
            defaultValue="currently-reading"
            className="w-full"
            onValueChange={setActiveTab}
          >
            <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
              <h2 className="text-2xl">My Books</h2>
              <TabsList>
                <TabsTrigger value="currently-reading">Reading</TabsTrigger>
                <TabsTrigger value="want-to-read">Want to Read</TabsTrigger>
                <TabsTrigger value="read">Finished</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="currently-reading">
              <ProfileBooksGrid content={books} />
            </TabsContent>
          </Tabs>
        </div>
        <div className="w-full lg:w-1/3 space-y-10">
          <div className="bg-card p-6 rounded-2xl border space-y-4">
            <h2 className="text-2xl">
              {new Date().getFullYear()} Reading Challenge
            </h2>

            <div className="space-y-2">
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>
                    {userStats.booksRead} of{" "}
                    {userStats.booksGoal} books
                  </span>
                  <span className="text-primary">
                    {(
                      (userStats.booksRead /
                        userStats.booksGoal) *
                      100
                    ).toFixed()}
                    %
                  </span>
                </div>
                <Progress value={69} className="h-2" />
                <p className="text-muted-foreground text-sm">
                  {userStats.booksGoal -
                    userStats.booksRead}{" "}
                  books left to reach your goal
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>18,456 of 25,000 minutes</span>
                  <span className="text-primary">74%</span>
                </div>
                <Progress value={74} className="h-2" />
                <p className="text-muted-foreground text-sm">
                  6,544 minutes left to reach your goal
                </p>
              </div>
            </div>
          </div>
          <section className="mb-4">
            <h2 className="text-2xl mb-2">
              Recent Activity
            </h2>

            <div className="space-y-2">
              {activity.data.map((a, index) => (
                <Card key={index}>
                  <CardContent className="flex gap-4 items-center">
                    <div className="bg-primary rounded-full p-2.5 h-min">
                      <BookOpen size={18} className="text-gold" />
                    </div>
                    <div>
                      <p>
                        {a.type === "startedReading"
                          ? "Started Reading "
                          : a.type === "finishedReading"
                          ? "Finished Reading "
                          : "Read for "}
                        <span className="font-medium">{a.item}</span>
                      </p>
                      <p className="text-muted-foreground text-sm">
                        2 days ago
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Profile;
