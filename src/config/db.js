const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Attempt to connect to the database

    const dbURI = process.env.MONGODB_URI || process.env.MONGODB_URI_LOCAL;
    const conn = await mongoose.connect(dbURI);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // If connection fails, log the error and stop the server
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;