const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini client if API key is present
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  console.log('Gemini AI Service Configured.');
} else {
  console.warn('WARNING: GEMINI_API_KEY is not defined in the environment. AI service will operate in MOCK MODE.');
}

/**
 * Helper to convert files (buffers) to generative part objects
 */
function fileToGenerativePart(buffer, mimeType) {
  return {
    inlineData: {
      data: buffer.toString('base64'),
      mimeType: mimeType
    },
  };
}

/**
 * Analyzes product images and generates marketplace details using Gemini 2.5 Flash Vision.
 * @param {Array<Object>} files - Array of files from multer (memory storage).
 * @returns {Promise<Object>} The generated listing details.
 */
const analyzeProductImages = async (files) => {
  // If in mock mode (no API key configured)
  if (!genAI) {
    console.log('Gemini AI Service: Mocking listing analysis...');
    // Introduce a realistic delay to simulate API response
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    // Guess details based on original filename to make the mock smart
    const sampleFileName = (files[0]?.originalname || '').toLowerCase();
    
    if (sampleFileName.includes('chair') || sampleFileName.includes('table') || sampleFileName.includes('furniture') || sampleFileName.includes('sofa')) {
      return {
        category: 'Furniture',
        brand: 'IKEA',
        model: 'Poäng Armchair',
        condition: 'Good',
        color: 'Oak / Hillared Beige',
        attributes: ['Bentwood Birch', 'Removable Cover', 'Ergonomic Design'],
        price: 85,
        title: 'IKEA Poäng Armchair Birchwood Hillared Beige - Good Condition',
        description: 'Classic IKEA Poäng armchair in good condition. Features a durable bentwood birch frame and a comfortable, washable Hillared beige cushion cover. Minor cosmetic scuffs on the wood base from normal household use, but structurally solid and very comfortable. Perfect for living rooms, reading corners, or home offices.',
        tags: ['IKEA', 'Chair', 'Armchair', 'Furniture', 'Poang', 'Beige', 'Living Room']
      };
    } else if (sampleFileName.includes('shoe') || sampleFileName.includes('nike') || sampleFileName.includes('sneaker') || sampleFileName.includes('apparel') || sampleFileName.includes('shirt') || sampleFileName.includes('jacket')) {
      return {
        category: 'Fashion',
        brand: 'Nike',
        model: 'Air Max 90',
        condition: 'Like New',
        color: 'Infrared White/Grey',
        attributes: ['Size US 10', 'Original Box', 'Air Cushioning'],
        price: 110,
        title: 'Nike Air Max 90 Infrared US 10 - Like New Condition',
        description: 'Nike Air Max 90 sneakers in exceptional condition, worn only once or twice. Classic Infrared colorway (White/Grey/Red), size US 10. Comes in original box. Outer sole shows virtually zero wear, uppers are clean and free of scuffs. Excellent cushioning and iconic retro sneaker styling.',
        tags: ['Nike', 'Sneakers', 'Air Max', 'Size 10', 'Shoes', 'Fashion', 'Like New']
      };
    } else {
      // Default fallback mock: iPhone 14 Pro
      return {
        category: 'Electronics',
        brand: 'Apple',
        model: 'iPhone 14 Pro',
        condition: 'Good',
        color: 'Space Black',
        attributes: ['128GB', 'Unlocked', 'OLED display'],
        price: 650,
        title: 'Apple iPhone 14 Pro 128GB Space Black - Good Condition',
        description: 'Apple iPhone 14 Pro in Space Black color with 128GB of storage. The phone is fully unlocked and ready to use with any carrier. It is in good condition, showing normal signs of wear, including micro-scratches on the screen and bezel. Battery health is at 88%. Comes with a charging cable.',
        tags: ['Apple', 'iPhone', '14 Pro', '128GB', 'Used', 'Black', 'Unlocked', 'Electronics']
      };
    }
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Prepare image parts
    const imageParts = files.map(file => 
      fileToGenerativePart(file.buffer, file.mimetype)
    );

    const prompt = `
      Analyze the uploaded product image(s) for a marketplace listing.
      Based on the images, extract product characteristics and generate marketplace-ready copy.
      
      Strictly determine the following details:
      1. Category: Must be one of standard marketplace categories, e.g., "Electronics", "Phones", "Furniture", "Cars", "Fashion", "Home Appliances", "Sports", "Toys", "Books", "Other".
      2. Brand: Brand name of the product. Leave blank if generic.
      3. Model: Model name or number of the product.
      4. Condition: Estimate the visible condition. You must choose exactly one of: "New", "Like New", "Good", "Fair", "Poor".
      5. Color: The primary visible color.
      6. Attributes: Key product specifications or attributes visible or inferred (e.g. storage size, material, carrier status).
      7. Price: Estimate a reasonable market price in USD (numeric value only) based on the brand, model, and estimated condition.
      8. Title: Generate a search-optimized marketplace title (maximum 70 characters). It should combine brand, model, key specs, and condition. E.g., "Apple iPhone 14 Pro 128GB Space Black - Good Condition".
      9. Description: Write a compelling description summarizing key selling points. Keep it under 150 words, clean, and focus on visible condition and details.
      10. Tags: A list of 5 to 10 relevant, searchable keywords/tags.

      You must return the response strictly as a JSON object matching this structure:
      {
        "category": "string",
        "brand": "string",
        "model": "string",
        "condition": "New" | "Like New" | "Good" | "Fair" | "Poor",
        "color": "string",
        "attributes": ["string", "string", ...],
        "price": number,
        "title": "string",
        "description": "string",
        "tags": ["string", "string", ...]
      }
    `;

    // Call the model with images and text prompt
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [...imageParts, { text: prompt }]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      }
    });

    const response = result.response;
    const text = response.text();
    
    // Parse response
    const parsedData = JSON.parse(text);
    return parsedData;

  } catch (error) {
    console.error('Gemini API execution error:', error);
    throw new Error(`Failed to analyze images with Vision AI: ${error.message}`);
  }
};

module.exports = {
  analyzeProductImages
};
