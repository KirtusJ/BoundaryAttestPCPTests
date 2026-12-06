// Experimental read-only interpretation, not admission, authority, or settlement.
// One SQL statement supplies a consistent retained-evidence snapshot. No claim
// about evidence completeness, truth, independent acquisition, or future state.
export const PROJECTION_POLICY = 'd12-retained-evidence-projection-v1';
const nonempty = x => typeof x === 'string' && x.length > 0;
export function projectEvidence(ledger, ns, execution) {
  if (![ns, execution?.generation, execution?.attempt_id].every(nonempty)) throw new TypeError('explicit full identity required');
  const row = ledger.db.prepare(`SELECT
    (SELECT json_group_array(json_object('claim_digest',claim_digest,'outcome',outcome,'output_digest',output_digest))
      FROM (SELECT claim_digest,outcome,output_digest FROM observations WHERE ns=a.ns AND generation=a.generation AND attempt=a.attempt ORDER BY claim_digest)) AS observations,
    (SELECT json_group_array(json_object('reason',reason,'first_claim_digest',first_claim_digest,'first_envelope_digest',first_envelope_digest))
      FROM (SELECT reason,first_claim_digest,first_envelope_digest FROM capacity_holds WHERE ns=a.ns AND generation=a.generation AND attempt=a.attempt ORDER BY reason)) AS holds,
    (SELECT COUNT(*) FROM envelopes WHERE ns=a.ns AND generation=a.generation AND attempt=a.attempt) AS envelope_count,
    (SELECT COUNT(*) FROM acknowledgments WHERE ns=a.ns AND generation=a.generation AND attempt=a.attempt) AS acknowledgment_count
    FROM attempts a WHERE a.ns=? AND a.generation=? AND a.attempt=?`).get(ns,execution.generation,execution.attempt_id);
  if (!row) return null;
  const observations = JSON.parse(row.observations), holds = JSON.parse(row.holds);
  const known = [...new Set(observations.filter(r=>r.outcome!=='unknown').map(r=>r.outcome))].sort();
  const outcome = known.length>1?'OUTCOME_CONFLICT':known.length===0?'UNKNOWN':known[0]==='succeeded'?'REPORTED_SUCCEEDED':'REPORTED_FAILED';
  const artifacts = Object.fromEntries(['failed','succeeded'].map(k=>{
    const rows=observations.filter(r=>r.outcome===k);
    const digests=[...new Set(rows.map(r=>r.output_digest).filter(d=>d!==null))].sort();
    const omitted=rows.filter(r=>r.output_digest===null).length;
    const state=rows.length===0?'NO_REPORTS':digests.length>1?'ARTIFACT_CONFLICT':digests.length===0?'ABSENT':omitted?'PARTIALLY_SPECIFIED':'ONE_REPORTED_DIGEST';
    return [k,{state,omitted,digests}];
  }));
  return {policy:PROJECTION_POLICY,outcome,artifacts,unknownReports:observations.filter(r=>r.outcome==='unknown').length,
    retained:{observations:observations.length,envelopes:row.envelope_count,acknowledgments:row.acknowledgment_count,claimDigests:observations.map(r=>r.claim_digest)},
    reliance:{state:holds.length?'HOLD_CAPACITY':'UNASSESSED',holds},
    expectedArtifactProvenance:'NOT_ESTABLISHED_BY_LEDGER'};
}
