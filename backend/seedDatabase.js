const mongoose = require('mongoose');
require('dotenv').config();
const axios = require('axios');

// Your MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// Sample documents with realistic content
const sampleDocuments = [
  {
    title: "Introduction to Machine Learning",
    content: "Machine learning is a subset of artificial intelligence that enables systems to learn and improve from experience without being explicitly programmed. It focuses on developing computer programs that can access data and use it to learn for themselves. The process of learning begins with observations or data, such as examples, direct experience, or instruction, to look for patterns in data and make better decisions in the future.",
    category: "Technology",
    tags: ["AI", "machine learning", "data science"]
  },
  {
    title: "Healthy Mediterranean Diet Guide",
    content: "The Mediterranean diet emphasizes eating primarily plant-based foods such as fruits and vegetables, whole grains, legumes, and nuts. It recommends replacing butter with healthy fats such as olive oil and using herbs and spices instead of salt to flavor foods. Fish and poultry are recommended at least twice a week, while red meat should be limited to a few times per month. This diet has been linked to reduced risk of heart disease and improved longevity.",
    category: "Health",
    tags: ["nutrition", "diet", "wellness", "Mediterranean"]
  },
  {
    title: "Travel Guide to Paris France",
    content: "Paris, the capital of France, is one of the most beautiful and romantic cities in the world. Known for its iconic Eiffel Tower, world-class museums like the Louvre, and charming cafes, Paris offers endless attractions. Visit the Notre-Dame Cathedral, stroll along the Champs-Élysées, and enjoy authentic French cuisine in local bistros. The city's metro system makes it easy to explore different neighborhoods, from the artistic Montmartre to the historic Latin Quarter.",
    category: "Travel",
    tags: ["Paris", "France", "tourism", "Europe"]
  },
  {
    title: "Basketball Training Fundamentals",
    content: "Basketball is a dynamic sport that requires a combination of physical fitness, skill, and strategy. Key fundamentals include dribbling with both hands, proper shooting form with follow-through, defensive stance and footwork, and passing accuracy. Players should practice layups from both sides, free throw shooting, and rebounding techniques. Conditioning is essential, including sprints, agility drills, and endurance training. Team communication and court awareness are also critical for success.",
    category: "Sports",
    tags: ["basketball", "training", "athletics", "fitness"]
  },
  {
    title: "Italian Pasta Carbonara Recipe",
    content: "Authentic Italian Carbonara is a simple yet delicious pasta dish from Rome. Ingredients include spaghetti, eggs, Pecorino Romano cheese, guanciale (cured pork cheek), and black pepper. Cook the pasta al dente, crisp the guanciale, then mix hot pasta with beaten eggs and cheese off the heat to create a creamy sauce without scrambling the eggs. The key is using pasta water to achieve the perfect consistency. Serve immediately with extra cheese and pepper.",
    category: "Food",
    tags: ["recipe", "Italian", "pasta", "cooking"]
  },
  {
    title: "Climate Change and Global Warming",
    content: "Climate change refers to long-term shifts in global temperatures and weather patterns. While climate change is natural, scientific evidence shows that human activities, particularly burning fossil fuels, have been the dominant cause of warming since the mid-20th century. Effects include rising sea levels, extreme weather events, melting ice caps, and ecosystem disruption. Mitigation strategies include reducing carbon emissions, transitioning to renewable energy, and protecting forests.",
    category: "Environment",
    tags: ["climate", "environment", "sustainability", "global warming"]
  },
  {
    title: "Digital Photography Basics",
    content: "Digital photography has revolutionized how we capture and share moments. Understanding the exposure triangle—aperture, shutter speed, and ISO—is fundamental. Aperture controls depth of field, shutter speed freezes or blurs motion, and ISO adjusts light sensitivity. Composition techniques like the rule of thirds, leading lines, and framing enhance images. Modern cameras offer various shooting modes, but learning manual mode gives you complete creative control. Post-processing with software like Lightroom can enhance your photos further.",
    category: "Photography",
    tags: ["photography", "camera", "digital", "art"]
  },
  {
    title: "Introduction to Blockchain Technology",
    content: "Blockchain is a decentralized, distributed ledger technology that records transactions across multiple computers. Each block contains transaction data, a timestamp, and a cryptographic hash of the previous block, creating an immutable chain. This technology enables secure, transparent transactions without intermediaries. Beyond cryptocurrency, blockchain has applications in supply chain management, healthcare records, voting systems, and smart contracts. Its decentralized nature makes it resistant to data modification and fraud.",
    category: "Technology",
    tags: ["blockchain", "cryptocurrency", "technology", "innovation"]
  },
  {
    title: "Yoga for Beginners",
    content: "Yoga is an ancient practice combining physical postures, breathing techniques, and meditation. For beginners, start with basic poses like Mountain Pose, Downward Dog, Child's Pose, and Warrior poses. Focus on proper alignment and breathing rather than flexibility. Practice 15-30 minutes daily for best results. Benefits include improved flexibility, strength, stress reduction, and better posture. Always listen to your body and avoid forcing poses. Consider taking classes with certified instructors to learn proper technique.",
    category: "Health",
    tags: ["yoga", "fitness", "wellness", "exercise"]
  },
  {
    title: "Python Programming for Data Science",
    content: "Python has become the leading language for data science due to its simplicity and powerful libraries. Key libraries include NumPy for numerical computing, Pandas for data manipulation, Matplotlib and Seaborn for visualization, and Scikit-learn for machine learning. Python's syntax is readable and beginner-friendly. Data scientists use Python for tasks like data cleaning, exploratory analysis, statistical modeling, and building machine learning models. Jupyter Notebooks provide an interactive environment for data analysis and visualization.",
    category: "Technology",
    tags: ["Python", "programming", "data science", "coding"]
  },
  {
    title: "Sustainable Living Tips",
    content: "Sustainable living reduces your environmental impact through conscious choices. Start by reducing single-use plastics, using reusable bags, bottles, and containers. Save energy by using LED bulbs, unplugging devices, and improving home insulation. Reduce food waste through meal planning and composting. Choose sustainable transportation like biking, public transit, or carpooling. Support local and organic food producers. Conserve water with efficient fixtures and mindful usage. Small changes collectively make a significant environmental difference.",
    category: "Environment",
    tags: ["sustainability", "eco-friendly", "green living", "conservation"]
  },
  {
    title: "Coffee Brewing Methods Compared",
    content: "Different brewing methods create unique coffee flavors. Drip coffee makers are convenient for larger batches. French press produces full-bodied coffee with oils and sediment. Pour-over methods like V60 offer precise control and clean flavors. Espresso machines create concentrated shots under pressure. Cold brew steeps grounds in cold water for 12-24 hours, resulting in smooth, less acidic coffee. Aeropress combines immersion and pressure for quick, versatile brewing. Grind size, water temperature, and brew time significantly affect the final taste.",
    category: "Food",
    tags: ["coffee", "beverages", "brewing", "drinks"]
  }
];

