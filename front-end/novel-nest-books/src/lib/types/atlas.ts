export interface StoryChapter {
  title: string;
  /** The first date the text mentions, as written there: "3150 BC", "16th century". */
  when: string | null;
  text: string;
  image: { src: string; caption: string; page: string } | null;
}

export interface LandStory {
  chapters: StoryChapter[];
  source: string;
}
