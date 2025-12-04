const mongoose = require('mongoose');
const dotenv = require('dotenv');
const readline = require('readline');
const Admin = require('./models/Admin');

dotenv.config();

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('🟢 MongoDB connected'))
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });


const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});


rl.question('Enter admin email: ', (email) => {
  rl.question('Enter password: ', async (password) => {
    try {
      const existing = await Admin.findOne({ email });
      if (existing) {
        console.log('⚠️ Admin with this email already exists.');
        rl.close();
        process.exit(0);
      }

      const admin = await Admin.create({
        name: 'Super Admin',
        email,
        password,  
        role: 'admin'
      });

      console.log('✅ Admin created:', {
        id: admin._id,
        email: admin.email,
        role: admin.role
      });

      rl.close();
      process.exit();
    } catch (err) {
      console.error('Error creating admin:', err.message);
      rl.close();
      process.exit(1);
    }
  });
});


