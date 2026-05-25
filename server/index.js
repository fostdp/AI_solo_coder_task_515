const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 8888;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const db = new sqlite3.Database('./server/titration.db');

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_name TEXT NOT NULL,
            final_ph REAL NOT NULL,
            volume_used REAL NOT NULL,
            error_percent REAL NOT NULL,
            score INTEGER NOT NULL,
            game_mode TEXT DEFAULT 'practice',
            combination TEXT DEFAULT 'strong_strong',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err && err.message.includes('has no column named')) {
            db.run(`ALTER TABLE records ADD COLUMN game_mode TEXT DEFAULT 'practice'`);
            db.run(`ALTER TABLE records ADD COLUMN combination TEXT DEFAULT 'strong_strong'`);
        }
    });
});

app.post('/api/records', (req, res) => {
  const { player_name, final_ph, volume_used, error_percent, score, game_mode, combination } = req.body;
  const stmt = db.prepare(
    'INSERT INTO records (player_name, final_ph, volume_used, error_percent, score, game_mode, combination) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(player_name, final_ph, volume_used, error_percent, score, game_mode || 'practice', combination || 'strong_strong', function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, message: '记录保存成功' });
  });
  stmt.finalize();
});

app.get('/api/records', (req, res) => {
  db.all('SELECT * FROM records ORDER BY created_at DESC LIMIT 10', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
