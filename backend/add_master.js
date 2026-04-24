const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

async function run() {
  const client = new MongoClient('mongodb://localhost:27017');
  await client.connect();
  const db = client.db('janvanni');
  const users = db.collection('users');

  const hashed = await bcrypt.hash('Subhamtest', 10);
  const existing = await users.findOne({ email: 'subham@gmail.com' });

  if (existing) {
    await users.updateOne(
      { email: 'subham@gmail.com' },
      { $set: { role: 'master', password: hashed, avatar: 'S', status: 'Active' } }
    );
    console.log('✅ UPDATED: subham@gmail.com → role=master | password=Subhamtest');
  } else {
    await users.insertOne({
      name: 'Subham',
      email: 'subham@gmail.com',
      password: hashed,
      role: 'master',
      state: 'National',
      district: 'All',
      avatar: 'S',
      status: 'Active',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    console.log('✅ CREATED: subham@gmail.com | role=master | password=Subhamtest');
  }

  // List all users for confirmation
  const allUsers = await users.find({}, { projection: { password: 0 } }).toArray();
  console.log('\n--- All Users in DB ---');
  allUsers.forEach(u => console.log(`  ${u.email} | role: ${u.role}`));

  await client.close();
  process.exit(0);
}

run().catch(e => { console.error('Error:', e.message); process.exit(1); });
