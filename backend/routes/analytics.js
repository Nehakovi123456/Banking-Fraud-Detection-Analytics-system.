const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

router.get('/summary', authenticateToken, async (req, res) => {
  try {
    const [custResult] = await pool.query('SELECT COUNT(*) AS total_customers FROM Customers');
    const [balanceResult] = await pool.query('SELECT SUM(balance) AS total_deposits FROM Accounts WHERE status = "Active"');
    const [loanResult] = await pool.query('SELECT COUNT(*) AS active_loans FROM Loans WHERE approval_status = "Approved"');
    const [fraudResult] = await pool.query('SELECT COUNT(*) AS total_frauds FROM FraudAlerts');
    const [cardResult] = await pool.query('SELECT COUNT(*) AS blocked_cards FROM CreditCards WHERE status = "Blocked"');

    res.json({
      totalCustomers: custResult[0].total_customers,
      totalDeposits: balanceResult[0].total_deposits || 0.00,
      activeLoans: loanResult[0].active_loans,
      totalFrauds: fraudResult[0].total_frauds,
      blockedCards: cardResult[0].blocked_cards
    });
  } catch (err) {
    console.error('Summary analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch summary metrics.' });
  }
});

router.get('/branch-performance', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM BranchRevenueView ORDER BY total_estimated_revenue DESC');
    res.json(rows);
  } catch (err) {
    console.error('Branch analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch branch performance analytics.' });
  }
});

router.get('/fraud-reports', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM FraudReportView ORDER BY alert_time DESC');
    res.json(rows);
  } catch (err) {
    console.error('Fraud reports error:', err);
    res.status(500).json({ error: 'Failed to fetch detailed fraud reports.' });
  }
});

router.get('/customer-ranking', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM CustomerSummaryView ORDER BY total_account_balance DESC LIMIT 15');
    res.json(rows);
  } catch (err) {
    console.error('Customer ranking error:', err);
    res.status(500).json({ error: 'Failed to fetch customer ranking data.' });
  }
});

router.get('/audit-logs', authenticateToken, authorizeRole(['Admin']), async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM SystemAuditLog ORDER BY changed_at DESC LIMIT 50');
    res.json(rows);
  } catch (err) {
    console.error('Audit logs error:', err);
    res.status(500).json({ error: 'Failed to fetch system audit logs.' });
  }
});

module.exports = router;
