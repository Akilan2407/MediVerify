import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');

// Create DATA_DIR if it doesn't exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ---------------------------------------------------------------------------
// CSV parsing / formatting helpers
// ---------------------------------------------------------------------------

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function toCSVRow(arr) {
  return arr.map(val => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }).join(',');
}

// ---------------------------------------------------------------------------
// Generic CSV File DB Wrapper
// ---------------------------------------------------------------------------
class CSVTable {
  constructor(filename, headers, defaultData = []) {
    this.filePath = path.join(DATA_DIR, filename);
    this.headers = headers;
    this.defaultData = defaultData;
    this.initTable();
  }

  initTable() {
    if (!fs.existsSync(this.filePath)) {
      const headerLine = this.headers.join(',') + '\n';
      fs.writeFileSync(this.filePath, headerLine, 'utf8');
      if (this.defaultData.length > 0) {
        this.writeAll(this.defaultData);
      }
    }
  }

  readAll() {
    try {
      const content = fs.readFileSync(this.filePath, 'utf8');
      const lines = content.split(/\r?\n/);
      if (lines.length === 0 || lines[0].trim() === '') return [];
      
      const fileHeaders = parseCSVLine(lines[0]);
      const data = [];
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line === '') continue;
        const values = parseCSVLine(line);
        const record = {};
        for (let j = 0; j < fileHeaders.length; j++) {
          let val = values[j] !== undefined ? values[j] : '';
          // Automatic type conversion where helpful
          if (val === 'true') val = true;
          else if (val === 'false') val = false;
          else if (val === '') val = null;
          record[fileHeaders[j]] = val;
        }
        data.push(record);
      }
      return data;
    } catch (e) {
      console.error(`Error reading CSV ${this.filePath}:`, e);
      return [];
    }
  }

  writeAll(records) {
    const lines = [this.headers.join(',')];
    for (const record of records) {
      const rowArr = this.headers.map(h => {
        const val = record[h];
        if (val === true) return 'true';
        if (val === false) return 'false';
        if (val === null || val === undefined) return '';
        return val;
      });
      lines.push(toCSVRow(rowArr));
    }
    fs.writeFileSync(this.filePath, lines.join('\n') + '\n', 'utf8');
  }

  insert(record) {
    const records = this.readAll();
    records.push(record);
    this.writeAll(records);
    return true;
  }
}

// ---------------------------------------------------------------------------
// Table Definitions & Seeds
// ---------------------------------------------------------------------------

const usersHeaders = ['user_id', 'email', 'password_hash', 'user_type', 'full_name', 'is_verified'];
const defaultUsers = [
  { user_id: 'ADMIN-01', email: 'admin@healthclaim.com', password_hash: 'sha256:password', user_type: 'admin', full_name: 'System Admin', is_verified: true },
  { user_id: 'INSURER-01', email: 'insurer@healthclaim.com', password_hash: 'sha256:password', user_type: 'insurer', full_name: 'Shield Insurance Ltd', is_verified: true },
  { user_id: 'HOSPITAL-01', email: 'hospital@healthclaim.com', password_hash: 'sha256:password', user_type: 'hospital', full_name: 'General City Hospital', is_verified: true },
  { user_id: 'HOSPITAL-02', email: 'stjude@healthclaim.com', password_hash: 'sha256:password', user_type: 'hospital', full_name: 'St. Jude Medical Clinic', is_verified: false },
  { user_id: 'PATIENT-01', email: 'patient@healthclaim.com', password_hash: 'sha256:password', user_type: 'patient', full_name: 'John Doe', is_verified: true }
];

