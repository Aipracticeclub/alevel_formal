// D owns search, filter, sort and pagination queries. B owns the HTTP layer in server.js.
// Keep the response fields aligned with docs/API.md.
export function listQuestions(db, { q = '', syllabus = '', category = '', limit = 20, offset = 0 }) {
  const conditions = [];
  const values = [];
  if (q) {
    // Treat SQL LIKE wildcards as ordinary search characters.
    const pattern = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
    conditions.push("(question LIKE ? ESCAPE '\\' OR syllabus LIKE ? ESCAPE '\\')");
    values.push(pattern, pattern);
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
  const items = db.prepare(`
    SELECT id, syllabus, category, question, answer FROM questions ${where}
    ORDER BY syllabus ASC, id ASC LIMIT ? OFFSET ?
  `).all(...values, limit, offset);
  return { items, total, limit, offset };
}
