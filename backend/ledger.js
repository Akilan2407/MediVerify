import { GENESIS_HASH, hashPayload, computeBlockHash } from './hashing.js';
import { db } from './db.js';

// ---------------------------------------------------------------------------
// BlockchainLedger
// ---------------------------------------------------------------------------
export class BlockchainLedger {
  constructor() {
    this._last_verified_index = -1;
    this._last_verified_hash = "";
    this._verified_chain_valid = true;
    this._verified_blocks_cache = {}; // index -> current_hash
    this._cached_broken_links = [];
  }

  get_cached_hash(index) {
    return this._verified_blocks_cache[index] || null;
  }

  addRecord(data) {
    // 1. Derive bill_hash
    const billHash = hashPayload(data);

    // 2. Fetch chain tip
    const tip = db.fetch_latest_block();
    let index = 0;
    let previousHash = GENESIS_HASH;

    if (tip !== null) {
      index = tip.index + 1;
      previousHash = tip.current_hash;
    }

    // 3. Timestamp
    const timestamp = new Date();

    // 4. Compute block hash
    const currentHash = computeBlockHash(index, timestamp, billHash, previousHash);

    // 5. Build record
    const record = {
      index,
      timestamp,
      bill_hash: billHash,
      previous_hash: previousHash,
      current_hash: currentHash
    };

    // 6. Persist
    const inserted = db.insert_block(record);
    if (!inserted) {
      throw new Error(`Block at index ${index} already exists — possible race condition.`);
    }

    // Update cache if clean
    if (this._verified_chain_valid && 
        (this._last_verified_index === index - 1 || (index === 0 && this._last_verified_index === -1))) {
      this._last_verified_index = index;
      this._last_verified_hash = currentHash;
      this._verified_blocks_cache[index] = currentHash;
    }

    return record;
  }

  verifyChainIntegrity(force = true) {
    const tip = db.fetch_latest_block();
    if (tip === null) {
      this._last_verified_index = -1;
      this._last_verified_hash = "";
      this._verified_chain_valid = true;
      this._verified_blocks_cache = {};
      this._cached_broken_links = [];
      return { is_valid: true, total_blocks: 0, broken_links: [] };
    }

    // Incremental verification
    if (!force && this._verified_chain_valid && this._last_verified_index >= 0) {
      const tipRecomputed = computeBlockHash(tip.index, tip.timestamp, tip.bill_hash, tip.previous_hash);
      if (tipRecomputed !== tip.current_hash) {
        const broken = [{
          index: tip.index,
          reason: `current_hash mismatch at tip: stored=${tip.current_hash.substring(0, 16)}…, recomputed=${tipRecomputed.substring(0, 16)}…`
        }];
        this._verified_chain_valid = false;
        this._cached_broken_links = broken;
        return { is_valid: false, total_blocks: tip.index + 1, broken_links: broken };
      }

      if (tip.index === this._last_verified_index && tip.current_hash === this._last_verified_hash) {
        return { is_valid: true, total_blocks: tip.index + 1, broken_links: [] };
      }

      if (tip.index > this._last_verified_index) {
        const newBlocks = db.fetch_blocks_since(this._last_verified_index);
        let prevHash = this._last_verified_hash;
        const broken = [];

        for (const block of newBlocks) {
          const expectedIdx = this._last_verified_index + 1;
          if (block.index !== expectedIdx) {
            broken.push({
              index: block.index,
              reason: `Non-sequential index: expected ${expectedIdx}, got ${block.index}`
            });
            break;
          }

          if (block.previous_hash !== prevHash) {
            broken.push({
              index: block.index,
              reason: `previous_hash mismatch: expected ${prevHash.substring(0, 16)}…, got ${block.previous_hash.substring(0, 16)}…`
            });
            break;
          }

          const recomputed = computeBlockHash(block.index, block.timestamp, block.bill_hash, block.previous_hash);
          if (recomputed !== block.current_hash) {
            broken.push({
              index: block.index,
              reason: `current_hash mismatch: stored=${block.current_hash.substring(0, 16)}…, recomputed=${recomputed.substring(0, 16)}…`
            });
            break;
          }

          this._last_verified_index = block.index;
          this._last_verified_hash = block.current_hash;
          this._verified_blocks_cache[block.index] = block.current_hash;
          prevHash = block.current_hash;
        }

        if (broken.length === 0) {
          return { is_valid: true, total_blocks: tip.index + 1, broken_links: [] };
        } else {
          this._verified_chain_valid = false;
          this._cached_broken_links = broken;
          return { is_valid: false, total_blocks: tip.index + 1, broken_links: broken };
        }
      }
    }

    // Full Verification
    const blocks = db.fetch_all_blocks();
    const n = blocks.length;
    if (n === 0) {
      this._last_verified_index = -1;
      this._last_verified_hash = "";
      this._verified_chain_valid = true;
      this._verified_blocks_cache = {};
      this._cached_broken_links = [];
      return { is_valid: true, total_blocks: 0, broken_links: [] };
    }

    const broken = [];
    const verifiedCache = {};

    for (let i = 0; i < n; i++) {
      const block = blocks[i];
      if (block.index !== i) {
        broken.push({
          index: block.index,
          reason: `Non-sequential index: expected ${i}, got ${block.index}`
        });
        continue;
      }

      if (i === 0 && block.previous_hash !== GENESIS_HASH) {
        broken.push({
          index: block.index,
          reason: `Genesis block previous_hash mismatch: expected ${GENESIS_HASH.substring(0, 16)}…, got ${block.previous_hash.substring(0, 16)}…`
        });
      }

      if (i > 0) {
        const expectedPrev = blocks[i - 1].current_hash;
        if (block.previous_hash !== expectedPrev) {
          broken.push({
            index: block.index,
            reason: `previous_hash mismatch: expected ${expectedPrev.substring(0, 16)}…, got ${block.previous_hash.substring(0, 16)}…`
          });
        }
      }

      const recomputed = computeBlockHash(block.index, block.timestamp, block.bill_hash, block.previous_hash);
      if (recomputed !== block.current_hash) {
        broken.push({
          index: block.index,
          reason: `current_hash mismatch: stored=${block.current_hash.substring(0, 16)}…, recomputed=${recomputed.substring(0, 16)}…`
        });
      }

      if (broken.length === 0) {
        verifiedCache[block.index] = block.current_hash;
      }
    }

    const isValid = broken.length === 0;
    this._verified_chain_valid = isValid;
    this._cached_broken_links = broken;

    if (isValid) {
      this._last_verified_index = blocks[n - 1].index;
      this._last_verified_hash = blocks[n - 1].current_hash;
      this._verified_blocks_cache = verifiedCache;
    } else {
      this._verified_blocks_cache = {};
    }

    return { is_valid: isValid, total_blocks: n, broken_links: broken };
  }

