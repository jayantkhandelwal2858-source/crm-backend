const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const sequelize = require('./config/database');

// Models
const User = require('./models/User');
const Lead = require('./models/Lead');
const Note = require('./models/Note');
const Student = require('./models/Student');
const Education = require('./models/Education');
const Certificate = require('./models/Certificate');

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Define associations
// User - Lead
User.hasMany(Lead, { foreignKey: 'assignedToId', as: 'leads' });
Lead.belongsTo(User, { foreignKey: 'assignedToId', as: 'assignedTo' });

// Lead - Note
Lead.hasMany(Note, { foreignKey: 'leadId', as: 'notes' });
Note.belongsTo(Lead, { foreignKey: 'leadId', as: 'lead' });

// User - Note
User.hasMany(Note, { foreignKey: 'createdById', as: 'notes' });
Note.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });

// Student associations
Student.hasMany(Education, { foreignKey: 'studentId', as: 'education' });
Education.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });

Student.hasMany(Certificate, { foreignKey: 'studentId', as: 'certificates' });
Certificate.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });

// Sync database and start server
const PORT = process.env.PORT || 5000;

sequelize.sync({ force: false })
  .then(async () => {
    console.log('✅ Database synced successfully');
    
    // Create default admin user if not exists (plain password - will be hashed by model hook)
    const adminExists = await User.findOne({ where: { username: 'admin' } });
    if (!adminExists) {
      await User.create({
        username: 'admin',
        email: 'admin@crm.com',
        password: '123456',  // Plain password - model hook will hash it
        role: 'admin'
      });
      console.log('✅ Default admin user created');
      console.log('   Username: admin');
      console.log('   Password: 123456');
    }
    
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ Database connection error:', err);
  });

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/leads', require('./routes/leads'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/students', require('./routes/students'));

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'CertChain API Running',
    version: '1.0.0',
    endpoints: [
      '/api/auth/login',
      '/api/auth/register',
      '/api/leads',
      '/api/students/register',
      '/api/students/profile',
      '/api/students/verify/:id'
    ]
  });
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
  });
}

module.exports = app;