async function generateEmbedding(text) {
  try {
    const response = await axios.post(`${AI_SERVICE_URL}/embed`, { text });
    return response.data.embedding;
  } catch (error) {
    console.error('Error generating embedding:', error.message);
    throw error;
  }
}

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Import Document model
    const Document = require('./models/Document');

    // Clear existing documents (optional - remove if you want to keep existing data)
    await Document.deleteMany({});
    console.log('🗑️  Cleared existing documents');

    // Insert sample documents with embeddings
    let successCount = 0;
    for (const doc of sampleDocuments) {
      try {
        console.log(`📄 Processing: ${doc.title}...`);
        
        // Generate embedding for the content
        const embedding = await generateEmbedding(doc.content);
        
        // Create document with metadata
        const newDoc = new Document({
          title: doc.title,
          content: doc.content,
          embedding: embedding,
          metadata: {
            category: doc.category,
            tags: doc.tags,
            uploadDate: new Date(),
            fileType: 'txt',
            language: 'en'
          },
          chunks: [{
            text: doc.content.substring(0, 500),
            embedding: embedding
          }]
        });

        await newDoc.save();
        successCount++;
        console.log(`✅ Saved: ${doc.title}`);
      } catch (error) {
        console.error(`❌ Failed to save ${doc.title}:`, error.message);
      }
    }

    console.log(`\n🎉 Database seeding complete! Added ${successCount}/${sampleDocuments.length} documents`);
    console.log('\n📊 Summary:');
    const counts = await Document.aggregate([
      { $group: { _id: '$metadata.category', count: { $sum: 1 } } }
    ]);
    counts.forEach(c => console.log(`   ${c._id}: ${c.count} documents`));

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run the seeding
seedDatabase();