  detectTampering() {
    const result = this.verifyChainIntegrity();
    return {
      tampered: !result.is_valid,
      suspicious_blocks: result.broken_links
    };
  }
}

// ---------------------------------------------------------------------------
// BillVerifier
// ---------------------------------------------------------------------------
export class BillVerifier {
  constructor(ledger) {
    this._ledger = ledger;
  }

  verifyBill(bill) {
    const checkedAt = new Date();
    
    // Stage 1: hash recalculation
    let billHash;
    try {
      if (typeof bill !== 'object' || bill === null || Object.keys(bill).length === 0) {
        return {
          verified: false,
          tampered: false,
          message: "❌ Invalid bill format",
          checked_at: checkedAt.toISOString()
        };
      }
      // Compact sort JSON hash
      billHash = hashPayload(bill);
    } catch (e) {
      return {
        verified: false,
        tampered: false,
        message: "❌ Invalid bill format",
        checked_at: checkedAt.toISOString()
      };
    }

    return this.verifyByHash(billHash);
  }

  verifyByHash(billHash) {
    const checkedAt = new Date();

    if (!/^[0-9a-f]{64}$/.test(billHash)) {
      return {
        verified: false,
        tampered: false,
        message: "❌ Invalid hash format (must be 64 hex characters)",
        checked_at: checkedAt.toISOString()
      };
    }

    // Stage 2: lookup
    const block = db.fetch_block_by_bill_hash(billHash);
    if (!block) {
      return {
        verified: false,
        tampered: false,
        message: "❌ Bill not found in ledger",
        checked_at: checkedAt.toISOString()
      };
    }

    // Stage 3a: verify block hash recomputation
    const recomputed = computeBlockHash(block.index, block.timestamp, block.bill_hash, block.previous_hash);
    let blockTampered = recomputed !== block.current_hash;
    const blockErrors = [];

    if (blockTampered) {
      blockErrors.push({
        index: block.index,
        reason: `current_hash mismatch: stored=${block.current_hash.substring(0, 16)}…, recomputed=${recomputed.substring(0, 16)}…`
      });
    }

    const cachedHash = this._ledger.get_cached_hash(block.index);
    if (cachedHash !== null && block.current_hash !== cachedHash) {
      blockTampered = true;
      blockErrors.push({
        index: block.index,
        reason: `Block hash mismatch with verified cache: stored=${block.current_hash.substring(0, 16)}…, cached=${cachedHash.substring(0, 16)}…`
      });
    }

    // Stage 3b: full chain integrity scan
    const chainResult = this._ledger.verifyChainIntegrity(false);
    const chainBroken = !chainResult.is_valid;
    const allErrors = [...blockErrors, ...chainResult.broken_links];

    if (blockTampered) {
      return {
        verified: false,
        tampered: true,
        message: "⚠️ Bill tampered after upload",
        block_index: block.index,
        checked_at: checkedAt.toISOString(),
        chain_errors: allErrors
      };
    }

    if (chainBroken) {
      return {
        verified: false,
        tampered: true,
        message: "⚠️ Chain integrity compromised",
        block_index: block.index,
        checked_at: checkedAt.toISOString(),
        chain_errors: allErrors
      };
    }

    return {
      verified: true,
      tampered: false,
      message: "Bill is authentic",
      block_index: block.index,
      checked_at: checkedAt.toISOString()
    };
  }
}

