/**
 * API de Exercícios Físicos — PT-BR
 * 3.242 exercícios traduzidos, com filtros, busca e imagens.
 * Requisitos: Node.js >= 22.5 (usa o módulo nativo node:sqlite) + express
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { DatabaseSync } = require('node:sqlite');

// Copia o banco para um diretório gravável (necessário em hosts com
// filesystem somente leitura, como Render/Railway) — o SQLite precisa de
// escrita para locks/journal mesmo em consultas de leitura.
const srcDb = path.join(__dirname, 'db', 'exercises.db');
const runDb = path.join(os.tmpdir(), 'exercises-api.db');
fs.copyFileSync(srcDb, runDb);
const db = new DatabaseSync(runDb);
const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*'); // CORS liberado para o app
  next();
});
app.use('/images', express.static(path.join(__dirname, 'public', 'images'), { maxAge: '30d' }));

// Filtros permitidos: nome do parâmetro -> coluna
const FILTERS = {
  muscle: 'target_muscle_group_en',
  muscle_pt: 'target_muscle_group_pt',
  equipment: 'primary_equipment_en',
  equipment_pt: 'primary_equipment_pt',
  difficulty: 'difficulty_en',
  difficulty_pt: 'difficulty_pt',
  body_region: 'body_region_en',
  body_region_pt: 'body_region_pt',
  classification: 'classification_en',
  classification_pt: 'classification_pt',
  laterality: 'laterality_en',
  mechanics: 'mechanics_en',
  force_type: 'force_type_en',
  posture: 'posture_en',
};

function buildWhere(query) {
  const where = [];
  const params = [];
  for (const [param, col] of Object.entries(FILTERS)) {
    if (query[param]) {
      where.push(`${col} = ? COLLATE NOCASE`);
      params.push(query[param]);
    }
  }
  if (query.search) {
    where.push('(name_en LIKE ? COLLATE NOCASE OR name_pt LIKE ? COLLATE NOCASE)');
    params.push(`%${query.search}%`, `%${query.search}%`);
  }
  return { clause: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

// GET /api/exercises?muscle=Chest&equipment=Dumbbell&difficulty=Beginner&search=supino&page=1&limit=20
app.get('/api/exercises', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const offset = (page - 1) * limit;
  const { clause, params } = buildWhere(req.query);
  const total = db.prepare(`SELECT COUNT(*) AS n FROM exercises ${clause}`).get(...params).n;
  const rows = db.prepare(
    `SELECT id, slug, name_pt, name_en, difficulty_pt, target_muscle_group_pt,
            primary_equipment_pt, body_region_pt, classification_pt,
            image_demo, video_demo_url, image_muscle, image_equipment
     FROM exercises ${clause} ORDER BY name_pt LIMIT ? OFFSET ?`
  ).all(...params, limit, offset);
  res.json({ total, page, limit, pages: Math.ceil(total / limit), data: rows });
});

// GET /api/exercises/:idOrSlug — detalhe completo
app.get('/api/exercises/:key', (req, res) => {
  const k = req.params.key;
  const row = /^\d+$/.test(k)
    ? db.prepare('SELECT * FROM exercises WHERE id = ?').get(Number(k))
    : db.prepare('SELECT * FROM exercises WHERE slug = ?').get(k);
  if (!row) return res.status(404).json({ error: 'Exercício não encontrado' });
  res.json(row);
});

// GET /api/random?count=5&muscle=Glutes — exercícios aleatórios (para montar treino)
app.get('/api/random', (req, res) => {
  const count = Math.min(parseInt(req.query.count) || 5, 50);
  const { clause, params } = buildWhere(req.query);
  const rows = db.prepare(
    `SELECT id, slug, name_pt, name_en, difficulty_pt, target_muscle_group_pt,
            primary_equipment_pt, image_demo, video_demo_url, image_muscle, image_equipment
     FROM exercises ${clause} ORDER BY RANDOM() LIMIT ?`
  ).all(...params, count);
  res.json({ count: rows.length, data: rows });
});

// Facetas (para popular os filtros do app)
const facet = (colEn, colPt) => (req, res) => {
  const rows = db.prepare(
    `SELECT ${colEn} AS en, ${colPt} AS pt, COUNT(*) AS total
     FROM exercises WHERE ${colEn} IS NOT NULL GROUP BY ${colEn} ORDER BY total DESC`
  ).all();
  res.json(rows);
};
app.get('/api/muscles', facet('target_muscle_group_en', 'target_muscle_group_pt'));
app.get('/api/equipment', facet('primary_equipment_en', 'primary_equipment_pt'));
app.get('/api/difficulties', facet('difficulty_en', 'difficulty_pt'));
app.get('/api/body-regions', facet('body_region_en', 'body_region_pt'));
app.get('/api/classifications', facet('classification_en', 'classification_pt'));
app.get('/api/postures', facet('posture_en', 'posture_pt'));
app.get('/api/movement-patterns', facet('movement_pattern_1_en', 'movement_pattern_1_pt'));

// Raiz — documentação rápida
app.get('/', (req, res) => {
  res.json({
    nome: 'API de Exercícios Físicos (PT-BR)',
    total_exercicios: db.prepare('SELECT COUNT(*) AS n FROM exercises').get().n,
    endpoints: {
      'GET /api/exercises': 'Lista paginada. Filtros: muscle, muscle_pt, equipment, equipment_pt, difficulty, difficulty_pt, body_region, classification, laterality, mechanics, force_type, posture, search, page, limit',
      'GET /api/exercises/:idOrSlug': 'Detalhe completo do exercício (todos os campos EN + PT)',
      'GET /api/random?count=5': 'Exercícios aleatórios (aceita os mesmos filtros)',
      'GET /api/muscles | /api/equipment | /api/difficulties | /api/body-regions | /api/classifications | /api/postures | /api/movement-patterns': 'Facetas com contagens para montar filtros',
      'GET /images/muscles/{slug}.svg | /images/equipment/{slug}.svg': 'Ícones dos exercícios',
    },
    exemplo: '/api/exercises?muscle=Chest&difficulty=Beginner&limit=5',
  });
});

app.listen(PORT, () => console.log(`API de exercícios rodando em http://localhost:${PORT}`));
