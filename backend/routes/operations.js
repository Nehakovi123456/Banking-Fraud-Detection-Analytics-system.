const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');

// GET /api/operations/customers - Fetch all customer IDs and Names
router.get('/customers', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT customer_id, CONCAT(first_name, ' ', last_name) AS customer_name FROM Customers ORDER BY customer_id DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/operations/accounts - Fetch active accounts with balances
router.get('/accounts', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT a.account_id, a.account_type, a.balance, CONCAT(c.first_name, ' ', c.last_name) AS customer_name 
      FROM Accounts a 
      JOIN Customers c ON a.customer_id = c.customer_id 
      WHERE a.status = 'Active' 
      ORDER BY a.account_id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/operations/branches - Fetch all branches
router.get('/branches', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT branch_id, branch_name FROM Branches");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/operations/loans/pending - Fetch pending loans for approval screen
router.get('/loans/pending', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT l.*, CONCAT(c.first_name, ' ', c.last_name) AS customer_name 
      FROM Loans l 
      JOIN Customers c ON l.customer_id = c.customer_id 
      WHERE l.approval_status = 'Pending' 
      ORDER BY l.loan_id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/operations/cards - Fetch all credit cards with customer names
router.get('/cards', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT cc.*, CONCAT(c.first_name, ' ', c.last_name) AS customer_name 
      FROM CreditCards cc 
      JOIN Customers c ON cc.customer_id = c.customer_id 
      ORDER BY cc.card_id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 1. POST /api/operations/customer - Create new Customer
router.post('/customer', authenticateToken, async (req, res) => {
  const { first_name, last_name, gender, dob, phone, email, city, state, occupation, annual_income } = req.body;
  try {
    const [result] = await pool.query(
      `INSERT INTO Customers (first_name, last_name, gender, dob, phone, email, city, state, occupation, annual_income, kyc_status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Verified')`,
      [first_name, last_name, gender, dob, phone, email, city, state, occupation, annual_income]
    );
    res.json({ message: 'Customer registered successfully.', customerId: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. POST /api/operations/account - Open a new Account (Calls Stored Procedure)
router.post('/account', authenticateToken, async (req, res) => {
  const { customer_id, branch_id, account_type, initial_balance } = req.body;
  try {
    await pool.query(
      "CALL CreateAccount(?, ?, ?, ?)",
      [customer_id, branch_id, account_type, initial_balance]
    );
    res.json({ message: 'Account opened successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /api/operations/transfer - Transfer money (Calls Stored Procedure)
router.post('/transfer', authenticateToken, async (req, res) => {
  const { sender_account, receiver_account, amount, mode, location } = req.body;
  try {
    await pool.query(
      "CALL TransferMoney(?, ?, ?, ?, ?)",
      [sender_account, receiver_account, amount, mode || 'Online', location || 'Web Portal']
    );
    res.json({ message: 'Funds transferred successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. POST /api/operations/loan/status - Approve or Reject Loan
router.post('/loan/status', authenticateToken, async (req, res) => {
  const { loan_id, status } = req.body;
  try {
    if (status === 'Approved') {
      // Calls ApproveLoan stored procedure which automatically disburses amount
      await pool.query("CALL ApproveLoan(?)", [loan_id]);
      res.json({ message: 'Loan approved and disbursed successfully.' });
    } else {
      await pool.query("UPDATE Loans SET approval_status = 'Rejected' WHERE loan_id = ?", [loan_id]);
      res.json({ message: 'Loan request has been rejected.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. POST /api/operations/card/status - Block or Unblock Credit Card
router.post('/card/status', authenticateToken, async (req, res) => {
  const { card_id, status, reason } = req.body;
  try {
    if (status === 'Blocked') {
      await pool.query("CALL BlockCard(?, ?)", [card_id, reason || 'Requested by customer']);
      res.json({ message: 'Credit card blocked.' });
    } else {
      await pool.query("UPDATE CreditCards SET status = 'Active' WHERE card_id = ?", [card_id]);
      res.json({ message: 'Credit card unblocked and activated.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
