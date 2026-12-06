// Experimental relying-party evidence ledger. Node 22.13+ (node:sqlite).
// No external effects, no authorization decision, no acknowledgment processing.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { jcsCanonicalBytes } from '../../dist/src/jcs.js';
import { interopV02PublicKeyId } from '../../dist/src/interopV02.js';
import { validateGrantexExecutorReceipt } from '../../dist/examples/grantex-external-executor-v0.1/run.js';

const digest = (v) => createHash('sha256').update(jcsCanonicalBytes(v)).digest('hex');
const nonempty = (v) => typeof v === 'string' && v.length > 0;
const identity = (ns, ex) => {
  if (!nonempty(ns) || !nonempty(ex?.generation) || !nonempty(ex?.attempt_id)) throw new TypeError('explicit namespace and full execution tuple required');
  return [ns, ex.generation, ex.attempt_id];
};

export class ObservationLedger {
  constructor(path) {
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS attempts (
        ns TEXT NOT NULL, generation TEXT NOT NULL, attempt TEXT NOT NULL,
        key_id TEXT NOT NULL, public_key TEXT NOT NULL, grant_json TEXT NOT NULL, input_json TEXT NOT NULL,
        PRIMARY KEY(ns,generation,attempt), UNIQUE(key_id,generation,attempt));
      CREATE TABLE IF NOT EXISTS observations (
        ns TEXT NOT NULL, generation TEXT NOT NULL, attempt TEXT NOT NULL,
        claim_digest TEXT NOT NULL, outcome TEXT NOT NULL, output_digest TEXT,
        event_id TEXT NOT NULL, receipt_text TEXT NOT NULL,
        PRIMARY KEY(ns,generation,attempt,claim_digest),
        FOREIGN KEY(ns,generation,attempt) REFERENCES attempts(ns,generation,attempt));`);
  }
  close() { this.db.close(); }
  // The caller here stands in for the trusted registration authority.
  // It must allocate signer-scoped tuples once; namespace itself is not signed by the fixture.
  register(ns, execution, publicKey, grant, input) {
    const id = identity(ns, execution);
    this.db.prepare('INSERT INTO attempts VALUES(?,?,?,?,?,?,?)').run(...id,
      interopV02PublicKeyId(publicKey), publicKey,
      jcsCanonicalBytes(grant).toString('utf8'), jcsCanonicalBytes(input).toString('utf8'));
  }
  status(ns, execution) {
    const id = identity(ns, execution);
    if (!this.db.prepare('SELECT 1 FROM attempts WHERE ns=? AND generation=? AND attempt=?').get(...id)) return null;
    const rows = this.db.prepare('SELECT outcome,output_digest FROM observations WHERE ns=? AND generation=? AND attempt=?').all(...id);
    const known = new Set(rows.filter(r => r.outcome !== 'unknown').map(r => JSON.stringify([r.outcome,r.output_digest])));
    const state = known.size > 1 ? 'DISPUTED' : known.size === 0 ? 'UNKNOWN' : JSON.parse([...known][0])[0] === 'succeeded' ? 'REPORTED_SUCCEEDED' : 'REPORTED_FAILED';
    return { state, observations: rows.length };
  }
  admit(ns, execution, receiptText, expectedOutput) {
    const id = identity(ns, execution);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db.prepare('SELECT * FROM attempts WHERE ns=? AND generation=? AND attempt=?').get(...id);
      if (!row) { this.db.exec('ROLLBACK'); return { accepted: false, reason: 'unregistered_attempt' }; }
      const check = validateGrantexExecutorReceipt(receiptText, row.public_key, {
        grant: JSON.parse(row.grant_json), input: JSON.parse(row.input_json), execution,
        output: expectedOutput,
      });
      if (!check.ok) { this.db.exec('ROLLBACK'); return { accepted: false, reason: check.reason }; }
      const receipt = JSON.parse(receiptText);
      const claim = receipt.claim;
      // One observation identity per canonical signed claim and registered signer.
      // Do not use event_id or envelope encoding as the uniqueness oracle.
      if (!nonempty(claim.event_id)) { this.db.exec('ROLLBACK'); return { accepted: false, reason: 'invalid_event_id' }; }
      const key = digest([row.key_id, claim]);
      const assertion = claim.executor_assertion;
      const result = this.db.prepare('INSERT INTO observations VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(ns,generation,attempt,claim_digest) DO NOTHING')
        .run(...id, key, assertion.outcome, assertion.output?.digest ?? null, claim.event_id, receiptText);
      const status = this.status(ns, execution);
      this.db.exec('COMMIT');
      return { accepted: true, replay: Number(result.changes) === 0, ...status };
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
}
