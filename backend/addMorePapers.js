const mongoose = require('mongoose');
const axios = require('axios');
const xml2js = require('xml2js');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// More specific, popular topics
const targetedQueries = [
  'deep learning',
  'neural networks',
  'computer vision',
  'natural language processing',
  'reinforcement learning',
  'quantum computing',
  'climate change',
  'renewable energy',
  'blockchain technology',
  'healthcare AI',
  'autonomous vehicles',
  'cybersecurity',
  'data science',
  'cloud computing',
  'internet of things'
];

async function searchArxiv(query, maxResults = 5) {
  try {
    const url = `http://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&max_results=${maxResults}&sortBy=relevance`;
    const response = await axios.get(url);
    
    const parser = new xml2js.Parser();
    const result = await parser.parseStringPromise(response.data);
    
    if (!result.feed.entry) return [];
    
    return result.feed.entry.map(entry => ({
      title: Array.isArray(entry.title) ? entry.title[0].trim() : entry.title.trim(),
      abstract: Array.isArray(entry.summary) ? entry.summary[0].trim() : entry.summary.trim(),
      authors: entry.author ? entry.author.map(a => a.name[0]).join(', ') : 'Unknown',
      published: entry.published[0],
      url: entry.id[0],
      categories: entry.category ? entry.category.map(c => c.$.term) : []
    }));
  } catch (error) {
    console.error(`Error fetching ${query}:`, error.message);
    return [];
  }
}

async function generateEmbedding(text) {
  const response = await axios.post(`${AI_SERVICE_URL}/embed`, { text });
  return response.data.embedding;
}

async function addTargetedPapers() {
  try {
    console.log('📚 Adding targeted research papers for common queries...\n');
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const Document = require('./models/Document');
    
    let totalAdded = 0;

    for (const query of targetedQueries) {
      console.log(`🔍 Searching for: "${query}"...`);
      
      const papers = await searchArxiv(query, 5);
      console.log(`   Found ${papers.length} papers\n`);
      
      for (const paper of papers) {
        try {
          const existing = await Document.findOne({ title: paper.title });
          if (existing) {
            console.log(`   ⏭️  Skipping: ${paper.title.substring(0, 50)}...`);
            continue;
          }

          console.log(`   📄 Adding: ${paper.title.substring(0, 60)}...`);
          
          const fullText = `${paper.title}\n\n${paper.abstract}`;
          const embedding = await generateEmbedding(fullText);
          
          if (!embedding) continue;

          const newDoc = new Document({
            title: paper.title,
            content: paper.abstract,
            embedding: embedding,
            metadata: {
              category: 'Technology',
              tags: [query, 'research', 'arxiv'],
              uploadDate: new Date(paper.published),
              fileType: 'arxiv',
              language: 'en',
              source: paper.url,
              authors: paper.authors
            },
            chunks: [{
              text: paper.abstract.substring(0, 500),
              embedding: embedding
            }]
          });

          await newDoc.save();
          totalAdded++;
          console.log(`   ✅ Saved! (Total: ${totalAdded})\n`);
          
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          console.error(`   ❌ Error:`, error.message, '\n');
        }
      }
    }

    console.log(`\n🎉 Added ${totalAdded} new papers!`);
    
    const total = await Document.countDocuments();
    console.log(`📈 Total documents in database: ${total}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addTargetedPapers();