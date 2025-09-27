// models/Contract.js
import { getDatabase } from '../config/database.js';

export class Contract {
  constructor(data) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description;
    this.startDate = data.start_date;
    this.endDate = data.end_date;
    this.creator = data.creator;
    this.status = data.status;
    this.hederaFileId = data.hedera_file_id;
    this.hederaTransactionId = data.hedera_transaction_id;
    this.contractHash = data.contract_hash;
    this.fileName = data.file_name;
    this.fileHash = data.file_hash;
    this.filePath = data.file_path;
    this.contractType = data.contract_type;
    this.createdAt = data.created_at;
    this.updatedAt = data.updated_at;
  }

  static async create(contractData) {
    const db = getDatabase();
    
    const {
      title,
      description,
      startDate,
      endDate,
      creator,
      status = 'Created',
      hederaFileId,
      hederaTransactionId,
      contractHash,
      fileName,
      fileHash,
      filePath,
      contractType,
      parties = [],
      obligations = []
    } = contractData;

    try {
      // Start transaction
      await db.exec('BEGIN TRANSACTION');

      // Insert contract
      const result = await db.run(`
        INSERT INTO contracts (
          title, description, start_date, end_date, creator, status,
          hedera_file_id, hedera_transaction_id, contract_hash,
          file_name, file_hash, file_path, contract_type
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        title, description, startDate, endDate, creator, status,
        hederaFileId, hederaTransactionId, contractHash,
        fileName, fileHash, filePath, contractType
      ]);

      const contractId = result.lastID;

      // Insert parties
      for (const party of parties) {
        await db.run(`
          INSERT INTO parties (contract_id, email, name, role, signed, signed_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [
          contractId,
          party.email,
          party.name,
          party.role,
          party.signed || false,
          party.signedAt || null
        ]);
      }

      // Insert obligations
      for (const obligation of obligations) {
        await db.run(`
          INSERT INTO obligations (contract_id, party, obligation, deadline, completed)
          VALUES (?, ?, ?, ?, ?)
        `, [
          contractId,
          obligation.party,
          obligation.obligation,
          obligation.deadline,
          obligation.completed || false
        ]);
      }

      // Commit transaction
      await db.exec('COMMIT');

      // Return the created contract with all related data
      return await Contract.findById(contractId);
    } catch (error) {
      // Rollback transaction on error
      await db.exec('ROLLBACK');
      throw error;
    }
  }

  static async findById(id) {
    const db = getDatabase();
    
    const contract = await db.get(`
      SELECT * FROM contracts WHERE id = ?
    `, [id]);

    if (!contract) return null;

    // Get parties
    const parties = await db.all(`
      SELECT * FROM parties WHERE contract_id = ?
    `, [id]);

    // Get obligations
    const obligations = await db.all(`
      SELECT * FROM obligations WHERE contract_id = ?
    `, [id]);

    return {
      ...new Contract(contract),
      parties: parties.map(p => ({
        email: p.email,
        name: p.name,
        role: p.role,
        signed: Boolean(p.signed),
        signedAt: p.signed_at
      })),
      obligations: obligations.map(o => ({
        party: o.party,
        obligation: o.obligation,
        deadline: o.deadline,
        completed: Boolean(o.completed)
      }))
    };
  }

  static async findByCreator(creatorEmail) {
    const db = getDatabase();
    
    const contracts = await db.all(`
      SELECT * FROM contracts WHERE creator = ? ORDER BY created_at DESC
    `, [creatorEmail]);

    return contracts.map(contract => new Contract(contract));
  }

  static async findByParty(partyEmail) {
    const db = getDatabase();
    
    const contracts = await db.all(`
      SELECT c.* FROM contracts c
      INNER JOIN parties p ON c.id = p.contract_id
      WHERE p.email = ? ORDER BY c.created_at DESC
    `, [partyEmail]);

    return contracts.map(contract => new Contract(contract));
  }

  static async findAll(limit = 50, offset = 0) {
    const db = getDatabase();
    
    const contracts = await db.all(`
      SELECT * FROM contracts ORDER BY created_at DESC LIMIT ? OFFSET ?
    `, [limit, offset]);

    return contracts.map(contract => new Contract(contract));
  }

  static async updateStatus(id, status) {
    const db = getDatabase();
    
    await db.run(`
      UPDATE contracts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `, [status, id]);

    return await Contract.findById(id);
  }

  static async updatePartySignature(contractId, partyEmail, signed = true) {
    const db = getDatabase();
    
    await db.run(`
      UPDATE parties 
      SET signed = ?, signed_at = CURRENT_TIMESTAMP 
      WHERE contract_id = ? AND email = ?
    `, [signed, contractId, partyEmail]);

    return await Contract.findById(contractId);
  }
}
