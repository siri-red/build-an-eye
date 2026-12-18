import { DatabaseSync } from 'node:sqlite';
import { restoreDesign } from '../engine/design.js';
import { cost } from '../engine/simulation.js';
import { score, gradeFor } from '../engine/scoring.js';
import cat from '../animals/cat.js';
import falcon from '../animals/falcon.js';
import dragonfly from '../animals/dragonfly.js';
import dragon from '../animals/dragonfish.js';

const animals = { cat, falcon, dragonfly, dragon };

export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS results (
      animal TEXT NOT NULL, eye TEXT NOT NULL, score INTEGER NOT NULL,
      tokens INTEGER NOT NULL, passed INTEGER NOT NULL, spotted INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (animal, eye, score, tokens, passed, spotted)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS survey (
      answer TEXT PRIMARY KEY CHECK(answer IN ('A','B','C','D')),
      responses INTEGER NOT NULL DEFAULT 0
    ) STRICT;
    INSERT OR IGNORE INTO survey(answer) VALUES ('A'),('B'),('C'),('D');
    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY, day TEXT NOT NULL DEFAULT CURRENT_DATE
    ) STRICT;
    CREATE INDEX IF NOT EXISTS receipt_day ON receipts(day);
    CREATE VIEW IF NOT EXISTS animal_stats AS
    SELECT animal, sum(attempts) AS attempts, sum(passed*attempts) AS passes,
      sum(spotted*attempts) AS prey_spotted,
      round(100.0*sum(passed*attempts)/sum(attempts), 1) AS pass_percent,
      round(1.0*sum(score*attempts)/sum(attempts), 2) AS mean_score,
      round(1.0*sum(tokens*attempts)/sum(attempts), 2) AS mean_tokens,
      sum((score=100)*attempts) AS perfect
    FROM results GROUP BY animal;
  `);
  const receipt = db.prepare('INSERT OR IGNORE INTO receipts(id) VALUES (?)');
  const attempt = db.prepare(`INSERT INTO results(animal,eye,score,tokens,passed,spotted)
    VALUES (?,?,?,?,?,?) ON CONFLICT DO UPDATE SET attempts=attempts+1`);
  const vote = db.prepare('UPDATE survey SET responses=responses+1 WHERE answer=?');
  return {
    close: () => db.close(),
    report: () => ({
      animals: db.prepare('SELECT * FROM animal_stats ORDER BY animal').all(),
      survey: db.prepare('SELECT * FROM survey ORDER BY answer').all()
    }),
    record(event) {
      const { id, answer, animal, design } = event ?? {};
      if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return false;
      let save;
      if (['A','B','C','D'].includes(answer) && Object.keys(event).length === 2) {
        save = () => vote.run(answer);
      } else {
        if (Object.keys(event).length !== 3 || typeof animal !== 'string' ||
            !Object.hasOwn(animals, animal) || typeof design?.type !== 'string') return false;
        const build = restoreDesign(design);
        if (!build) return false;
        const result = score(animals[animal], build);
        save = () => attempt.run(animal, build.type, result.total, cost(build),
          Number(gradeFor(result).outcome === 'pass'), Number(!result.missed));
      }
      db.exec('BEGIN IMMEDIATE');
      try {
        db.exec("DELETE FROM receipts WHERE day < date('now','-1 day')");
        if (receipt.run(id).changes) save();
        db.exec('COMMIT');
        return true;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }
  };
}