const standardPricingHeaders = ['id', 'bill_category', 'bill_item_name', 'standard_price'];
const defaultPricing = [
  { id: 1, bill_category: 'Diagnostics', bill_item_name: 'MRI Scan', standard_price: 1200.0 },
  { id: 2, bill_category: 'Diagnostics', bill_item_name: 'X-Ray', standard_price: 150.0 },
  { id: 3, bill_category: 'Diagnostics', bill_item_name: 'CT Scan', standard_price: 800.0 },
  { id: 4, bill_category: 'Diagnostics', bill_item_name: 'Ultrasound', standard_price: 250.0 },
  { id: 5, bill_category: 'Diagnostics', bill_item_name: 'Blood Panel', standard_price: 100.0 },
  { id: 6, bill_category: 'Consultation', bill_item_name: 'General Physician Visit', standard_price: 150.0 },
  { id: 7, bill_category: 'Consultation', bill_item_name: 'Specialist Consultation', standard_price: 300.0 },
  { id: 8, bill_category: 'Consultation', bill_item_name: 'Emergency Room Visit', standard_price: 500.0 },
  { id: 9, bill_category: 'Procedure', bill_item_name: 'Knee Surgery', standard_price: 8000.0 },
  { id: 10, bill_category: 'Procedure', bill_item_name: 'Appendectomy', standard_price: 5000.0 },
  { id: 11, bill_category: 'Procedure', bill_item_name: 'Cataract Surgery', standard_price: 3000.0 },
  { id: 12, bill_category: 'Procedure', bill_item_name: 'Dental Filling', standard_price: 200.0 },
  { id: 13, bill_category: 'Pharmacy', bill_item_name: 'Antibiotics Course', standard_price: 50.0 },
  { id: 14, bill_category: 'Pharmacy', bill_item_name: 'Pain Relievers', standard_price: 30.0 },
  { id: 15, bill_category: 'Pharmacy', bill_item_name: 'Insulin Supply', standard_price: 200.0 }
];

const ledgerBlocksHeaders = ['index', 'timestamp', 'bill_hash', 'previous_hash', 'current_hash'];
const claimsHeaders = [
  'claim_id', 'claim_number', 'patient_id', 'hospital_id', 'total_amount', 
  'claim_status', 'fraud_score', 'fraud_risk_level', 'ai_verification_result', 
  'blockchain_tx_hash', 'blockchain_verified', 'created_at'
];
const billItemsHeaders = ['id', 'claim_id', 'bill_category', 'bill_item_name', 'quantity', 'unit_price', 'total_price', 'price_deviation', 'is_validated'];
const auditLogHeaders = ['id', 'action', 'status', 'bill_hash', 'block_index', 'actor', 'detail', 'created_at'];

// Instantiate tables
const usersTable = new CSVTable('users.csv', usersHeaders, defaultUsers);
const pricingTable = new CSVTable('standard_pricing.csv', standardPricingHeaders, defaultPricing);
const ledgerBlocksTable = new CSVTable('ledger_blocks.csv', ledgerBlocksHeaders);
const claimsTable = new CSVTable('claims.csv', claimsHeaders);
const billItemsTable = new CSVTable('bill_items.csv', billItemsHeaders);
const auditLogTable = new CSVTable('audit_log.csv', auditLogHeaders);