// ---------------------------------------------------------------------------
// AuditAnalyzer
// ---------------------------------------------------------------------------
export class AuditAnalyzer {
  constructor(ledger) {
    this._ledger = ledger;
  }

  run() {
    const issues = [];
    const blocks = db.fetch_all_blocks();
    const eventsLogged = db.count_audit_events();
    const totalBlocks = blocks.length;
    const checkedAt = new Date();

    if (totalBlocks === 0) {
      return {
        integrity: "SAFE",
        issues: [],
        total_blocks: 0,
        events_logged: eventsLogged,
        checked_at: checkedAt.toISOString(),
        summary: "Chain SAFE — 0 block(s) verified, no issues detected."
      };
    }

    for (let i = 0; i < totalBlocks; i++) {
      const block = blocks[i];

      // A: index continuity
      if (block.index !== i) {
        issues.push({
          type: "INDEX_GAP",
          severity: "MEDIUM",
          block_index: i,
          bill_hash: null,
          reason: `Non-sequential index at position ${i}: expected ${i}, found ${block.index}. One or more blocks may have been deleted.`
        });
        continue;
      }

      // B: genesis sentinel
      if (i === 0 && block.previous_hash !== GENESIS_HASH) {
        issues.push({
          type: "GENESIS_MISMATCH",
          severity: "HIGH",
          block_index: 0,
          bill_hash: block.bill_hash,
          reason: `Block #0 previous_hash should be 64 zeros, got '${block.previous_hash.substring(0, 16)}…' — genesis block may have been replaced.`
        });
      }

      // C: chain linkage
      if (i > 0) {
        const expectedPrev = blocks[i - 1].current_hash;
        if (block.previous_hash !== expectedPrev) {
          issues.push({
            type: "MISSING_LINK",
            severity: "HIGH",
            block_index: block.index,
            bill_hash: block.bill_hash,
            reason: `Block #${block.index} previous_hash '${block.previous_hash.substring(0, 16)}…' does not match Block #${block.index - 1} current_hash '${expectedPrev.substring(0, 16)}…'. The chain link is broken — a block may have been inserted, deleted, or modified.`
          });
        }
      }

      // D: hash recomputation
      const recomputed = computeBlockHash(block.index, block.timestamp, block.bill_hash, block.previous_hash);
      if (recomputed !== block.current_hash) {
        issues.push({
          type: "MODIFIED_RECORD",
          severity: "CRITICAL",
          block_index: block.index,
          bill_hash: block.bill_hash,
          reason: `Block #${block.index} current_hash mismatch — stored='${block.current_hash.substring(0, 16)}…' but recomputed='${recomputed.substring(0, 16)}…'. One or more fields (timestamp, bill_hash, previous_hash) were modified after insertion.`
        });
      }
    }

    // classify integrity
    let integrity = "SAFE";
    const severities = issues.map(iss => iss.severity);
    if (severities.includes("CRITICAL") || severities.includes("HIGH")) {
      integrity = "COMPROMISED";
    } else if (severities.includes("MEDIUM")) {
      integrity = "WARNING";
    }

    const criticalCount = issues.filter(iss => iss.severity === 'CRITICAL').length;
    const highCount = issues.filter(iss => iss.severity === 'HIGH').length;
    const otherCount = issues.length - criticalCount - highCount;

    let summary = "";
    if (integrity === "SAFE") {
      summary = `Chain SAFE — ${totalBlocks} block(s) verified, no issues detected.`;
    } else {
      summary = `Chain ${integrity} — ${totalBlocks} block(s), ${issues.length} issue(s): ${criticalCount} CRITICAL, ${highCount} HIGH, ${otherCount} other`;
    }

    return {
      integrity,
      issues,
      total_blocks: totalBlocks,
      events_logged: eventsLogged,
      checked_at: checkedAt.toISOString(),
      summary
    };
  }
}
