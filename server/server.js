const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Load initial database
let db = {};
try {
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  db = JSON.parse(raw);
  console.log('Loaded database from db.json');
} catch (err) {
  console.error('Error reading db.json, initializing empty db', err);
  db = { users: [], items: [], claims: [], notifications: [] };
}

// Backup for reset
const initialSeed = JSON.parse(JSON.stringify(db));

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error persisting db.json:', err);
  }
}

// Helper to expand related items
function expandResource(collectionName, item) {
  const copy = { ...item };
  if (collectionName === 'claims') {
    if (copy.itemId && db.items) {
      copy.item = db.items.find((i) => i.id === copy.itemId) || null;
    }
    if (copy.claimantId && db.users) {
      copy.claimant = db.users.find((u) => u.id === copy.claimantId) || null;
    }
  } else if (collectionName === 'notifications') {
    if (copy.itemId && db.items) {
      copy.item = db.items.find((i) => i.id === copy.itemId) || null;
    }
  } else if (collectionName === 'items') {
    if (copy.userId && db.users) {
      copy.user = db.users.find((u) => u.id === copy.userId) || null;
    }
  }
  return copy;
}

// Generic filter and query engine mimicking json-server
function handleGetCollection(req, res, collectionName) {
  let list = db[collectionName] || [];

  // Full-text search (?q=term)
  const q = req.query.q ? String(req.query.q).toLowerCase().trim() : '';
  if (q) {
    list = list.filter((item) => {
      const text = JSON.stringify(item).toLowerCase();
      return text.includes(q);
    });
  }

  // Specific query filters (excluding special operators like _sort, _order, _page, _limit, _expand)
  Object.keys(req.query).forEach((key) => {
    if (['_sort', '_order', '_page', '_limit', '_expand', 'q'].includes(key)) {
      return;
    }
    const val = req.query[key];
    list = list.filter((item) => {
      if (item[key] === undefined) return false;
      if (typeof item[key] === 'boolean') {
        return String(item[key]) === String(val);
      }
      return String(item[key]).toLowerCase() === String(val).toLowerCase();
    });
  });

  // Sorting
  const sortField = req.query._sort;
  const order = (req.query._order || 'asc').toLowerCase();
  if (sortField) {
    list.sort((a, b) => {
      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      if (aVal < bVal) return order === 'desc' ? 1 : -1;
      if (aVal > bVal) return order === 'desc' ? -1 : 1;
      return 0;
    });
  }

  // Expansion
  const shouldExpand = req.query._expand;
  if (shouldExpand) {
    list = list.map((item) => expandResource(collectionName, item));
  }

  // Pagination
  const page = parseInt(req.query._page, 10);
  const limit = parseInt(req.query._limit, 10);
  if (!isNaN(page) && !isNaN(limit) && limit > 0) {
    res.setHeader('X-Total-Count', list.length);
    const start = (page - 1) * limit;
    list = list.slice(start, start + limit);
  }

  return res.json(list);
}

// Routes for Collections
const collections = ['users', 'items', 'claims', 'notifications'];

collections.forEach((col) => {
  // GET all with filters
  app.get(`/${col}`, (req, res) => {
    handleGetCollection(req, res, col);
  });

  // GET single by id
  app.get(`/${col}/:id`, (req, res) => {
    const item = (db[col] || []).find((x) => String(x.id) === String(req.params.id));
    if (!item) return res.status(404).json({ error: 'Not found' });

    if (req.query._expand) {
      return res.json(expandResource(col, item));
    }
    res.json(item);
  });

  // POST new
  app.post(`/${col}`, (req, res) => {
    if (!db[col]) db[col] = [];
    const newId = req.body.id || `${col.slice(0, 3)}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newItem = {
      ...req.body,
      id: newId,
      createdAt: req.body.createdAt || new Date().toISOString()
    };
    db[col].unshift(newItem);
    saveDb();
    res.status(201).json(newItem);
  });

  // PATCH update
  app.patch(`/${col}/:id`, (req, res) => {
    const list = db[col] || [];
    const idx = list.findIndex((x) => String(x.id) === String(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Not found' });

    list[idx] = { ...list[idx], ...req.body, id: list[idx].id };
    saveDb();
    res.json(list[idx]);
  });

  // DELETE
  app.delete(`/${col}/:id`, (req, res) => {
    const list = db[col] || [];
    const idx = list.findIndex((x) => String(x.id) === String(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Not found' });

    const deleted = list.splice(idx, 1)[0];
    saveDb();
    res.json(deleted);
  });
});

// Reset endpoint to restore initial seed data
app.post('/api/reset', (req, res) => {
  db = JSON.parse(JSON.stringify(initialSeed));
  saveDb();
  res.json({ message: 'Database reset to initial demo seeds', stats: {
    users: db.users.length,
    items: db.items.length,
    claims: db.claims.length,
    notifications: db.notifications.length
  }});
});

// Root check
app.get('/', (req, res) => {
  res.json({
    name: 'KNUST FindIt API Server',
    status: 'running',
    endpoints: ['/users', '/items', '/claims', '/notifications'],
    counts: {
      users: (db.users || []).length,
      items: (db.items || []).length,
      claims: (db.claims || []).length,
      notifications: (db.notifications || []).length
    }
  });
});

app.listen(PORT, () => {
  console.log(`KNUST FindIt Mock API Server running at http://localhost:${PORT}`);
});

