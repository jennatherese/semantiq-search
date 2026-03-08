const mongoose = require('mongoose');
const axios = require('axios');
const xml2js = require('xml2js');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// arXiv categories covering diverse topics
const arxivQueries = [
  'cat:cs.AI', // Artificial Intelligence
  'cat:cs.LG', // Machine Learning
  'cat:cs.CV', // Computer Vision
  'cat:q-bio.GN', // Genomics
  'cat:physics.med-ph', // Medical Physics
  'cat:econ.GN', // Economics
  'cat:math.OC', // Optimization
  'cat:stat.ML', // Statistics ML
  'cat:cs.CY', // Computers and Society
  'cat:cs.DB', // Databases
];

async function searchArxiv(query, maxResults = 10) {
  try {
    const url = `http://export.arxiv.org/api/query?search_query=${query}&max_results=${maxResults}&sortBy=relevance&sortOrder=descending`;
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
    console.error(`Error fetching arXiv ${query}:`, error.message);
    return [];
  }
}

function categorizeArxivPaper(categories) {
  const catStr = categories.join(' ');
  
  if (catStr.includes('cs.AI') || catStr.includes('cs.LG') || catStr.includes('cs.CV')) 
    return { category: 'Technology', tags: ['AI', 'machine learning', 'research'] };
  if (catStr.includes('q-bio') || catStr.includes('physics.med-ph')) 
    return { category: 'Health', tags: ['medical', 'biology', 'healthcare'] };
  if (catStr.includes('econ')) 
    return { category: 'Business', tags: ['economics', 'finance', 'research'] };
  if (catStr.includes('math') || catStr.includes('stat')) 
    return { category: 'Science', tags: ['mathematics', 'statistics', 'research'] };
  if (catStr.includes('cs.CY')) 
    return { category: 'Technology', tags: ['society', 'technology', 'ethics'] };
  if (catStr.includes('cs.DB')) 
    return { category: 'Technology', tags: ['databases', 'systems', 'engineering'] };
    
  return { category: 'Science', tags: ['research', 'academic'] };
}

async function generateEmbedding(text) {
  try {
    const response = await axios.post(`${AI_SERVICE_URL}/embed`, { text });
    return response.data.embedding;
  } catch (error) {
    console.error('Error generating embedding:', error.message);
    return null;
  }
}

async function importArxivPapers() {
  try {
    console.log('📚 Importing research papers from arXiv.org...\n');
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const Document = require('./models/Document');
    
    let totalAdded = 0;

    for (const query of arxivQueries) {
      console.log(`🔍 Searching arXiv: ${query}...`);
      
      const papers = await searchArxiv(query, 10); // 10 papers per category
      console.log(`   Found ${papers.length} papers\n`);
      
      for (const paper of papers) {
        try {
          // Check if already exists
          const existing = await Document.findOne({ title: paper.title });
          if (existing) {
            console.log(`   ⏭️  Skipping (already exists): ${paper.title.substring(0, 50)}...`);
            continue;
          }

          console.log(`   📄 Processing: ${paper.title.substring(0, 60)}...`);
          
          const fullText = `${paper.title}\n\n${paper.abstract}\n\nAuthors: ${paper.authors}`;
          const embedding = await generateEmbedding(fullText);
          
          if (!embedding) continue;

          const metadata = categorizeArxivPaper(paper.categories);
          
          const newDoc = new Document({
            title: paper.title,
            content: paper.abstract,
            embedding: embedding,
            metadata: {
              category: metadata.category,
              tags: [...metadata.tags, ...paper.categories.slice(0, 3)],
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
          
          // Small delay to avoid overwhelming the AI service
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          console.error(`   ❌ Error processing paper:`, error.message, '\n');
        }
      }
    }

    console.log(`\n🎉 Import complete! Added ${totalAdded} research papers\n`);

    const stats = await Document.aggregate([
      { $group: { _id: '$metadata.category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('📊 Documents by category:');
    stats.forEach(s => console.log(`   ${s._id}: ${s.count} documents`));
    
    const total = await Document.countDocuments();
    console.log(`\n📈 Total documents in database: ${total}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Import failed:', error);
    process.exit(1);
  }
}

importArxivPapers();