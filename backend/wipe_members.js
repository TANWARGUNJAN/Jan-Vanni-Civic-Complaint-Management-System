const mongoose = require('mongoose');
const { User } = require('./database/db'); // Use the actual application model

mongoose.connect('mongodb://localhost:27017/janvanni').then(async () => {
    // Delete all users except master
    const result = await User.deleteMany({ role: { $ne: 'master' } });
    console.log('Successfully deleted all role members using true schema:', result.deletedCount);
    process.exit(0);
}).catch(console.error);
