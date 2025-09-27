// models/AuditLog.js
import { getDatabase } from '../config/database.js';

export class AuditLog {
  constructor(data) {
    this.id = data.id;
    this.action = data.action;
    this.userEmail = data.user_email;
    this.timestamp = data.timestamp;
    this.hederaTransactionId = data.hedera_transaction_id;
    this.contractFileId = data.contract_file_id;
    this.contractHash = data.contract_hash;
    this.fileHash = data.file_hash;
    this.contractId = data.contract_id;
    this.details = data.details ? JSON.parse(data.details) : null;
    this.createdAt = data.created_at;
  }

  static async create(auditData) {
    const db = getDatabase();
    
    const {
      action,
      userEmail,
      timestamp = new Date().toISOString(),
      hederaTransactionId,
      contractFileId,
      contractHash,
      fileHash,
      contractId,
      details
    } = auditData;

    const result = await db.run(`
      INSERT INTO audit_logs (
        action, user_email, timestamp, hedera_transaction_id,
        contract_file_id, contract_hash, file_hash, contract_id, details
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      action,
      userEmail,
      timestamp,
      hederaTransactionId,
      contractFileId,
      contractHash,
      fileHash,
      contractId,
      details ? JSON.stringify(details) : null
    ]);

    return await AuditLog.findById(result.lastID);
  }

  static async findById(id) {
    const db = getDatabase();
    
    const log = await db.get(`
      SELECT * FROM audit_logs WHERE id = ?
    `, [id]);

    return log ? new AuditLog(log) : null;
  }

  static async findByUser(userEmail, limit = 50, offset = 0) {
    const db = getDatabase();
    
    const logs = await db.all(`
      SELECT * FROM audit_logs 
      WHERE user_email = ? 
      ORDER BY timestamp DESC 
      LIMIT ? OFFSET ?
    `, [userEmail, limit, offset]);

    return logs.map(log => new AuditLog(log));
  }

  static async findByContract(contractId, limit = 50, offset = 0) {
    const db = getDatabase();
    
    const logs = await db.all(`
      SELECT * FROM audit_logs 
      WHERE contract_id = ? 
      ORDER BY timestamp DESC 
      LIMIT ? OFFSET ?
    `, [contractId, limit, offset]);

    return logs.map(log => new AuditLog(log));
  }

  static async findAll(limit = 50, offset = 0) {
    const db = getDatabase();
    
    const logs = await db.all(`
      SELECT * FROM audit_logs 
      ORDER BY timestamp DESC 
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    return logs.map(log => new AuditLog(log));
  }

  static async getRecentActivity(limit = 20) {
    const db = getDatabase();
    
    const logs = await db.all(`
      SELECT al.*, c.title as contract_title
      FROM audit_logs al
      LEFT JOIN contracts c ON al.contract_id = c.id
      ORDER BY al.timestamp DESC 
      LIMIT ?
    `, [limit]);

    return logs.map(log => ({
      ...new AuditLog(log),
      contractTitle: log.contract_title
    }));
  }
}
