const express = require('express');
const { Pool } = require('pg');
const router = express.Router();

// PostgreSQL Flexible Server (reached over its private endpoint from AKS)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const ready = pool.query(`CREATE TABLE IF NOT EXISTS todos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`).catch(err => console.error('DB init failed', err));

const toTodo = r => ({ id: r.id, title: r.title, completed: r.completed, createdAt: r.created_at });

router.get('/', async (req, res, next) => {
  try {
    await ready;
    const { rows } = await pool.query('SELECT * FROM todos ORDER BY created_at');
    res.json(rows.map(toTodo));
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    await ready;
    const { rows } = await pool.query(
      'INSERT INTO todos (id, title) VALUES ($1, $2) RETURNING *', [Date.now().toString(), title]);
    res.status(201).json(toTodo(rows[0]));
  } catch (e) { next(e); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { title, completed } = req.body;
    const { rows } = await pool.query(
      'UPDATE todos SET title = COALESCE($2, title), completed = COALESCE($3, completed) WHERE id = $1 RETURNING *',
      [req.params.id, title ?? null, completed ?? null]);
    if (!rows.length) return res.status(404).json({ error: 'Todo not found' });
    res.json(toTodo(rows[0]));
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM todos WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Todo not found' });
    res.status(204).send();
  } catch (e) { next(e); }
});

module.exports = router;
