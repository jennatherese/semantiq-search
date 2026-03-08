require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');
const Document = require('./models/Document');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

async function generateClipEmbeddings() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const docs = await Document.find({});
  console.log(`Total docs: ${docs.length}, regenerating CLIP embeddings for all...`);

  for (let i = 0; i < docs.length; i++) {
    const doc = docs[i];
    try {
      const response = await axios.post(`${AI_SERVICE_URL}/embed-text-clip`, {
        text: `${doc.title}. ${doc.content.substring(0, 500)}`
      }, { timeout: 30000 });

      doc.clipEmbedding = response.data.embedding;
      await doc.save();
      console.log(`[${i+1}/${docs.length}] Done: ${doc.title.substring(0, 50)}`);
    } catch (err) {
      console.log(`[${i+1}/${docs.length}] Failed: ${doc.title.substring(0, 50)} - ${err.message}`);
    }
  }

  console.log('All done!');
  process.exit(0);
}

generateClipEmbeddings();