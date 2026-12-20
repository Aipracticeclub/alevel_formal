// D owns search, filter, sort and pagination queries. B owns the HTTP layer in server.js.
// Keep the response fields aligned with docs/API.md.
export function listQuestions(db, { q = '', syllabus = '', category = '', sort = 'relevance', limit = 20, offset = 0 }) {
  const conditions = [];
  const values = [];
  if (q) {
    // Treat SQL LIKE wildcards as ordinary search characters. keywords is a
    // core concept, so a keyword-only match must also be returned.
    const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    conditions.push("(keywords LIKE ? ESCAPE '\\' OR syllabus LIKE ? ESCAPE '\\' OR question LIKE ? ESCAPE '\\')");
    values.push(pattern, pattern, pattern);
  }
  if (syllabus) {
    conditions.push('syllabus = ?');
    values.push(syllabus);
  }
  if (category) {
    conditions.push('category = ?');
    values.push(category);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM questions ${where}`).get(...values);

  // Relevance counts presence, never frequency: a question that repeats the
  // search word is not more useful than one that covers the concept. Core
  // concepts outrank the syllabus label, which outranks the question body.
  const orderValues = [];
  let orderBy = 'created_at DESC, id ASC';
  if (sort === 'relevance' && q) {
    const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    orderBy = `(
      (CASE WHEN keywords LIKE ? ESCAPE '\\' THEN 40 ELSE 0 END) +
      (CASE WHEN syllabus LIKE ? ESCAPE '\\' THEN 25 ELSE 0 END) +
      (CASE WHEN question LIKE ? ESCAPE '\\' THEN 10 ELSE 0 END)
    ) DESC, created_at DESC, id ASC`;
    orderValues.push(pattern, pattern, pattern);
  } else if (sort === 'syllabus') {
    // Section-aware: 1.2 before 1.10, 2.1 before 10.1.
    orderBy = 'syllabus_key ASC, id ASC';
  }

  // Relevance is the primary order and newest first is the tie-break; with no
  // keyword the score is zero, so browsing falls back to newest first.
  const items = db.prepare(`
    SELECT id, syllabus, category, keywords, question, answer FROM questions ${where}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...values, ...orderValues, limit, offset);
  return { items, total, limit, offset };
}
