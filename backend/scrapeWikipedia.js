const mongoose = require('mongoose');
const axios = require('axios');
const cheerio = require('cheerio');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// Topics to scrape - covers diverse domains
const wikipediaTopics = [
  "Artificial_intelligence", "Machine_learning", "Climate_change", "Renewable_energy",
  "Quantum_computing", "Blockchain", "Cybersecurity", "Cloud_computing",
  "Mediterranean_diet", "Nutrition", "Exercise", "Mental_health", "Yoga", "Meditation",
  "Paris", "London", "Tokyo", "New_York_City", "Barcelona", "Rome",
  "Basketball", "Football", "Tennis", "Olympics", "Marathon",
  "Italian_cuisine", "Sushi", "French_cuisine", "Vegetarian", "Coffee",
  "Photography", "Digital_art", "Music_theory", "Film", "Literature",
  "Python_(programming_language)", "JavaScript", "React_(software)", "Database",
  "Economics", "Stock_market", "Cryptocurrency", "Banking",
  "Environmental_protection", "Recycling", "Solar_energy", "Electric_vehicle",
  "Space_exploration", "Mars", "International_Space_Station",
  "History_of_science", "Philosophy", "Psychology", "Sociology",
  "COVID-19", "Vaccine", "Pandemic", "Public_health",
  "Education", "Online_learning", "University", "Scholarship",
  "Law", "Constitution", "Human_rights", "Democracy",
  "Startup", "Entrepreneurship", "Innovation", "Venture_capital",
  "Agriculture", "Organic_farming", "Sustainability", "Permaculture"
];

async function getWikipediaContent(topic) {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${topic}`;
    const response = await axios.get(url);
    
    return {
      title: response.data.title,
      content: response.data.extract,
      url: response.data.content_urls.desktop.page
    };
  } catch (error) {
    console.error(`Failed to fetch ${topic}:`, error.message);
    return null;
  }
}

function categorizeWikipediaTopic(title, content) {
  const text = (title + ' ' + content).toLowerCase();
  
  if (text.match(/ai|artificial intelligence|machine learning|neural|algorithm|data science/)) 
    return { category: "Technology", tags: ["AI", "technology", "computing"] };
  if (text.match(/health|diet|nutrition|exercise|medical|fitness|wellness/)) 
    return { category: "Health", tags: ["health", "wellness", "fitness"] };
  if (text.match(/travel|city|tourism|destination|paris|london|tokyo/)) 
    return { category: "Travel", tags: ["travel", "tourism", "destinations"] };
  if (text.match(/sport|basketball|football|tennis|athlete|game/)) 
    return { category: "Sports", tags: ["sports", "athletics", "competition"] };
  if (text.match(/food|cuisine|recipe|cooking|diet|restaurant/)) 
    return { category: "Food", tags: ["food", "cooking", "cuisine"] };
  if (text.match(/climate|environment|renewable|sustainability|eco|green/)) 
    return { category: "Environment", tags: ["environment", "sustainability", "climate"] };
  if (text.match(/programming|software|code|developer|javascript|python/)) 
    return { category: "Technology", tags: ["programming", "software", "development"] };
  if (text.match(/business|startup|entrepreneur|market|finance|economy/)) 
    return { category: "Business", tags: ["business", "finance", "economics"] };
  if (text.match(/art|music|film|literature|photography|creative/)) 
    return { category: "Arts", tags: ["arts", "culture", "creativity"] };
  if (text.match(/education|learning|university|school|student/)) 
    return { category: "Education", tags: ["education", "learning", "academia"] };
  if (text.match(/law|legal|constitution|rights|justice/)) 
    return { category: "Legal", tags: ["law", "legal", "rights"] };
  if (text.match(/space|mars|nasa|astronomy|rocket|satellite/)) 
    return { category: "Science", tags: ["space", "astronomy", "exploration"] };
    
  return { category: "General", tags: ["knowledge", "information"] };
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

async function scrapeAndSeed() {
  try {
    console.log('🌐 Starting Wikipedia scraping and database seeding...\n');
    
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const Document = require('./models/Document');
    
    let successCount = 0;
    let failCount = 0;

    for (const topic of wikipediaTopics) {
      try {
        console.log(`📖 Fetching: ${topic.replace(/_/g, ' ')}...`);
        
        const wikiData = await getWikipediaContent(topic);
        if (!wikiData || !wikiData.content) {
          failCount++;
          continue;
        }

        const metadata = categorizeWikipediaTopic(wikiData.title, wikiData.content);
        
        console.log(`   🤖 Generating embedding...`);
        const embedding = await generateEmbedding(wikiData.content);
        
        if (!embedding) {
          failCount++;
          continue;
        }

        const newDoc = new Document({
          title: wikiData.title,
          content: wikiData.content,
          embedding: embedding,
          metadata: {
            category: metadata.category,
            tags: metadata.tags,
            uploadDate: new Date(),
            fileType: 'wikipedia',
            language: 'en',
            source: wikiData.url
          },
          chunks: [{
            text: wikiData.content.substring(0, 500),
            embedding: embedding
          }]
        });

        await newDoc.save();
        successCount++;
        console.log(`   ✅ Saved! (${successCount}/${wikipediaTopics.length})\n`);
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`   ❌ Failed:`, error.message, '\n');
        failCount++;
      }
    }

    console.log('\n🎉 Scraping complete!');
    console.log(`✅ Successfully added: ${successCount} documents`);
    console.log(`❌ Failed: ${failCount} documents\n`);

    const stats = await Document.aggregate([
      { $group: { _id: '$metadata.category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('📊 Documents by category:');
    stats.forEach(s => console.log(`   ${s._id}: ${s.count} documents`));
    
    console.log(`\n📈 Total documents in database: ${await Document.countDocuments()}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

scrapeAndSeed();