const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Load routers
const authRoutes = require('./routes/auth');
const analyticsRoutes = require('./routes/analytics');
const aiRoutes = require('./routes/ai');
const operationsRoutes = require('./routes/operations');

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/operations', operationsRoutes);

// Root path status
app.get('/', (req, res) => {
  res.json({ status: 'active', system: 'Banking & Fraud Detection Analytics Dashboard API' });
});

// Initialize default Admin/Analyst users if none exist
async function initializeDefaultUsers() {
  try {
    const [rows] = await pool.query('SELECT COUNT(*) AS count FROM Users');
    if (rows[0].count === 0) {
      console.log('🔄 Initializing default database dashboard users...');
      
      const adminHash = await bcrypt.hash('adminpassword', 10);
      const analystHash = await bcrypt.hash('analystpassword', 10);
      
      await pool.query(
        'INSERT INTO Users (username, password_hash, role) VALUES (?, ?, ?), (?, ?, ?)',
        [
          'admin', adminHash, 'Admin',
          'analyst', analystHash, 'Analyst'
        ]
      );
      
      console.log('✅ Default users created: admin/adminpassword (Admin) and analyst/analystpassword (Analyst).');
    } else {
      console.log('⚙️ Dashboard authentication accounts verified.');
    }
  } catch (err) {
    console.error('⚠️ Could not initialize default users:', err.message);
  }
}

// Start Server
pool.getConnection()
  .then(async (conn) => {
    conn.release();
    await initializeDefaultUsers();
    app.listen(PORT, () => {
      console.log(`🚀 Express Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Server startup halted: Database connection failed.', err.message);
  });
