import { Pool } from 'pg';
import german from '../src/data/german.json';

// Puts the books in src/data/german.json on the shelves. Books already there are left alone.
//   DATABASE_URL=... npx tsx scripts/add-german-books.ts          lists what is missing
//   DATABASE_URL=... npx tsx scripts/add-german-books.ts --write  adds it

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes('@127.0.0.1') ? false : { rejectUnauthorized: false } });
const address = (id: number) => `https://www.gutenberg.org/ebooks/${id}`;

async function main() {
  const { rows } = await pool.query('select pdf_url from books where pdf_url = any($1)', [german.map((b) => address(b.gutenberg))]);
  const known = new Set(rows.map((row) => row.pdf_url));
  const missing = german.filter((b) => !known.has(address(b.gutenberg)));
  console.log(`${known.size} already there, ${missing.length} to add`);
  missing.forEach((b) => console.log(` ${b.level.padEnd(3)} ${b.title}, ${b.author}`));
  if (!missing.length || !process.argv.includes('--write')) return;

  const values = missing.flatMap((b) => [
    b.title, b.author, b.description, `https://www.gutenberg.org/cache/epub/${b.gutenberg}/pg${b.gutenberg}.cover.medium.jpg`, address(b.gutenberg),
  ]);
  const places = missing.map((_, i) => `(${[1, 2, 3, 4, 5].map((n) => `$${i * 5 + n}`).join(',')},'Project Gutenberg','de')`);
  const added = await pool.query(
    `insert into books (title, author, description, cover_image, pdf_url, source, language) values ${places.join(',')}`,
    values
  );
  console.log(`Added ${added.rowCount}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