// ---------------------------------------------------------------------------
// Database interface methods
// ---------------------------------------------------------------------------
export const db = {
  // --- Users CRUD ---
  fetch_user_by_email(email) {
    const users = usersTable.readAll();
    const user = users.find(u => String(u.email).toLowerCase() === String(email).toLowerCase());
    return user ? { ...user, is_verified: !!user.is_verified } : null;
  },

  fetch_user_by_id(userId) {
    const users = usersTable.readAll();
    const user = users.find(u => String(u.user_id) === String(userId));
    return user ? { ...user, is_verified: !!user.is_verified } : null;
  },

  insert_user(user) {
    const users = usersTable.readAll();
    if (users.some(u => String(u.email).toLowerCase() === String(user.email).toLowerCase())) {
      return false;
    }
    return usersTable.insert(user);
  },

  fetch_all_users() {
    const users = usersTable.readAll();
    return users.map(u => ({
      user_id: u.user_id,
      email: u.email,
      user_type: u.user_type,
      full_name: u.full_name,
      is_verified: !!u.is_verified
    }));
  },

  update_user_verification(userId, isVerified) {
    const users = usersTable.readAll();
    const idx = users.findIndex(u => String(u.user_id) === String(userId));
    if (idx === -1) return false;
    users[idx].is_verified = !!isVerified;
    usersTable.writeAll(users);
    return true;
  },

  update_user_role(userId, userType) {
    const users = usersTable.readAll();
    const idx = users.findIndex(u => String(u.user_id) === String(userId));
    if (idx === -1) return false;
    users[idx].user_type = userType;
    usersTable.writeAll(users);
    return true;
  },

  // --- Ledger Blocks CRUD ---
  fetch_latest_block() {
    const blocks = ledgerBlocksTable.readAll();
    if (blocks.length === 0) return null;
    const sorted = [...blocks].sort((a, b) => Number(b.index) - Number(a.index));
    const block = sorted[0];
    return {
      index: Number(block.index),
      timestamp: new Date(block.timestamp),
      bill_hash: String(block.bill_hash),
      previous_hash: String(block.previous_hash),
      current_hash: String(block.current_hash)
    };
  },

  fetch_all_blocks() {
    const blocks = ledgerBlocksTable.readAll();
    return blocks.map(b => ({
      index: Number(b.index),
      timestamp: new Date(b.timestamp),
      bill_hash: String(b.bill_hash),
      previous_hash: String(b.previous_hash),
      current_hash: String(b.current_hash)
    })).sort((a, b) => a.index - b.index);
  },

  fetch_block_by_index(index) {
    const blocks = ledgerBlocksTable.readAll();
    const block = blocks.find(b => Number(b.index) === index);
    if (!block) return null;
    return {
      index: Number(block.index),
      timestamp: new Date(block.timestamp),
      bill_hash: String(block.bill_hash),
      previous_hash: String(block.previous_hash),
      current_hash: String(block.current_hash)
    };
  },

  fetch_blocks_since(index) {
    const blocks = ledgerBlocksTable.readAll();
    return blocks
      .map(b => ({
        index: Number(b.index),
        timestamp: new Date(b.timestamp),
        bill_hash: String(b.bill_hash),
        previous_hash: String(b.previous_hash),
        current_hash: String(b.current_hash)
      }))
      .filter(b => b.index > index)
      .sort((a, b) => a.index - b.index);
  },

  insert_block(block) {
    const blocks = ledgerBlocksTable.readAll();
    if (blocks.some(b => Number(b.index) === Number(block.index))) {
      return false;
    }
    return ledgerBlocksTable.insert({
      index: Number(block.index),
      timestamp: block.timestamp instanceof Date ? block.timestamp.toISOString() : block.timestamp,
      bill_hash: block.bill_hash,
      previous_hash: block.previous_hash,
      current_hash: block.current_hash
    });
  },

  bill_hash_exists(billHash) {
    const blocks = ledgerBlocksTable.readAll();
    return blocks.some(b => String(b.bill_hash) === String(billHash));
  },

  fetch_block_by_bill_hash(billHash) {
    const blocks = ledgerBlocksTable.readAll();
    const block = blocks.find(b => String(b.bill_hash) === String(billHash));
    if (!block) return null;
    return {
      index: Number(block.index),
      timestamp: new Date(block.timestamp),
      bill_hash: String(block.bill_hash),
      previous_hash: String(block.previous_hash),
      current_hash: String(block.current_hash)
    };
  },

  chain_length() {
    return ledgerBlocksTable.readAll().length;
  },

  // --- Claims CRUD ---
  insert_claim(claim, items) {
    try {
      claimsTable.insert({
        ...claim,
        total_amount: Number(claim.total_amount),
        fraud_score: Number(claim.fraud_score),
        blockchain_verified: !!claim.blockchain_verified,
        created_at: claim.created_at || new Date().toISOString()
      });

      const billItems = billItemsTable.readAll();
      let nextId = billItems.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
      
      for (const item of items) {
        billItemsTable.insert({
          id: nextId++,
          claim_id: claim.claim_id,
          bill_category: item.bill_category,
          bill_item_name: item.bill_item_name,
          quantity: Number(item.quantity) || 1,
          unit_price: Number(item.unit_price),
          total_price: Number(item.total_price),
          price_deviation: Number(item.price_deviation),
          is_validated: !!item.is_validated
        });
      }
      return true;
    } catch (e) {
      console.error("Failed to insert claim:", e);
      return false;
    }
  },

  fetch_claim_by_id(claimId) {
    const claims = claimsTable.readAll();
    const claimRow = claims.find(c => String(c.claim_id) === String(claimId));
    if (!claimRow) return null;

    const patient = this.fetch_user_by_id(claimRow.patient_id);
    const hospital = this.fetch_user_by_id(claimRow.hospital_id);

    const items = billItemsTable.readAll()
      .filter(item => String(item.claim_id) === String(claimId))
      .map(item => ({
        id: Number(item.id),
        claim_id: String(item.claim_id),
        bill_category: String(item.bill_category),
        bill_item_name: String(item.bill_item_name),
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.unit_price),
        total_price: Number(item.total_price),
        price_deviation: Number(item.price_deviation),
        is_validated: !!item.is_validated
      }));

    return {
      claim_id: String(claimRow.claim_id),
      claim_number: String(claimRow.claim_number),
      patient_id: String(claimRow.patient_id),
      hospital_id: String(claimRow.hospital_id),
      total_amount: Number(claimRow.total_amount),
      claim_status: String(claimRow.claim_status),
      fraud_score: Number(claimRow.fraud_score),
      fraud_risk_level: String(claimRow.fraud_risk_level),
      ai_verification_result: claimRow.ai_verification_result ? String(claimRow.ai_verification_result) : null,
      blockchain_tx_hash: claimRow.blockchain_tx_hash ? String(claimRow.blockchain_tx_hash) : null,
      blockchain_verified: !!claimRow.blockchain_verified,
      created_at: String(claimRow.created_at),
      patient_name: patient ? patient.full_name : 'Unknown Patient',
      hospital_name: hospital ? hospital.full_name : 'Unknown Hospital',
      items: items
    };
  },

  fetch_claims_by_user(userId, userType) {
    const claims = claimsTable.readAll();
    let filteredClaims = [];

    if (userType === 'patient') {
      filteredClaims = claims.filter(c => String(c.patient_id) === String(userId));
    } else if (userType === 'hospital') {
      filteredClaims = claims.filter(c => String(c.hospital_id) === String(userId));
    } else {
      filteredClaims = claims; // admin / insurer sees all
    }

    return filteredClaims.map(c => {
      const patient = this.fetch_user_by_id(c.patient_id);
      const hospital = this.fetch_user_by_id(c.hospital_id);
      return {
        claim_id: String(c.claim_id),
        claim_number: String(c.claim_number),
        patient_id: String(c.patient_id),
        hospital_id: String(c.hospital_id),
        total_amount: Number(c.total_amount),
        claim_status: String(c.claim_status),
        fraud_score: Number(c.fraud_score),
        fraud_risk_level: String(c.fraud_risk_level),
        ai_verification_result: c.ai_verification_result ? String(c.ai_verification_result) : null,
        blockchain_tx_hash: c.blockchain_tx_hash ? String(c.blockchain_tx_hash) : null,
        blockchain_verified: !!c.blockchain_verified,
        created_at: String(c.created_at),
        patient_name: patient ? patient.full_name : 'Unknown Patient',
        hospital_name: hospital ? hospital.full_name : 'Unknown Hospital'
      };
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  fetch_all_claims() {
    const claims = claimsTable.readAll();
    return claims.map(c => {
      const patient = this.fetch_user_by_id(c.patient_id);
      const hospital = this.fetch_user_by_id(c.hospital_id);
      return {
        claim_id: String(c.claim_id),
        claim_number: String(c.claim_number),
        patient_id: String(c.patient_id),
        hospital_id: String(c.hospital_id),
        total_amount: Number(c.total_amount),
        claim_status: String(c.claim_status),
        fraud_score: Number(c.fraud_score),
        fraud_risk_level: String(c.fraud_risk_level),
        ai_verification_result: c.ai_verification_result ? String(c.ai_verification_result) : null,
        blockchain_tx_hash: c.blockchain_tx_hash ? String(c.blockchain_tx_hash) : null,
        blockchain_verified: !!c.blockchain_verified,
        created_at: String(c.created_at),
        patient_name: patient ? patient.full_name : 'Unknown Patient',
        hospital_name: hospital ? hospital.full_name : 'Unknown Hospital'
      };
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  update_claim_status(claimId, status, blockchainTxHash = null, blockchainVerified = null) {
    const claims = claimsTable.readAll();
    const idx = claims.findIndex(c => String(c.claim_id) === String(claimId));
    if (idx === -1) return false;
    
    claims[idx].claim_status = status;
    if (blockchainTxHash !== null) claims[idx].blockchain_tx_hash = blockchainTxHash;
    if (blockchainVerified !== null) claims[idx].blockchain_verified = !!blockchainVerified;
    
    claimsTable.writeAll(claims);
    return true;
  },

  // --- Standard Pricing CRUD ---
  fetch_standard_pricing() {
    const pricing = pricingTable.readAll();
    return pricing.map(p => ({
      id: Number(p.id),
      bill_category: String(p.bill_category),
      bill_item_name: String(p.bill_item_name),
      standard_price: Number(p.standard_price)
    })).sort((a, b) => {
      const cat = a.bill_category.localeCompare(b.bill_category);
      if (cat !== 0) return cat;
      return a.bill_item_name.localeCompare(b.bill_item_name);
    });
  },

  update_standard_price(id, price) {
    const pricing = pricingTable.readAll();
    const idx = pricing.findIndex(p => Number(p.id) === Number(id));
    if (idx === -1) return false;
    pricing[idx].standard_price = Number(price);
    pricingTable.writeAll(pricing);
    return true;
  },

  // --- Hospital Performance ---
  fetch_hospital_performance() {
    const hospitals = usersTable.readAll().filter(u => u.user_type === 'hospital');
    const claims = claimsTable.readAll();

    const report = hospitals.map(h => {
      const hClaims = claims.filter(c => String(c.hospital_id) === String(h.user_id));
      const total = hClaims.length;
      const approved = hClaims.filter(c => c.claim_status === 'approved').length;
      const rejected = hClaims.filter(c => c.claim_status === 'rejected').length;
      const fraud = hClaims.filter(c => c.claim_status === 'fraud_detected').length;
      const scoreSum = hClaims.reduce((sum, c) => sum + (Number(c.fraud_score) || 0), 0);
      const avgScore = total > 0 ? Number((scoreSum / total).toFixed(3)) : 0.0;

      return {
        hospital_id: String(h.user_id),
        hospital_name: String(h.full_name),
        total_claims: total,
        approved_claims: approved,
        rejected_claims: rejected,
        fraud_claims: fraud,
        avg_fraud_score: avgScore
      };
    });

    return report.sort((a, b) => b.avg_fraud_score - a.avg_fraud_score);
  },

  // --- Audit Events CRUD ---
  insert_audit_event(action, status, billHash = null, blockIndex = null, actor = null, detail = null) {
    try {
      const events = auditLogTable.readAll();
      const nextId = events.reduce((max, e) => Math.max(max, Number(e.id) || 0), 0) + 1;
      
      auditLogTable.insert({
        id: nextId,
        action: action,
        status: status,
        bill_hash: billHash,
        block_index: blockIndex !== null ? Number(blockIndex) : null,
        actor: actor,
        detail: detail,
        created_at: new Date().toISOString()
      });
      return true;
    } catch (e) {
      console.error("Failed to insert audit event:", e);
      return false;
    }
  },

  fetch_audit_events(action = null, limit = 100, offset = 0) {
    const events = auditLogTable.readAll()
      .map(e => ({
        id: Number(e.id),
        action: String(e.action),
        status: String(e.status),
        bill_hash: e.bill_hash ? String(e.bill_hash) : null,
        block_index: e.block_index !== null && e.block_index !== '' ? Number(e.block_index) : null,
        actor: e.actor ? String(e.actor) : null,
        detail: e.detail ? String(e.detail) : null,
        created_at: new Date(e.created_at)
      }))
      .sort((a, b) => b.created_at - a.created_at);

    const filtered = action ? events.filter(e => e.action === action) : events;
    return filtered.slice(offset, offset + limit);
  },

  count_audit_events() {
    return auditLogTable.readAll().length;
  }
};
