const express = require('express');
const router = express.Router();
const Groq = require('groq-sdk');
const pool = require('../db');
const { authenticateToken } = require('../middleware/auth');
require('dotenv').config();

// POST /api/ai/query
router.post('/query', authenticateToken, async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Search prompt is required.' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GROQ_API_KEY_HERE' || apiKey.trim() === '') {
    return res.status(500).json({ 
      error: 'AI Error: Groq API Key is not configured. Please add GROQ_API_KEY to your backend/.env file.' 
    });
  }

  try {
    // Initialize official Groq SDK Client
    const groq = new Groq({ apiKey });

    // Design prompt containing database structure and context
    const systemPrompt = `
You are a MySQL database analysis assistant for a Banking & Fraud Detection Analytics System.
Your job is to translate the user's English request into a single, valid, optimized MySQL SELECT query.

Here is the database schema:
1. Branches (branch_id, branch_name, city, manager, ifsc_code)
2. Customers (customer_id, first_name, last_name, gender, dob, phone, email, city, state, occupation, annual_income, kyc_status, created_at)
3. Accounts (account_id, customer_id, branch_id, account_type, balance, status, opened_date)
4. Transactions (transaction_id, account_id, transaction_date, transaction_type, amount, mode, status, merchant_name, location)
5. Loans (loan_id, customer_id, loan_type, loan_amount, interest_rate, approval_status, emi, start_date)
6. CreditCards (card_id, customer_id, card_type, credit_limit, available_limit, status)
7. FraudAlerts (alert_id, transaction_id, fraud_reason, risk_level, created_at)
8. SystemAuditLog (audit_id, table_name, action_type, record_id, old_value, new_value, changed_by, changed_at)

And here are three highly aggregated database views you can query:
- CustomerSummaryView: customer_id, customer_name, email, city, state, annual_income, kyc_status, total_account_balance, active_accounts_count, total_approved_loan_amount, total_cc_limit, total_cc_available_limit
- BranchRevenueView: branch_id, branch_name, city, manager, ifsc_code, total_customers, total_transactions, total_transaction_volume, est_transaction_fee_revenue, total_loans_issued, total_loan_amount_issued, est_loan_interest_revenue, total_estimated_revenue
- FraudReportView: alert_id, risk_level, fraud_reason, alert_time, transaction_id, transaction_date, transaction_type, amount, mode, tx_location, tx_status, customer_id, customer_name, customer_phone, customer_email, branch_name, branch_city

CRITICAL DIRECTIVES:
1. Output ONLY the raw MySQL query string.
2. NEVER wrap it in markdown code blocks like \`\`\`sql ... \`\`\`. Do not include comments or explanations.
3. The query MUST strictly be a read-only SELECT statement.
4. Prefer using the views (CustomerSummaryView, BranchRevenueView, FraudReportView) to answer questions about balances, revenues, customer aggregations, and fraud alerts.
5. If the request cannot be translated to a SELECT query, return: "SELECT 'Sorry, I could not understand the request as a query' AS Error"
`;

    // Request Completion using Llama 3.3 70B model via SDK
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1
    });

    let sqlQuery = chatCompletion.choices[0].message.content.trim();

    // Clean any markdown formatting if present
    sqlQuery = sqlQuery.replace(/^```sql\s*/i, '').replace(/```$/, '').trim();

    console.log('Groq SDK Generated Query:', sqlQuery);

    // Security checks
    const lowerQuery = sqlQuery.toLowerCase();
    const forbiddenKeywords = ['drop', 'delete', 'update', 'insert', 'alter', 'truncate', 'rename', 'grant', 'create', 'replace', 'handler', 'load', 'execute'];

    if (!lowerQuery.startsWith('select')) {
      return res.status(400).json({
        error: 'Security Policy Blocked: Only read-only SELECT queries can be executed dynamically.',
        query: sqlQuery
      });
    }

    for (const word of forbiddenKeywords) {
      const regex = new RegExp(`\\b${word}\\b`);
      if (regex.test(lowerQuery)) {
        return res.status(400).json({
          error: `Security Policy Blocked: Use of unauthorized keyword '${word}' was detected in generated SQL.`,
          query: sqlQuery
        });
      }
    }

    // Run the query against MySQL database
    const [rows] = await pool.query(sqlQuery);

    res.json({
      query: sqlQuery,
      data: rows
    });

  } catch (err) {
    console.error('Groq SDK Translate Route Error:', err);
    res.status(500).json({
      error: 'Database error executing AI-generated query: ' + err.message,
      query: err.query || null
    });
  }
});

module.exports = router;
