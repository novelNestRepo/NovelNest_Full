export type Chapter = {
  year: string;
  place: string;
  title: string;
  text: string;
  image: string;
  focus: string;
  credit: string;
};

export const CHAPTERS: Chapter[] = [
  {
    year: "1237",
    place: "Basra",
    title: "Shelves full of voices",
    text: "Readers sit shoulder to shoulder beneath stacked books, listening. In the world of the Maqamat, a library is a place to talk.",
    image: "/landing/hariri.webp",
    focus: "50% 60%",
    credit: "Yahya al-Wasiti, Maqamat al-Hariri, 1237",
  },
  {
    year: "c. 1475",
    place: "Messina",
    title: "A room built for reading",
    text: "Saint Jerome gets a study of his own: a desk, a few shelves, somewhere to leave his shoes. Everything else can wait outside.",
    image: "/landing/jerome.webp",
    focus: "50% 55%",
    credit: "Antonello da Messina, Saint Jerome in His Study",
  },
  {
    year: "1632",
    place: "Amsterdam",
    title: "Time to think",
    text: "The window glows, the stairs wind up into the dark. Half of reading happens after you look up from the page.",
    image: "/landing/philosopher.webp",
    focus: "42% 50%",
    credit: "Rembrandt, Philosopher in Meditation",
  },
  {
    year: "c. 1668",
    place: "Delft",
    title: "One hand on the world",
    text: "An open book on the table, a globe under the fingertips. The page is where the journey starts.",
    image: "/landing/astronomer.webp",
    focus: "50% 45%",
    credit: "Johannes Vermeer, The Astronomer",
  },
  {
    year: "c. 1850",
    place: "Munich",
    title: "Just one more book",
    text: "One in each hand, one under the arm, one between the knees. We know the feeling.",
    image: "/landing/bookworm.webp",
    focus: "50% 38%",
    credit: "Carl Spitzweg, The Bookworm",
  },
  {
    year: "1904",
    place: "Cairo",
    title: "The street outside the story",
    text: "A reader pauses on a carved bench, papers in his lap, the rest of the stack within reach.",
    image: "/landing/cairo.webp",
    focus: "50% 62%",
    credit: "Ludwig Deutsch, The Scribe",
  },
];

export type ShelfBook = {
  title: string;
  author: string;
  line: string;
  translation?: string;
  rtl?: boolean;
  color: string;
  ink: string;
  w: number;
  h: number;
};

export const SHELF: ShelfBook[] = [
  { title: "Moby-Dick", author: "Herman Melville", line: "Call me Ishmael.", color: "#24405a", ink: "#e9cf94", w: 74, h: 330 },
  { title: "Pride and Prejudice", author: "Jane Austen", line: "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.", color: "#a8475a", ink: "#f6dfc0", w: 62, h: 292 },
  { title: "المعلقات", author: "Imru\u2019 al-Qays", line: "قفا نبكِ من ذكرى حبيبٍ ومنزلِ", translation: "Stop, both of you, and let us weep for the memory of a beloved and a home.", rtl: true, color: "#1f5c4d", ink: "#f0d089", w: 88, h: 352 },
  { title: "Alice in Wonderland", author: "Lewis Carroll", line: "Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do.", color: "#d29a3a", ink: "#3a2412", w: 58, h: 296 },
  { title: "A Tale of Two Cities", author: "Charles Dickens", line: "It was the best of times, it was the worst of times.", color: "#5c2f3f", ink: "#ecc98d", w: 80, h: 336 },
  { title: "Frankenstein", author: "Mary Shelley", line: "You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.", color: "#3d3a4f", ink: "#d9d2e6", w: 60, h: 300 },
  { title: "Anna Karenina", author: "Leo Tolstoy", line: "Happy families are all alike; every unhappy family is unhappy in its own way.", color: "#8c3222", ink: "#f4d6a0", w: 92, h: 344 },
  { title: "Don Quixote", author: "Miguel de Cervantes", line: "In a village of La Mancha, the name of which I have no desire to call to mind\u2026", color: "#b9783f", ink: "#2f1a0c", w: 84, h: 318 },
  { title: "The Odyssey", author: "Homer", line: "Tell me, O Muse, of that ingenious hero who travelled far and wide.", color: "#2f6470", ink: "#f1ddb0", w: 70, h: 356 },
];
