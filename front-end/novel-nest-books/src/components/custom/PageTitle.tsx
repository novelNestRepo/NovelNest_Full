import React from "react";

/** One lit room per section, painted by someone long out of copyright. */
const ROOMS = {
  books: { src: "bookworm", position: "50% 30%", color: "#1f5a4c" },
  bookmarks: { src: "girl", position: "50% 30%", color: "#2c4a7c" },
  history: { src: "scribe", position: "50% 40%", color: "#7f2c2f" },
  community: { src: "hariri", position: "50% 85%", color: "#8a5426" },
  playground: { src: "cairo", position: "50% 45%", color: "#5a2a4c" },
  trivia: { src: "philosopher", position: "35% 60%", color: "#5a2a4c" },
};

const PageTitle = ({
  title,
  icon,
  room,
  note,
}: {
  title: string;
  icon: React.ReactNode;
  room?: keyof typeof ROOMS;
  note?: string;
}) => {
  if (room) {
    const { src, position, color } = ROOMS[room];
    return (
      <div className="nest-banner nest-leather" style={{ "--c": color } as React.CSSProperties}>
        <div className="nest-banner-words">
          <h1>{title}</h1>
          {note && <p>{note}</p>}
        </div>
        <div className="nest-window" aria-hidden>
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/${src}.webp`} alt="" style={{ objectPosition: position }} />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="bg-primary text-gold p-2.5 rounded-full" aria-hidden>{icon}</div>
      <h1 className="text-3xl md:text-4xl tracking-tight">{title}</h1>
    </div>
  );
};

export default PageTitle;
